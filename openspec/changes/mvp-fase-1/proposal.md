## Why

Em Paraty (RJ), principalmente na zona rural, a luz cai com frequência (chuva, vento, árvores) e a Enel demora a resolver. No fim do ano a cidade enche e o problema piora. Hoje não existe uma visão pública de quais bairros estão sem luz nem de quantos protocolos seguem abertos, o que enfraquece a pressão de moradores sobre vereadores e órgãos públicos.

## What Changes

- Mapa público de Paraty com cada bairro em verde, amarelo ou vermelho conforme os relatos.
- Relato rápido do morador: "estou sem luz" ou "a luz voltou", por bairro.
- Cadastro e listagem de protocolos de atendimento da Enel em aberto.
- Identificação anônima por aparelho, sem dados pessoais.
- Coleta histórica completa e imutável (relatos, protocolos, localização e snapshots de status) para análises futuras.
- Página pública de relatório por período, com link para compartilhar.

## Capabilities

### New Capabilities

- `status-bairros`: cálculo e exibição do status (cor) de cada bairro no mapa.
- `relatos`: envio de relatos de falta e retorno de energia pelos moradores.
- `protocolos-enel`: registro, listagem e encerramento de protocolos da Enel.
- `identificacao`: identificação anônima e persistente do usuário por aparelho.
- `dados-historicos`: armazenamento imutável de eventos, localização e snapshots.
- `relatorio-publico`: relatório público por período para imprensa e vereadores.

### Modified Capabilities

(nenhuma; projeto novo)

## Impact

- Novo app Expo (web, iOS e Android) e novo projeto Supabase (Postgres + PostGIS).
- Dados pessoais: localização aproximada com consentimento (LGPD). Exige política de privacidade.
- Hospedagem web em `paraty.mschulz.dev`.
