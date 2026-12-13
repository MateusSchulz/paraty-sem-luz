## Purpose

Identificar cada usuário de forma estável e sem dados pessoais, para ligar relatos ao mesmo autor e permitir, no futuro, medir a confiabilidade de cada um.

## ADDED Requirements

### Requirement: Identidade anônima por aparelho
O sistema SHALL criar automaticamente um identificador anônimo e persistente na primeira abertura do app, sem pedir nome, e-mail, telefone ou CPF.

#### Scenario: Primeiro acesso
- **WHEN** o usuário abre o app pela primeira vez
- **THEN** um identificador é criado sem nenhuma tela de cadastro

#### Scenario: Retorno
- **WHEN** o usuário volta ao app no mesmo aparelho
- **THEN** o mesmo identificador é usado

### Requirement: Identificador não é público
O identificador do usuário MUST NOT aparecer no mapa, nas listas ou nos relatórios públicos.

#### Scenario: Relatório público
- **WHEN** alguém abre o relatório público
- **THEN** só vê dados agregados por bairro, sem identificadores
