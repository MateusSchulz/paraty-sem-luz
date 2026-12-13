# Tasks

## 1. Setup

- [x] 1.1 Criar projeto Expo com Expo Router e TypeScript e verificar `npx tsc --noEmit`
- [x] 1.2 Inicializar OpenSpec e verificar `openspec validate mvp-fase-1`
- [ ] 1.3 Criar projeto Supabase e configurar `.env` local a partir de `.env.example`; verificar conexão com `npm run db:check`

## 2. Banco de dados

- [x] 2.1 Escrever migration com bairros, relatos, protocolos, localizações e snapshots; verificar com `supabase db reset` local
- [ ] 2.2 Testes SQL (pgTAP) da função `status_bairros()` cobrindo os cenários de `status-bairros`; verificar com `supabase test db`
- [ ] 2.3 Testes de RLS: anônimo não lê localização nem `user_id`; verificar com `supabase test db`

## 3. Bairros

- [ ] 3.1 Levantar lista de bairros e comunidades com coordenadas e validar com o Schulz
- [x] 3.2 Gerar `data/bairros.geojson` (Voronoi recortado pelo município) e verificar visualmente no mapa
- [x] 3.3 Script de seed dos bairros no Supabase; verificar contagem de bairros no banco

## 4. App: mapa e relatos

- [x] 4.1 Mapa web centrado em Paraty com o contorno do município; verificar em `npm run web`
- [x] 4.2 Pintar bairros pela cor de `status_bairros()` com legenda; verificar com dados de teste
- [x] 4.3 Login anônimo automático; verificar que o ID persiste após recarregar
- [x] 4.4 Tela de relato (sugestão por GPS, escolha manual, 2 toques); verificar envio e mensagem de limite
- [x] 4.5 Pergunta "Ainda sem luz?" após 24 h; verificar com relato de teste antigo
- [x] 4.6 Atualização do mapa a cada 20 s; verificar em duas abas

## 5. Protocolos

- [x] 5.1 Cadastro com aviso de duplicado; verificar cenários de `protocolos-enel`
- [x] 5.2 Lista por bairro e botão "resolvido"; verificar saída da lista

## 6. Relatório

- [x] 6.1 Página `/relatorio` com período na URL; verificar link compartilhado
- [x] 6.2 CSS de impressão para PDF; verificar impressão no navegador

## 7. Publicação web

- [x] 7.1 Política de privacidade (LGPD) em `/privacidade`; verificar link no rodapé
- [ ] 7.2 Deploy na Vercel e DNS `paraty.mschulz.dev`; verificar HTTPS no domínio
- [x] 7.3 PWA: instalável e abre sem internet (último status salvo); verificar recarregando offline

## Workflow follow-up

- Arquivar a change após o MVP estar no ar.
