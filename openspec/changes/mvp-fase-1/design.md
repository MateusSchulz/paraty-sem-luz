## Context

Projeto novo. Mantido por uma pessoa com pouco tempo, então a prioridade é pouca infraestrutura e custo zero no início. O repositório é público (portfólio); banco e segredos ficam fora. Ver `proposal.md` para o porquê e `specs/` para os requisitos.

## Goals / Non-Goals

**Goals**
- Um código para web, iOS e Android, com a web publicada primeiro.
- Toda a regra de negócio da cor no banco, para que web e apps nunca divirjam.
- Dados guardados como eventos desde o primeiro dia.

**Non-Goals**
- Login com Google/Apple, push, score de confiabilidade, telas de histórico e ranking (fase 2).
- Integração com sistemas da Enel (não há API pública).

## Decisions

1. **Expo (React Native + Expo Router)**: um código para web e lojas. *Alternativa*: Next.js na web e app nativo depois, o que duplicaria o código.
2. **Mapa**: `maplibre-gl` na web e `@maplibre/maplibre-react-native` no app, com o mesmo estilo e o mesmo GeoJSON. Componente com arquivos `.web.tsx` e `.native.tsx`. *Alternativa*: Google Maps, que exige chave e cobrança.
3. **Supabase (Postgres + PostGIS)** num projeto compartilhado (`mschulz`), com tudo no schema `paraty` e acesso concedido tabela por tabela. Usa Auth anônima (cumpre `identificacao`), RLS para separar dado público de privado, `pg_cron` para os snapshots. *Alternativa*: Firebase, sem geodados nem SQL para relatórios.
4. **Event sourcing simples**: tabelas `relatos` e `protocolo_eventos` só aceitam INSERT (trigger bloqueia UPDATE/DELETE). O status atual vem de uma função SQL `status_bairros()`. O estado de protocolo vem do último evento.
5. **Localização em tabela separada** (`relato_localizacoes`) sem nenhuma policy de leitura pública. Coordenada arredondada para 3 casas no INSERT (trigger). Um job mensal apaga coordenadas com mais de 12 meses.
6. **Bairros**: limites montados a partir do contorno do município (IBGE) e de pontos das comunidades, com polígonos de Voronoi recortados pelo município. É uma aproximação, refinada à mão com moradores. Os limites ficam versionados em `data/bairros.geojson`.
7. **Hospedagem web**: export estático do Expo na Vercel, em `paraty.mschulz.dev` (DNS na Cloudflare, CNAME só DNS).
8. **Mapa ao vivo por consulta a cada 20 s** de `status_bairros()`. Relatos não são públicos, então Realtime exigiria uma tabela extra; a consulta é barata e cumpre os 30 s da spec. *Alternativa*: Realtime Broadcast via trigger, se o volume crescer.
9. **Antiabuso no MVP**: limite de 1 relato a cada 2 minutos por usuário e bairro (trigger). Captcha (Turnstile) entra se houver abuso.

## Risks / Trade-offs

- [Pessoa apaga o app e ganha novo ID] → aceitável no MVP; login Google/Apple na fase 2 resolve.
- [Fraude com vários aparelhos] → regra de 3 usuários para vermelho; localização guardada para análise posterior.
- [Supabase Free pausa após 7 dias sem uso] → o cron de snapshots mantém o banco ativo; plano Pro se crescer.
- [Limites de bairro imprecisos] → revisão com moradores; o relato é por bairro escolhido, não pelo polígono.
- [Pouca bateria e internet durante a falta] → página leve, relato em 2 toques.

## Migration Plan

1. Criar projeto Supabase (região São Paulo) e aplicar `supabase/migrations`.
2. Carregar `data/bairros.geojson` com o script de seed.
3. Deploy web na Vercel e CNAME `paraty` na Cloudflare.
Rollback: o app web volta para a versão anterior na Vercel; migrations novas sempre aditivas.

## Open Questions

- Lista final de comunidades rurais (validar com o Schulz e moradores).
