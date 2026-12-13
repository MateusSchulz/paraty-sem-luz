## Purpose

Registrar e expor os protocolos de atendimento abertos na Enel, para mostrar a demanda não atendida por bairro.

## ADDED Requirements

### Requirement: Cadastrar protocolo
O usuário SHALL poder cadastrar um protocolo da Enel informando número, bairro e data de abertura. O mesmo número MUST NOT ser cadastrado duas vezes.

#### Scenario: Protocolo novo
- **WHEN** o usuário informa um número de protocolo ainda não cadastrado
- **THEN** o protocolo é salvo como aberto

#### Scenario: Protocolo repetido
- **WHEN** o usuário informa um número já cadastrado
- **THEN** o sistema avisa que ele já existe e mostra o bairro e o tempo em aberto

### Requirement: Listar protocolos abertos
O sistema SHALL listar publicamente os protocolos abertos por bairro, com o tempo em aberto.

#### Scenario: Lista do bairro
- **WHEN** o usuário abre um bairro no mapa
- **THEN** vê os protocolos abertos daquele bairro, do mais antigo ao mais novo

### Requirement: Encerrar protocolo
O usuário que cadastrou o protocolo SHALL poder marcá-lo como resolvido. Encerrar MUST registrar a data e hora.

#### Scenario: Protocolo resolvido
- **WHEN** o autor marca o protocolo como resolvido
- **THEN** ele sai da lista de abertos e o tempo total fica registrado
