# Paraty sem luz

Mapa colaborativo das faltas de luz em Paraty (RJ). Moradores informam se estão sem luz, cadastram os protocolos abertos na Enel, e o mapa mostra cada bairro em verde, amarelo ou vermelho. Os dados viram relatórios públicos para cobrar vereadores e órgãos públicos.

> Projeto em desenvolvimento (fase 1: MVP web). Nome provisório.
>
> **Prévia com dados simulados:** https://mateusschulz.github.io/paraty-sem-luz/

<p align="center">
  <img src="docs/imagens/mapa.png" width="240" alt="Mapa de Paraty com os bairros coloridos">
  <img src="docs/imagens/bairro.png" width="240" alt="Painel do bairro com botões de relato e protocolos">
  <img src="docs/imagens/relatorio.png" width="240" alt="Relatório para a Câmara">
</p>

## Por quê

Na zona rural de Paraty a luz cai com qualquer chuva ou vento e pode ficar dias sem voltar. No fim do ano, com a cidade cheia de turistas, piora. Não existe hoje uma visão pública de onde está sem luz nem de quantos protocolos seguem sem resposta.

## Como funciona

| Cor | Significado |
|---|---|
| 🟢 Verde | Sem relatos de falta (luz voltou ou ninguém relatou) |
| 🟡 Amarelo | Há relatos de falta, mas sem maioria |
| 🔴 Vermelho | Mais de 80% dos relatos são de falta, com pelo menos 3 pessoas |

Regras completas em [`openspec/changes/mvp-fase-1/specs/status-bairros`](openspec/changes/mvp-fase-1/specs/status-bairros/spec.md).

## Feito para funcionar quando tudo cai

Falta de luz costuma derrubar também a internet e a bateria do celular. Por isso:

- **PWA instalável** que abre sem conexão (service worker com o app e os tiles do mapa em cache).
- **Último status salvo** aparece offline, com a idade da informação.
- **Fila de relatos:** relato feito sem internet fica no aparelho e é enviado quando a conexão volta, com a hora real em que foi feito.
- **Mapa de reserva:** se os tiles não carregam, o app mostra só os bairros sobre fundo liso.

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
npm run web                  # sem .env.local, roda com dados simulados
cp .env.example .env.local   # opcional: chaves do Supabase para dados reais
```

Comandos úteis: `npm run typecheck`, `npm run lint`, `npm run spec:validate`, `npm run build:web`.

### Banco

As migrations ficam em `supabase/migrations`. Para testar a regra das cores num Postgres local com PostGIS:

```bash
createdb paraty
psql -d paraty -c "create role anon; create role authenticated"
for f in supabase/tests/stub-auth-local.sql supabase/migrations/*.sql; do psql -v ON_ERROR_STOP=1 -d paraty -f "$f"; done
psql -d paraty -f supabase/tests/cenarios.sql
```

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
- Bairros: pontos conferidos com o [Overture Maps](https://overturemaps.org) (divisões e lugares, base OpenStreetMap, ODbL) e limites gerados por Voronoi recortado pelo município (`scripts/gerar-bairros.py`). Ainda são aproximados.
- Mapa base: © colaboradores do OpenStreetMap, tiles OpenFreeMap.

## Licença

[MIT](LICENSE) © Mateus Schulz
