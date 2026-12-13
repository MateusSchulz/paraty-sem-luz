# Paraty sem luz

Mapa colaborativo das faltas de luz em Paraty (RJ). Moradores informam se estão sem luz, cadastram os protocolos abertos na Enel, e o mapa mostra cada bairro em verde, amarelo ou vermelho. Os dados viram relatórios públicos para cobrar vereadores e órgãos públicos.

> Projeto em desenvolvimento (fase 1: MVP web). Nome provisório.

## Por quê

Na zona rural de Paraty a luz cai com qualquer chuva ou vento e pode ficar dias sem voltar. No fim do ano, com a cidade cheia de turistas, piora. Não existe hoje uma visão pública de onde está sem luz nem de quantos protocolos seguem sem resposta.

## Como funciona

| Cor | Significado |
|---|---|
| 🟢 Verde | Moradores disseram que a luz voltou e não há relatos de falta |
| 🟡 Amarelo | Há relatos de falta, mas sem maioria |
| 🔴 Vermelho | Mais de 80% dos relatos são de falta, com pelo menos 3 pessoas |
| ⚪ Cinza | Sem relatos |

Regras completas em [`openspec/changes/mvp-fase-1/specs/status-bairros`](openspec/changes/mvp-fase-1/specs/status-bairros/spec.md).

## Stack

- **App:** [Expo](https://expo.dev) (React Native + TypeScript + Expo Router) para web, iOS e Android
- **Mapa:** MapLibre (`maplibre-gl` na web, `@maplibre/maplibre-react-native` no app) com tiles OpenFreeMap/OpenStreetMap
- **Backend:** [Supabase](https://supabase.com) (Postgres + PostGIS, Auth anônima, RLS, pg_cron)
- **Specs:** [OpenSpec](https://github.com/Fission-AI/OpenSpec) (spec-driven development)
- **Web:** Vercel em `paraty.mschulz.dev`

## Decisões de arquitetura

- **Eventos imutáveis:** relatos e mudanças de protocolo só são inseridos, nunca editados. O status é calculado no banco (`status_bairros()`), então web e apps nunca divergem, e todo o histórico fica disponível para análise.
- **Snapshots a cada 15 min** da cor de cada bairro, para reconstruir qualquer momento.
- **Privacidade (LGPD):** login anônimo, sem nome ou CPF. Localização opcional, arredondada (~100 m), privada e apagada após 12 meses.

Detalhes em [`design.md`](openspec/changes/mvp-fase-1/design.md) e no [plano do MVP](docs/plano-mvp.md).

## Rodando localmente

```bash
npm install
cp .env.example .env.local   # preencha com as chaves do Supabase
npm run web
```

Comandos úteis: `npm run typecheck`, `npm run lint`, `npm run spec:validate`, `npm run build:web`.

### Banco

As migrations ficam em `supabase/migrations`. Para testar a regra das cores num Postgres local com PostGIS:

```bash
createdb paraty
psql -d paraty -c "create role anon; create role authenticated" -f supabase/tests/stub-auth-local.sql -f supabase/migrations/*.sql
psql -d paraty -f supabase/tests/cenarios.sql
```

### Deploy do banco

Migrations novas em `supabase/migrations` são aplicadas automaticamente no Supabase pelo GitHub Actions quando entram na `main` ([migrations.yml](.github/workflows/migrations.yml)). Em PRs, roda um dry-run. O CI ([ci.yml](.github/workflows/ci.yml)) checa tipos, specs e os cenários SQL num Postgres + PostGIS.

## Estrutura

```
src/app/          telas (Expo Router)
src/components/   componentes (mapa .web.tsx / nativo .tsx)
src/lib/          configuração e utilitários
data/             geodados (contorno do município, bairros)
supabase/         migrations e testes SQL
openspec/         specs e changes
docs/             plano e decisões
```

## Dados

- Contorno do município: IBGE, via [tbrugz/geodata-br](https://github.com/tbrugz/geodata-br).
- Mapa base: © colaboradores do OpenStreetMap, tiles OpenFreeMap.

## Licença

[MIT](LICENSE) © Mateus Schulz
