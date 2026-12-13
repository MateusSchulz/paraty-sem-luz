-- Score de confiabilidade (só análise; não muda a cor). Ver openspec/changes/fase-2-confiabilidade.
create or replace function paraty.confiabilidade_usuarios(desde timestamptz default now() - interval '90 days')
returns table (
  user_id uuid,
  relatos_sem_luz int,
  resolvidos int,
  confirmados int,
  abandonados int,
  score numeric
)
language sql stable security definer set search_path = paraty, public, extensions as $$
  with base as (
    select r.id, r.user_id, r.bairro_id, r.criado_em
    from relatos r
    where r.status = 'sem_luz'
      and r.criado_em >= desde
      and r.criado_em < now() - interval '72 hours'
  ),
  desfecho as (
    select b.user_id,
      case
        when exists (select 1 from relatos p where p.user_id = b.user_id and p.bairro_id = b.bairro_id
                       and p.status = 'voltou' and p.criado_em > b.criado_em
                       and p.criado_em <= b.criado_em + interval '72 hours') then 'resolvido'
        when exists (select 1 from relatos p where p.user_id = b.user_id and p.bairro_id = b.bairro_id
                       and p.status = 'sem_luz' and p.criado_em >= b.criado_em + interval '20 hours'
                       and p.criado_em <= b.criado_em + interval '72 hours') then 'confirmado'
        when exists (select 1 from relatos v where v.user_id <> b.user_id and v.bairro_id = b.bairro_id
                       and v.status = 'voltou' and v.criado_em > b.criado_em
                       and v.criado_em <= b.criado_em + interval '72 hours')
         and not exists (select 1 from relatos p where p.user_id = b.user_id and p.bairro_id = b.bairro_id
                       and p.criado_em > b.criado_em and p.criado_em <= b.criado_em + interval '72 hours') then 'abandonado'
        else 'neutro'
      end as tipo
    from base b
  )
  select d.user_id,
         count(*)::int,
         count(*) filter (where tipo = 'resolvido')::int,
         count(*) filter (where tipo = 'confirmado')::int,
         count(*) filter (where tipo = 'abandonado')::int,
         round((count(*) filter (where tipo in ('resolvido', 'confirmado')) + 1)::numeric
               / (count(*) filter (where tipo in ('resolvido', 'confirmado', 'abandonado')) + 2), 3)
  from desfecho d
  group by d.user_id;
$$;

revoke execute on function paraty.confiabilidade_usuarios(timestamptz) from public, anon, authenticated;
