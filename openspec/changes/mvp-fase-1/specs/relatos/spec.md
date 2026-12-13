## Purpose

Permitir que o morador informe, em poucos toques, que está sem luz ou que a luz voltou no seu bairro.

## ADDED Requirements

### Requirement: Enviar relato
O usuário SHALL poder enviar um relato com status "sem luz" ou "voltou" para um bairro de Paraty.

#### Scenario: Relato enviado
- **WHEN** o usuário escolhe o bairro e toca em "Estou sem luz"
- **THEN** o relato é salvo e o usuário vê a confirmação

### Requirement: Sugestão de bairro pela localização
Quando o usuário permitir a localização, o sistema SHALL sugerir o bairro em que ele está. O usuário MUST poder trocar o bairro sugerido.

#### Scenario: Localização permitida
- **WHEN** o usuário permite a localização e está dentro de um bairro mapeado
- **THEN** esse bairro aparece pré-selecionado

#### Scenario: Localização negada
- **WHEN** o usuário nega a localização
- **THEN** ele escolhe o bairro numa lista e o relato é aceito normalmente

### Requirement: Confirmação periódica
O sistema SHALL perguntar "Ainda sem luz?" a cada 24 horas ao usuário com relato "sem luz" ativo. A resposta MUST gerar um novo relato ("sem luz" confirmado ou "voltou").

#### Scenario: Usuário confirma
- **WHEN** o usuário abre o app 24 horas após o relato e responde "Ainda sem luz"
- **THEN** um relato de confirmação é registrado

### Requirement: Limite de frequência
O sistema MUST recusar mais de 1 relato do mesmo usuário para o mesmo bairro em menos de 2 minutos.

#### Scenario: Relatos repetidos
- **WHEN** o usuário envia dois relatos no mesmo bairro com 30 segundos de diferença
- **THEN** o segundo é recusado com uma mensagem explicando o motivo

### Requirement: Relato sem internet
O app SHALL guardar no aparelho o relato feito sem conexão e enviá-lo automaticamente quando a conexão voltar. O relato enviado depois MUST registrar a hora em que foi feito (`informado_em`); a cor do bairro continua usando a hora de chegada.

#### Scenario: Relato offline
- **WHEN** o usuário toca "Estou sem luz" sem internet
- **THEN** o app avisa que o relato foi guardado e o envia quando a conexão voltar, com `informado_em` igual à hora do toque

#### Scenario: Vários relatos offline no mesmo bairro
- **WHEN** o usuário faz dois relatos offline no mesmo bairro
- **THEN** só o último é enviado

### Requirement: App abre sem internet
O app web SHALL ser instalável (PWA) e abrir sem conexão, mostrando o último status salvo dos bairros e há quanto tempo ele foi obtido.

#### Scenario: Abrir offline
- **WHEN** o usuário abre o app instalado sem internet
- **THEN** o mapa aparece com o último status salvo e o aviso "Sem conexão. Mostrando o mapa de há X"
