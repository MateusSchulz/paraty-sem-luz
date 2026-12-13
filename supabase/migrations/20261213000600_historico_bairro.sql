-- Histórico do bairro: junta snapshots seguidos da mesma cor em períodos.
-- Um buraco maior que 20 min entre snapshots encerra o período (fica "sem dados").
create or replace function paraty.historico_bairro(bairro smallint, inicio timestamptz, fim timestamptz)
returns table (cor text, de timestamptz, ate timestamptz)
language sql stable security definer set search_path = paraty, public, extensions as $$
  with s as (
    select s.cor, s.capturado_em,
           lag(s.cor) over w as cor_anterior,
           lag(s.capturado_em) over w as em_anterior
    from status_snapshots s
    where s.bairro_id = bairro and s.capturado_em >= inicio and s.capturado_em < fim
    window w as (order by s.capturado_em)
  ),
  marcado as (
    select cor, capturado_em,
           sum(case when cor_anterior is distinct from cor
                      or capturado_em - em_anterior > interval '20 minutes' then 1 else 0 end)
             over (order by capturado_em) as grupo
    from s
  )
  select cor, min(capturado_em), least(max(capturado_em) + interval '15 minutes', fim)
  from marcado
  group by grupo, cor
  order by 2;
$$;

grant execute on function paraty.historico_bairro(smallint, timestamptz, timestamptz) to anon, authenticated;
