## Purpose

Mostrar no mapa, de forma simples, quais bairros de Paraty estão sem luz agora, a partir dos relatos dos moradores e dos protocolos abertos.

## ADDED Requirements

### Requirement: Relatos ativos por bairro
O sistema SHALL considerar, para cada bairro, apenas o último relato de cada usuário. Um relato "sem luz" MUST permanecer ativo sem limite de tempo até o usuário informar que a luz voltou. Um relato "voltou" MUST ficar ativo por 24 horas.

#### Scenario: Falta longa continua contando
- **WHEN** um usuário relata "sem luz" e não envia novo relato por 3 dias
- **THEN** o relato continua ativo no cálculo do bairro

#### Scenario: Retorno antigo expira
- **WHEN** um relato "voltou" tem mais de 24 horas
- **THEN** ele deixa de contar no cálculo do bairro

### Requirement: Relato sem confirmação deixa de contar
O sistema SHALL desconsiderar um relato "sem luz" quando o usuário não confirmar por 72 horas E existir no mesmo bairro um relato "voltou" ativo de outro usuário, feito depois do relato desconsiderado.

#### Scenario: Usuário esquece de avisar
- **GIVEN** um relato "sem luz" sem confirmação há 73 horas
- **WHEN** outro morador do bairro relatou "voltou" depois dele
- **THEN** o relato antigo não conta mais para a cor do bairro

#### Scenario: Ninguém disse que voltou
- **GIVEN** um relato "sem luz" sem confirmação há 5 dias
- **WHEN** nenhum outro morador relatou "voltou" depois dele
- **THEN** o relato continua contando

### Requirement: Protocolo aberto conta como sem luz
O sistema SHALL contar cada protocolo Enel aberto como um relato "sem luz" ativo do usuário que o cadastrou, até ser marcado como resolvido.

#### Scenario: Protocolo aberto
- **WHEN** um usuário cadastra um protocolo aberto no bairro e não envia relato
- **THEN** o bairro conta um "sem luz" para esse usuário

### Requirement: Cor do bairro
O sistema SHALL pintar o bairro de vermelho quando mais de 80% dos relatos ativos forem "sem luz" e houver pelo menos 3 usuários distintos; de amarelo quando houver algum "sem luz" ativo sem atingir o vermelho; de verde quando não houver "sem luz" ativo e houver ao menos um "voltou" ativo; e de cinza quando não houver relatos ativos.

#### Scenario: Maioria sem luz
- **WHEN** 9 de 10 usuários ativos do bairro relatam "sem luz"
- **THEN** o bairro fica vermelho

#### Scenario: Poucos relatos
- **WHEN** apenas 2 usuários relatam "sem luz" e nenhum "voltou"
- **THEN** o bairro fica amarelo

#### Scenario: Luz voltou para todos
- **WHEN** todos os relatos ativos do bairro são "voltou"
- **THEN** o bairro fica verde

#### Scenario: Sem dados
- **WHEN** o bairro não tem relatos ativos
- **THEN** o bairro fica cinza

### Requirement: Atualização ao vivo
O mapa SHALL refletir um novo relato em até 30 segundos para quem está com o mapa aberto, sem recarregar a página.

#### Scenario: Novo relato
- **WHEN** um morador envia um relato que muda a cor do bairro
- **THEN** outro usuário com o mapa aberto vê a nova cor em até 30 segundos
