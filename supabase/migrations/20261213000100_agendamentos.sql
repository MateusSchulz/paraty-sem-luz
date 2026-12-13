-- Agendamentos (pg_cron): snapshot a cada 15 min e limpeza mensal de localizações
create extension if not exists pg_cron;
select cron.schedule('paraty-snapshot', '*/15 * * * *', $$select paraty.salvar_snapshot()$$);
select cron.schedule('paraty-expirar-localizacoes', '0 3 1 * *', $$select paraty.expirar_localizacoes()$$);
