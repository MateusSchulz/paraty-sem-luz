-- Paraty Sem Luz: modelo de dados do MVP (fase 1)
-- Princípios: eventos imutáveis, status calculado, localização privada.

create extension if not exists postgis with schema extensions;

-- Schema próprio: o projeto Supabase é compartilhado com outros apps.
-- Expor "paraty" em Settings > Data API > Exposed schemas.
create schema if not exists paraty;
grant usage on schema paraty to anon, authenticated;
set search_path = paraty, public, extensions;

-- ---------------------------------------------------------------------------
-- Bairros
-- ---------------------------------------------------------------------------
create table paraty.bairros (
  id          smallserial primary key,
  slug        text not null unique,
  nome        text not null,
  zona        text not null check (zona in ('urbana', 'rural')),
  geom        geometry(MultiPolygon, 4326) not null,
  criado_em   timestamptz not null default now()
);
create index bairros_geom_idx on paraty.bairros using gist (geom);

-- ---------------------------------------------------------------------------
-- Relatos (somente INSERT)
-- ---------------------------------------------------------------------------
create type paraty.relato_status as enum ('sem_luz', 'voltou');
create type paraty.relato_origem as enum ('relato', 'confirmacao');

create table paraty.relatos (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id),
  bairro_id   smallint not null references paraty.bairros (id),
  status      paraty.relato_status not null,
  origem      paraty.relato_origem not null default 'relato',
  criado_em   timestamptz not null default now()
);
create index relatos_bairro_user_idx on paraty.relatos (bairro_id, user_id, criado_em desc);
create index relatos_criado_idx on paraty.relatos (criado_em);

