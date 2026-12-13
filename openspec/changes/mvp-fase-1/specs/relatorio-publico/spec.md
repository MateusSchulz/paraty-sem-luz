## Purpose

Gerar um relatório público e compartilhável que mostre o tamanho do problema, para apoiar a cobrança de vereadores e órgãos públicos junto à Enel.

## ADDED Requirements

### Requirement: Relatório por período
O sistema SHALL exibir, para um período escolhido, os bairros afetados, as horas estimadas sem luz por bairro e os protocolos abertos e resolvidos.

#### Scenario: Últimos 7 dias
- **WHEN** alguém abre o relatório com o período "últimos 7 dias"
- **THEN** vê a lista de bairros afetados, ordenada por horas sem luz

### Requirement: Link compartilhável
Cada relatório SHALL ter um link público que reabre o mesmo período.

#### Scenario: Compartilhar
- **WHEN** um morador copia o link do relatório e envia no WhatsApp
- **THEN** quem abre o link vê o mesmo relatório sem precisar de login

### Requirement: Exportar PDF
O relatório SHALL poder ser salvo em PDF pelo navegador com layout próprio para impressão.

#### Scenario: Imprimir
- **WHEN** o usuário escolhe imprimir ou salvar em PDF
- **THEN** o PDF mostra título, período, tabela de bairros e data de geração
