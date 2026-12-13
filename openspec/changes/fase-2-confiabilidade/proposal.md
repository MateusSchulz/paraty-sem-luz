## Why

Quem relata "sem luz" e some (não confirma nem avisa que voltou) deixa o bairro vermelho por mais tempo do que devia. O Schulz pediu que esse usuário seja penalizado no futuro. Antes de mexer na cor, precisamos medir: quantos são, e se o score separa bem quem é confiável.

## What Changes

- Função privada `paraty.confiabilidade_usuarios(desde)` que calcula, por usuário, o histórico de relatos "sem luz" e um score de 0 a 1.
- Só análise: a cor dos bairros NÃO muda nesta change.

## Capabilities

### New Capabilities

- `confiabilidade`: score de confiabilidade do usuário a partir do próprio histórico.

### Modified Capabilities

Nenhuma.

## Impact

- Banco: função `security definer` sem acesso para `anon` e `authenticated` (dados por usuário não são públicos).
