-- Decisão (13/12): não existe cinza. Sem relatos "sem luz" ativos = verde.
create or replace function paraty.status_bairros(em timestamptz default now())
returns table (bairro_id smallint, cor text, sem_luz int, voltou int, protocolos_abertos int)
language sql stable security definer set search_path = paraty, public, extensions as $$
  with ultimo as (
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
  prot as (
    select p.bairro_id, p.user_id from protocolos p
    where p.criado_em <= em
      and (select e.tipo from protocolo_eventos e
           where e.protocolo_id = p.id and e.criado_em <= em
           order by e.criado_em desc, e.id desc limit 1) = 'aberto'
  ),
  votos as (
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
           else 'verde'
         end as cor,
         sem_luz, voltou, protocolos_abertos
  from agg;
$$;