-- ---------------------------------------------------------------------------
-- Localização do relato (privada)
-- ---------------------------------------------------------------------------
create table paraty.relato_localizacoes (
  relato_id         bigint primary key references paraty.relatos (id),
  ponto             geometry(Point, 4326),
  precisao_m        real,
  dentro_do_bairro  boolean,
  criado_em         timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Protocolos Enel
-- ---------------------------------------------------------------------------
create table paraty.protocolos (
  id          bigint generated always as identity primary key,
  numero      text not null unique check (numero ~ '^[0-9A-Za-z./-]{4,40}$'),
  user_id     uuid not null default auth.uid() references auth.users (id),
  bairro_id   smallint not null references paraty.bairros (id),
  aberto_em   timestamptz not null,
  criado_em   timestamptz not null default now()
);

create type paraty.protocolo_evento_tipo as enum ('aberto', 'resolvido');

create table paraty.protocolo_eventos (
  id            bigint generated always as identity primary key,
  protocolo_id  bigint not null references paraty.protocolos (id),
  user_id       uuid not null default auth.uid() references auth.users (id),
  tipo          paraty.protocolo_evento_tipo not null,
  criado_em     timestamptz not null default now()
);
create index protocolo_eventos_idx on paraty.protocolo_eventos (protocolo_id, criado_em desc);

-- ---------------------------------------------------------------------------
-- Snapshots de status (a cada 15 min)
-- ---------------------------------------------------------------------------
create table paraty.status_snapshots (
  bairro_id     smallint not null references paraty.bairros (id),
  capturado_em  timestamptz not null,
  cor           text not null,
  sem_luz       int not null,
  voltou        int not null,
  protocolos_abertos int not null,
  primary key (bairro_id, capturado_em)
);

-- ---------------------------------------------------------------------------
-- Imutabilidade
-- ---------------------------------------------------------------------------
create function paraty.bloquear_alteracao() returns trigger
language plpgsql as $$
begin
  raise exception 'Tabela % é somente inserção', tg_table_name;
end $$;

create trigger relatos_imutavel before update or delete on paraty.relatos
  for each row execute function paraty.bloquear_alteracao();
create trigger protocolo_eventos_imutavel before update or delete on paraty.protocolo_eventos
  for each row execute function paraty.bloquear_alteracao();
create trigger protocolos_imutavel before update or delete on paraty.protocolos
  for each row execute function paraty.bloquear_alteracao();

-- ---------------------------------------------------------------------------
-- Limite de frequência: 1 relato por usuário e bairro a cada 2 minutos
-- ---------------------------------------------------------------------------
create function paraty.limitar_relatos() returns trigger
language plpgsql as $$
begin
  if exists (
    select 1 from paraty.relatos r
    where r.user_id = new.user_id
      and r.bairro_id = new.bairro_id
      and r.criado_em > now() - interval '2 minutes'
  ) then
    raise exception 'Aguarde 2 minutos para enviar outro relato neste bairro'
      using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger relatos_limite before insert on paraty.relatos
  for each row execute function paraty.limitar_relatos();

-- Protocolo novo gera o evento "aberto" automaticamente
create function paraty.protocolo_aberto() returns trigger
language plpgsql security definer set search_path = paraty, public, extensions as $$
begin
  insert into paraty.protocolo_eventos (protocolo_id, user_id, tipo, criado_em)
  values (new.id, new.user_id, 'aberto', new.criado_em);
  return new;
end $$;

create trigger protocolos_evento_aberto after insert on paraty.protocolos
  for each row execute function paraty.protocolo_aberto();

-- Localização: arredonda (~100 m) e marca se está dentro do bairro
create function paraty.preparar_localizacao() returns trigger
language plpgsql security definer set search_path = paraty, public, extensions as $$
begin
  if new.ponto is not null then
    new.ponto := st_setsrid(st_makepoint(round(st_x(new.ponto)::numeric, 3),
                                          round(st_y(new.ponto)::numeric, 3)), 4326);
    select st_dwithin(b.geom::geography, new.ponto::geography, 100)
      into new.dentro_do_bairro
      from paraty.relatos r join paraty.bairros b on b.id = r.bairro_id
     where r.id = new.relato_id;
  end if;
  return new;
end $$;

create trigger relato_localizacoes_preparar before insert on paraty.relato_localizacoes
  for each row execute function paraty.preparar_localizacao();

-- ---------------------------------------------------------------------------
-- Status atual (regra de cor em specs/status-bairros)
-- ---------------------------------------------------------------------------
create view paraty.protocolos_abertos
with (security_invoker = false) as
select p.id, p.numero, p.bairro_id, p.aberto_em, p.user_id
from paraty.protocolos p
where (select e.tipo from paraty.protocolo_eventos e
       where e.protocolo_id = p.id order by e.criado_em desc, e.id desc limit 1) = 'aberto';

create function paraty.status_bairros(em timestamptz default now())
returns table (bairro_id smallint, cor text, sem_luz int, voltou int, protocolos_abertos int)
language sql stable security definer set search_path = paraty, public, extensions as $$
  with ultimo as (            -- último relato de cada usuário por bairro
    select distinct on (r.bairro_id, r.user_id)
           r.bairro_id, r.user_id, r.status, r.criado_em
    from relatos r
    where r.criado_em <= em
    order by r.bairro_id, r.user_id, r.criado_em desc, r.id desc
  ),
  ativos as (
    select u.* from ultimo u
    where (u.status = 'voltou' and u.criado_em > em - interval '24 hours')
       or (u.status = 'sem_luz' and not (
             u.criado_em < em - interval '72 hours'
             and exists (select 1 from ultimo v
                         where v.bairro_id = u.bairro_id and v.user_id <> u.user_id
                           and v.status = 'voltou' and v.criado_em > u.criado_em
                           and v.criado_em > em - interval '24 hours')))
  ),
  prot as (                   -- protocolo aberto conta como "sem luz" do autor
    select p.bairro_id, p.user_id from protocolos p
    where p.criado_em <= em
      and (select e.tipo from protocolo_eventos e
           where e.protocolo_id = p.id and e.criado_em <= em
           order by e.criado_em desc, e.id desc limit 1) = 'aberto'
  ),
  votos as (                  -- um voto por usuário; protocolo aberto prevalece
    select bairro_id, user_id, bool_or(sem) as sem from (
      select bairro_id, user_id, status = 'sem_luz' as sem from ativos
      union all select bairro_id, user_id, true from prot
    ) x group by bairro_id, user_id
  ),
  agg as (
    select b.id as bairro_id,
           count(*) filter (where v.sem)::int as sem_luz,
           count(*) filter (where v.sem = false)::int as voltou,
           (select count(*) from prot where prot.bairro_id = b.id)::int as protocolos_abertos
    from bairros b left join votos v on v.bairro_id = b.id
    group by b.id
  )
  select bairro_id,
         case
           when sem_luz >= 3 and sem_luz::numeric / nullif(sem_luz + voltou, 0) > 0.8 then 'vermelho'
           when sem_luz > 0 then 'amarelo'
           when voltou > 0 then 'verde'
           else 'cinza'
         end as cor,
         sem_luz, voltou, protocolos_abertos
  from agg;
$$;

-- Snapshot e retenção (agendar com pg_cron)
create function paraty.salvar_snapshot() returns void
language sql security definer set search_path = paraty, public, extensions as $$
  insert into status_snapshots (bairro_id, capturado_em, cor, sem_luz, voltou, protocolos_abertos)
  select bairro_id, date_trunc('minute', now()), cor, sem_luz, voltou, protocolos_abertos
  from status_bairros();
$$;

create function paraty.expirar_localizacoes() returns void
language sql security definer set search_path = paraty, public, extensions as $$
  update relato_localizacoes set ponto = null, precisao_m = null
  where criado_em < now() - interval '12 months' and ponto is not null;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table paraty.bairros enable row level security;
alter table paraty.relatos enable row level security;
alter table paraty.relato_localizacoes enable row level security;
alter table paraty.protocolos enable row level security;
alter table paraty.protocolo_eventos enable row level security;
alter table paraty.status_snapshots enable row level security;

create policy "bairros públicos" on paraty.bairros for select using (true);
create policy "snapshots públicos" on paraty.status_snapshots for select using (true);

-- relatos: cada usuário só lê e cria os próprios
create policy "ler meus relatos" on paraty.relatos for select to authenticated using (user_id = auth.uid());
create policy "criar meu relato" on paraty.relatos for insert to authenticated with check (user_id = auth.uid());

-- localização: só inserção, do próprio relato; ninguém lê pela API
create policy "salvar localização do meu relato" on paraty.relato_localizacoes for insert to authenticated
  with check (exists (select 1 from paraty.relatos r where r.id = relato_id and r.user_id = auth.uid()));

-- protocolos: autor lê e cria os próprios; leitura pública via view sem user_id
create policy "ler meus protocolos" on paraty.protocolos for select to authenticated using (user_id = auth.uid());
create policy "criar meu protocolo" on paraty.protocolos for insert to authenticated with check (user_id = auth.uid());
create policy "resolver meu protocolo" on paraty.protocolo_eventos for insert to authenticated
  with check (tipo = 'resolvido' and user_id = auth.uid()
              and exists (select 1 from paraty.protocolos p where p.id = protocolo_id and p.user_id = auth.uid()));

-- Visão pública dos protocolos abertos, sem identificar o autor
create view paraty.protocolos_abertos_publico as
select id, numero, bairro_id, aberto_em from paraty.protocolos_abertos;
revoke all on paraty.protocolos_abertos from anon, authenticated;
grant select on paraty.protocolos_abertos_publico to anon, authenticated;

-- Protocolo já existe? (sem expor o autor)
create function paraty.buscar_protocolo(p_numero text)
returns table (numero text, bairro_id smallint, aberto_em timestamptz, resolvido boolean)
language sql stable security definer set search_path = paraty, public, extensions as $$
  select p.numero, p.bairro_id, p.aberto_em,
         not exists (select 1 from protocolos_abertos a where a.id = p.id)
  from protocolos p where p.numero = p_numero;
$$;

-- Acesso explícito (o projeto não concede acesso automático a tabelas novas)
grant select on paraty.bairros, paraty.status_snapshots to anon, authenticated;
grant select, insert on paraty.relatos, paraty.protocolos, paraty.protocolo_eventos to authenticated;
grant insert on paraty.relato_localizacoes to authenticated;
grant usage on all sequences in schema paraty to authenticated;

revoke execute on function paraty.salvar_snapshot() from public, anon, authenticated;
revoke execute on function paraty.expirar_localizacoes() from public, anon, authenticated;
grant execute on function paraty.status_bairros(timestamptz) to anon, authenticated;
grant execute on function paraty.buscar_protocolo(text) to anon, authenticated;

