## Why

O mapa mostra só o agora. Para cobrar a Enel e a Câmara, o morador precisa mostrar há quanto tempo o bairro sofre: quantas vezes a luz caiu na semana, quanto tempo durou a pior falta. Os snapshots de 15 min já guardam isso desde o MVP.

## What Changes

- Função `paraty.historico_bairro(bairro, inicio, fim)` que junta snapshots seguidos da mesma cor em períodos.
- Tela `/bairro/[slug]` com a linha do tempo dos últimos 7 dias (uma faixa por dia), total de horas sem luz, número de quedas e a maior falta.
- Link "Ver histórico" no painel do bairro.

## Capabilities

### New Capabilities

- `historico-bairro`: linha do tempo pública da situação de cada bairro.

### Modified Capabilities

Nenhuma.

## Impact

- Banco: nova função somente leitura sobre `status_snapshots` (já pública).
- App: nova rota e método `historico` no contrato `Dados` (mock e Supabase).
