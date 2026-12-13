-- Relato feito sem internet: guarda a hora em que a pessoa relatou no aparelho.
-- criado_em continua sendo a hora de chegada e é o que vale para a cor do bairro.
alter table paraty.relatos
  add column informado_em timestamptz;

alter table paraty.relatos
  add constraint relatos_informado_em_valido
  check (informado_em is null or (informado_em <= criado_em + interval '5 minutes'
                                  and informado_em >= criado_em - interval '7 days'));

comment on column paraty.relatos.informado_em is
  'Hora informada pelo aparelho quando o relato foi feito offline e enviado depois. Nulo se enviado na hora.';
