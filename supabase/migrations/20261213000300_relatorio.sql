-- Relatório público por período (spec relatorio-publico).
-- Horas com falta = snapshots (15 min) em que o bairro estava amarelo ou vermelho.
create or replace function paraty.relatorio(inicio timestamptz, fim timestamptz)
returns table (
  bairro_id smallint,
  horas_com_falta numeric,
  horas_maioria_sem_luz numeric,
  relatos int,
  protocolos_registrados int,
  protocolos_abertos int
)
language sql stable security definer set search_path = paraty, public, extensions as $$
  select b.id,
         coalesce((select count(*) filter (where s.cor in ('amarelo', 'vermelho')) * 0.25
                   from status_snapshots s
                   where s.bairro_id = b.id and s.capturado_em >= inicio and s.capturado_em < fim), 0),
         coalesce((select count(*) filter (where s.cor = 'vermelho') * 0.25
                   from status_snapshots s
                   where s.bairro_id = b.id and s.capturado_em >= inicio and s.capturado_em < fim), 0),
         (select count(*) from relatos r
           where r.bairro_id = b.id and r.criado_em >= inicio and r.criado_em < fim)::int,
         (select count(*) from protocolos p
           where p.bairro_id = b.id and p.criado_em >= inicio and p.criado_em < fim)::int,
         (select count(*) from protocolos_abertos a where a.bairro_id = b.id)::int
  from bairros b;
$$;

grant execute on function paraty.relatorio(timestamptz, timestamptz) to anon, authenticated;
