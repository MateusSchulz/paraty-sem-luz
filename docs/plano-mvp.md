# Paraty Sem Luz — Plano do MVP

> Nome provisório. Status: proposta para aprovação (13/12/2026).

## 1. Objetivo
Dar visibilidade pública às faltas de luz em Paraty (RJ), principalmente na zona rural, usando relatos dos moradores e os protocolos abertos na Enel. Gerar relatórios para pressionar vereadores e órgãos públicos.

## 2. Funcionalidades do MVP
1. **Mapa de bairros** de Paraty com cor por status (verde, amarelo, vermelho).
2. **Relato rápido**: "Estou sem luz" ou "A luz voltou", em 2 toques, escolhendo o bairro (GPS sugere o bairro).
3. **Protocolos Enel**: o morador cadastra o número do protocolo; a lista mostra os abertos por bairro e há quanto tempo.
4. **Relatório público**: página com bairros afetados, horas sem luz estimadas e protocolos abertos por período. Link para compartilhar e exportar em PDF.

Fora do MVP (fase 2): notificações push, telas de histórico e ranking por bairro, dados oficiais da ANEEL. Os dados para essas telas são coletados desde o primeiro dia.

## 3. Regra das cores (decidida)
- Conta só o **último relato de cada pessoa** por bairro.
- **"Sem luz" não expira por tempo** (há faltas que duram dias). Vale até a pessoa dizer que a luz voltou.
- A cada 24h o app pergunta "Ainda sem luz?" para quem relatou. Se a pessoa não confirmar por 72h **e** vizinhos do bairro já disseram que voltou, o relato deixa de contar.
- **"Voltou" vale por 24h**, para não diluir uma nova falta com respostas antigas.
- Um protocolo aberto conta como relato "sem luz" até ser marcado como resolvido.
- `% sem luz = sem luz / (sem luz + voltou)`
- **Vermelho**: > 80% sem luz **e** pelo menos 3 pessoas diferentes.
- **Amarelo**: existe algum relato "sem luz" que não chega ao vermelho.
- **Verde**: nenhum relato "sem luz" ativo, ou todos disseram que voltou.
- Cinza: sem dados (opcional, para diferenciar de verde).

O mínimo de 3 pessoas evita que um único relato pinte o bairro de vermelho.

## 4. Dados e privacidade (LGPD)
- **Identificação desde o 1º dia:** login anônimo que gera um ID fixo por aparelho (Supabase Anonymous Auth). Sem nome, CPF ou endereço.
- **Depois (fase 2):** login opcional com Google e Apple. A conta anônima é vinculada à conta Google/Apple e mantém o mesmo ID e todo o histórico. A Apple exige "Entrar com Apple" se o app oferecer login com Google.
- Login por SMS fica descartado por enquanto (custa por mensagem).
- Guardamos só: bairro, status, horário e número de protocolo.
- **Tudo é guardado para análise histórica.** Cada relato e cada mudança de protocolo vira um evento imutável (nada é apagado nem sobrescrito). O status atual é calculado a partir desses eventos.
- Também salvamos a cor de cada bairro a cada 15 minutos (snapshot), o que permite reconstruir qualquer momento e calcular horas sem luz por bairro.
- **Localização é salva** (decisão do Schulz), só para análise posterior e antifraude. Na fase 1 não afeta a cor.
  - Pedimos permissão explicando o motivo. Se a pessoa negar, o relato vale do mesmo jeito, marcado "sem localização".
  - Precisão reduzida a ~100 m (3 casas decimais), suficiente para saber se está no bairro sem apontar a casa.
  - Fica em tabela separada, nunca exposta publicamente (RLS), com a precisão do GPS e se o ponto cai dentro do bairro informado.
  - Retenção de 12 meses; política de privacidade publicada (exigida também pelas lojas).
- Antiabuso: 1 relato ativo por pessoa por bairro, limite de frequência e captcha na web.
- Repositório público; banco e segredos ficam fora (variáveis de ambiente).

## 5. Bairros (fonte do mapa)
- Base: IBGE (Malha de Bairros / setores censitários 2022) + OpenStreetMap.
- Comunidades rurais que faltarem serão desenhadas à mão e revisadas com moradores.

## 6. Stack técnica
| Camada | Escolha | Por quê |
|---|---|---|
| App | **Expo (React Native + TypeScript, Expo Router)** | Um código para iOS, Android e web |
| Mapa | **MapLibre** + tiles OpenStreetMap | Gratuito, sem chave do Google |
| Backend | **Supabase** (Postgres + PostGIS, Auth anônima, Realtime) | Mapa atualiza ao vivo, geodados nativos |
| Web | **Vercel** | Link para circular no WhatsApp |
| Lojas | **EAS Build/Submit** | Publicação na App Store e Google Play |
| Spec | **OpenSpec** | Mais leve que o Spec Kit, bom para quem tem pouco tempo |

Estratégia: **web primeiro**. Um link no WhatsApp alcança mais gente sem instalar nada. As lojas vêm depois, com o mesmo código.

## 7. Custos previstos
- Supabase Free (pausa após 7 dias sem uso; Pro US$ 25/mês se crescer).
- Vercel Hobby: grátis.
- Domínio: **paraty.mschulz.dev** (subdomínio do domínio que o Schulz já tem; custo zero). Um domínio próprio do app pode vir depois, junto com o nome.
- Google Play: US$ 25 uma vez. Apple: conta já existe.

## 8. Fases
1. **Setup**: repositório, OpenSpec, projeto Expo, Supabase.
2. **MVP web**: mapa, relatos, protocolos. Teste com vizinhos.
3. **Relatórios**: página pública e PDF.
4. **Apps**: iOS e Android + push.
5. **Publicação**.

## 9. Decisões que ficam com o Schulz
- Nome do app e domínio.
- Aprovar custos quando sair do plano grátis.
- Publicação nas lojas.

## 10. Backlog (anotado para depois)
- **Confiabilidade do usuário:** penalizar quem relata "sem luz" e nunca confirma nem informa que voltou. Dados já coletados desde o MVP: relatos por usuário, respostas ao "Ainda sem luz?", perguntas ignoradas, relatos que contrariam a maioria do bairro. O score passa a pesar no cálculo da cor.
- Login com Google e Apple (vincula a conta anônima).
- Antifraude por localização: usar a distância do relato ao bairro no score de confiabilidade.
- Telas de histórico e ranking por bairro.
- Dados oficiais da ANEEL nos relatórios.
