## ADDED Requirements

### Requirement: Linha do tempo do bairro
O sistema SHALL mostrar, para cada bairro, a cor ao longo dos últimos 7 dias, a partir dos snapshots de 15 minutos, agrupando snapshots seguidos da mesma cor num único período.

#### Scenario: Bairro com uma queda
- **WHEN** um bairro ficou amarelo das 14h às 18h de ontem e verde no resto da semana
- **THEN** a linha do tempo mostra um período amarelo de 4 horas ontem e o resto em verde

#### Scenario: Sem snapshots
- **WHEN** não há snapshots num intervalo (ex.: antes do lançamento)
- **THEN** esse intervalo aparece como "sem dados", sem cor de status

### Requirement: Resumo do bairro
O sistema SHALL mostrar o total de horas com falta (amarelo ou vermelho), o número de quedas (períodos de falta) e a duração da maior falta no período.

#### Scenario: Duas quedas
- **WHEN** o bairro teve uma falta de 3 h e outra de 10 h na semana
- **THEN** o resumo mostra 13 h com falta, 2 quedas e maior falta de 10 h
