\set ON_ERROR_STOP 1
set search_path = paraty, public, extensions;
insert into bairros (slug,nome,zona,geom) values
 ('a','A','rural', st_multi(st_makeenvelope(-44.8,-23.3,-44.7,-23.2,4326))),
 ('b','B','rural', st_multi(st_makeenvelope(-44.7,-23.3,-44.6,-23.2,4326))),
 ('c','C','rural', st_multi(st_makeenvelope(-44.6,-23.3,-44.5,-23.2,4326))),
 ('d','D','rural', st_multi(st_makeenvelope(-44.5,-23.3,-44.4,-23.2,4326)));
insert into auth.users select ('00000000-0000-0000-0000-00000000000'||i)::uuid from generate_series(1,9) i;
-- A: 9 sem luz (3 dias atrás) + 1 voltou -> u1..u9 sem luz, usar u1..u9; vermelho
insert into relatos(user_id,bairro_id,status,criado_em) select ('00000000-0000-0000-0000-00000000000'||i)::uuid,1,'sem_luz',now()-interval '3 days' from generate_series(1,9) i;
-- B: 2 sem luz -> amarelo
insert into relatos(user_id,bairro_id,status,criado_em) select ('00000000-0000-0000-0000-00000000000'||i)::uuid,2,'sem_luz',now()-interval '1 hour' from generate_series(1,2) i;
-- C: u1 sem luz 73h atrás, u2 voltou 1h atrás -> u1 desconsiderado -> verde
insert into relatos(user_id,bairro_id,status,criado_em) values ('00000000-0000-0000-0000-000000000001',3,'sem_luz',now()-interval '73 hours'),('00000000-0000-0000-0000-000000000002',3,'voltou',now()-interval '1 hour');
-- D: protocolo aberto de u3 + voltou antigo (30h) de u4 -> amarelo, 1 protocolo
insert into relatos(user_id,bairro_id,status,criado_em) values ('00000000-0000-0000-0000-000000000004',4,'voltou',now()-interval '30 hours');
insert into protocolos(numero,user_id,bairro_id,aberto_em) values ('123456','00000000-0000-0000-0000-000000000003',4,now());
select * from status_bairros() order by 1;
-- imutabilidade
do $$ begin update relatos set status='voltou' where id=1; raise exception 'FALHOU'; exception when others then raise notice 'imutavel ok: %', sqlerrm; end $$;
-- limite 2 min
do $$ begin insert into relatos(user_id,bairro_id,status) values ('00000000-0000-0000-0000-000000000005',2,'sem_luz');
  insert into relatos(user_id,bairro_id,status) values ('00000000-0000-0000-0000-000000000005',2,'sem_luz'); raise exception 'FALHOU';
exception when others then raise notice 'limite ok: %', sqlerrm; end $$;
-- localização arredondada e dentro do bairro
insert into relato_localizacoes(relato_id,ponto,precisao_m) values (1, st_setsrid(st_makepoint(-44.75123,-23.25678),4326), 12);
select st_astext(ponto), dentro_do_bairro from relato_localizacoes;
-- RLS como anon
set role anon;
do $$ begin perform count(*) from relato_localizacoes; raise exception 'FALHOU: anon leu localizacoes';
exception when insufficient_privilege then raise notice 'anon sem acesso a localizacoes ok'; end $$;
do $$ begin perform count(*) from relatos; raise exception 'FALHOU: anon leu relatos';
exception when insufficient_privilege then raise notice 'anon sem acesso a relatos ok'; end $$;
select * from protocolos_abertos_publico;
select * from buscar_protocolo('123456');
reset role;
-- resolver protocolo como autor
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
insert into protocolo_eventos(protocolo_id,tipo) values (1,'resolvido');
reset role;
select bairro_id,cor,protocolos_abertos from status_bairros() where bairro_id=4; -- esperado: verde (sem relatos ativos)
select salvar_snapshot(); select count(*) snapshots from status_snapshots;
-- relatório: 1 snapshot (15 min) por bairro já salvo acima
select bairro_id, horas_com_falta, relatos from relatorio(now() - interval '7 days', now() + interval '1 minute') order by 1;
-- histórico: 14h-18h amarelo, buraco 20h-21h vira "sem dados"
insert into status_snapshots (bairro_id, capturado_em, cor, sem_luz, voltou, protocolos_abertos)
select 3, t, case when t >= '2026-12-12 14:00+00' and t < '2026-12-12 18:00+00' then 'amarelo' else 'verde' end, 0, 0, 0
from generate_series('2026-12-12 00:00+00'::timestamptz, '2026-12-12 23:45+00', '15 min') t
where t < '2026-12-12 20:00+00' or t >= '2026-12-12 21:00+00';
do $$ declare n int; a interval; begin
  select count(*), max(ate - de) filter (where cor = 'amarelo') into n, a
  from historico_bairro(3::smallint, '2026-12-12 00:00+00', '2026-12-13 00:00+00');
  if n <> 4 or a <> interval '4 hours' then raise exception 'FALHOU: historico % periodos, amarelo %', n, a; end if;
  raise notice 'historico ok';
end $$;
-- confiabilidade: usuário 7 avisa que voltou (bom); usuário 8 some depois que o vizinho 9 diz que voltou (ruim)
insert into relatos (user_id, bairro_id, status, criado_em) values
  ('00000000-0000-0000-0000-000000000007', 5, 'sem_luz', now() - interval '10 days'),
  ('00000000-0000-0000-0000-000000000007', 5, 'voltou',  now() - interval '10 days' + interval '5 hours'),
  ('00000000-0000-0000-0000-000000000008', 6, 'sem_luz', now() - interval '9 days'),
  ('00000000-0000-0000-0000-000000000009', 6, 'voltou',  now() - interval '9 days' + interval '10 hours');
do $$ declare s7 numeric; s8 numeric; a8 int; begin
  select score into s7 from confiabilidade_usuarios() where user_id = '00000000-0000-0000-0000-000000000007';
  select score, abandonados into s8, a8 from confiabilidade_usuarios() where user_id = '00000000-0000-0000-0000-000000000008';
  if not (s7 > 0.5 and s8 < 0.5 and a8 = 1) then raise exception 'FALHOU: confiabilidade s7=% s8=% a8=%', s7, s8, a8; end if;
  raise notice 'confiabilidade ok (s7=%, s8=%)', s7, s8;
end $$;
set role authenticated;
do $$ begin perform * from confiabilidade_usuarios(); raise exception 'FALHOU: app leu confiabilidade';
exception when insufficient_privilege then raise notice 'confiabilidade privada ok'; end $$;
reset role;
