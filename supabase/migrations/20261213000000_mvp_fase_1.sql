-- Paraty Sem Luz: modelo de dados do MVP (fase 1)
-- Princípios: eventos imutáveis, status calculado, localização privada.

create extension if not exists postgis;

-- ---------------------------------------------------------------------------
-- Bairros
-- ---------------------------------------------------------------------------
create table public.bairros (
  id          smallserial primary key,
  slug        text not null unique,
  nome        text not null,
  zona        text not null check (zona in ('urbana', 'rural')),
  geom        geometry(MultiPolygon, 4326) not null,
  criado_em   timestamptz not null default now()
);
create index bairros_geom_idx on public.bairros using gist (geom);

-- ---------------------------------------------------------------------------
-- Relatos (somente INSERT)
-- ---------------------------------------------------------------------------
create type public.relato_status as enum ('sem_luz', 'voltou');
create type public.relato_origem as enum ('relato', 'confirmacao');

create table public.relatos (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id),
  bairro_id   smallint not null references public.bairros (id),
  status      public.relato_status not null,
  origem      public.relato_origem not null default 'relato',
  criado_em   timestamptz not null default now()
);
create index relatos_bairro_user_idx on public.relatos (bairro_id, user_id, criado_em desc);
create index relatos_criado_idx on public.relatos (criado_em);

-- ---------------------------------------------------------------------------
-- Localização do relato (privada)
-- ---------------------------------------------------------------------------
create table public.relato_localizacoes (
  relato_id         bigint primary key references public.relatos (id),
  ponto             geometry(Point, 4326),
  precisao_m        real,
  dentro_do_bairro  boolean,
  criado_em         timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Protocolos Enel
-- ---------------------------------------------------------------------------
create table public.protocolos (
  id          bigint generated always as identity primary key,
  numero      text not null unique check (numero ~ '^[0-9A-Za-z./-]{4,40}$'),
  user_id     uuid not null default auth.uid() references auth.users (id),
  bairro_id   smallint not null references public.bairros (id),
  aberto_em   timestamptz not null,
  criado_em   timestamptz not null default now()
);

create type public.protocolo_evento_tipo as enum ('aberto', 'resolvido');

create table public.protocolo_eventos (
  id            bigint generated always as identity primary key,
  protocolo_id  bigint not null references public.protocolos (id),
  user_id       uuid not null default auth.uid() references auth.users (id),
  tipo          public.protocolo_evento_tipo not null,
  criado_em     timestamptz not null default now()
);
create index protocolo_eventos_idx on public.protocolo_eventos (protocolo_id, criado_em desc);

-- ---------------------------------------------------------------------------
-- Snapshots de status (a cada 15 min)
-- ---------------------------------------------------------------------------
create table public.status_snapshots (
  bairro_id     smallint not null references public.bairros (id),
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
create function public.bloquear_alteracao() returns trigger
language plpgsql as $$
begin
  raise exception 'Tabela % é somente inserção', tg_table_name;
end $$;

create trigger relatos_imutavel before update or delete on public.relatos
  for each row execute function public.bloquear_alteracao();
create trigger protocolo_eventos_imutavel before update or delete on public.protocolo_eventos
  for each row execute function public.bloquear_alteracao();
create trigger protocolos_imutavel before update or delete on public.protocolos
  for each row execute function public.bloquear_alteracao();

-- ---------------------------------------------------------------------------
-- Limite de frequência: 1 relato por usuário e bairro a cada 2 minutos
-- ---------------------------------------------------------------------------
create function public.limitar_relatos() returns trigger
language plpgsql as $$
begin
  if exists (
    select 1 from public.relatos r
    where r.user_id = new.user_id
      and r.bairro_id = new.bairro_id
      and r.criado_em > now() - interval '2 minutes'
  ) then
    raise exception 'Aguarde 2 minutos para enviar outro relato neste bairro'
      using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger relatos_limite before insert on public.relatos
  for each row execute function public.limitar_relatos();

-- Protocolo novo gera o evento "aberto" automaticamente
create function public.protocolo_aberto() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.protocolo_eventos (protocolo_id, user_id, tipo, criado_em)
  values (new.id, new.user_id, 'aberto', new.criado_em);
  return new;
end $$;

create trigger protocolos_evento_aberto after insert on public.protocolos
  for each row execute function public.protocolo_aberto();

-- Localização: arredonda (~100 m) e marca se está dentro do bairro
create function public.preparar_localizacao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.ponto is not null then
    new.ponto := st_setsrid(st_makepoint(round(st_x(new.ponto)::numeric, 3),
                                          round(st_y(new.ponto)::numeric, 3)), 4326);
    select st_dwithin(b.geom::geography, new.ponto::geography, 100)
      into new.dentro_do_bairro
      from public.relatos r join public.bairros b on b.id = r.bairro_id
     where r.id = new.relato_id;
  end if;
  return new;
end $$;

create trigger relato_localizacoes_preparar before insert on public.relato_localizacoes
  for each row execute function public.preparar_localizacao();

-- ---------------------------------------------------------------------------
-- Status atual (regra de cor em specs/status-bairros)
-- ---------------------------------------------------------------------------
create view public.protocolos_abertos
with (security_invoker = false) as
select p.id, p.numero, p.bairro_id, p.aberto_em, p.user_id
from public.protocolos p
where (select e.tipo from public.protocolo_eventos e
       where e.protocolo_id = p.id order by e.criado_em desc, e.id desc limit 1) = 'aberto';

create function public.status_bairros(em timestamptz default now())
returns table (bairro_id smallint, cor text, sem_luz int, voltou int, protocolos_abertos int)
language sql stable security definer set search_path = public as $$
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
create function public.salvar_snapshot() returns void
language sql security definer set search_path = public as $$
  insert into status_snapshots (bairro_id, capturado_em, cor, sem_luz, voltou, protocolos_abertos)
  select bairro_id, date_trunc('minute', now()), cor, sem_luz, voltou, protocolos_abertos
  from status_bairros();
$$;

create function public.expirar_localizacoes() returns void
language sql security definer set search_path = public as $$
  update relato_localizacoes set ponto = null, precisao_m = null
  where criado_em < now() - interval '12 months' and ponto is not null;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.bairros enable row level security;
alter table public.relatos enable row level security;
alter table public.relato_localizacoes enable row level security;
alter table public.protocolos enable row level security;
alter table public.protocolo_eventos enable row level security;
alter table public.status_snapshots enable row level security;

create policy "bairros públicos" on public.bairros for select using (true);
create policy "snapshots públicos" on public.status_snapshots for select using (true);

-- relatos: cada usuário só lê e cria os próprios
create policy "ler meus relatos" on public.relatos for select to authenticated using (user_id = auth.uid());
create policy "criar meu relato" on public.relatos for insert to authenticated with check (user_id = auth.uid());

-- localização: só inserção, do próprio relato; ninguém lê pela API
create policy "salvar localização do meu relato" on public.relato_localizacoes for insert to authenticated
  with check (exists (select 1 from public.relatos r where r.id = relato_id and r.user_id = auth.uid()));

-- protocolos: autor lê e cria os próprios; leitura pública via view sem user_id
create policy "ler meus protocolos" on public.protocolos for select to authenticated using (user_id = auth.uid());
create policy "criar meu protocolo" on public.protocolos for insert to authenticated with check (user_id = auth.uid());
create policy "resolver meu protocolo" on public.protocolo_eventos for insert to authenticated
  with check (tipo = 'resolvido' and user_id = auth.uid()
              and exists (select 1 from public.protocolos p where p.id = protocolo_id and p.user_id = auth.uid()));

-- Visão pública dos protocolos abertos, sem identificar o autor
create view public.protocolos_abertos_publico as
select id, numero, bairro_id, aberto_em from public.protocolos_abertos;
revoke all on public.protocolos_abertos from anon, authenticated;
grant select on public.protocolos_abertos_publico to anon, authenticated;

-- Protocolo já existe? (sem expor o autor)
create function public.buscar_protocolo(p_numero text)
returns table (numero text, bairro_id smallint, aberto_em timestamptz, resolvido boolean)
language sql stable security definer set search_path = public as $$
  select p.numero, p.bairro_id, p.aberto_em,
         not exists (select 1 from protocolos_abertos a where a.id = p.id)
  from protocolos p where p.numero = p_numero;
$$;

revoke execute on function public.salvar_snapshot() from public, anon, authenticated;
revoke execute on function public.expirar_localizacoes() from public, anon, authenticated;
grant execute on function public.status_bairros(timestamptz) to anon, authenticated;
grant execute on function public.buscar_protocolo(text) to anon, authenticated;

