## ADDED Requirements

### Requirement: Score de confiabilidade
O sistema SHALL calcular, para cada usuário, um score de 0 a 1 a partir dos desfechos dos seus relatos "sem luz" com mais de 72 horas: resolvido pelo próprio usuário, confirmado por ele, ou abandonado (um vizinho relatou "voltou" e ele não). O score MUST ser `(bons + 1) / (bons + abandonados + 2)`.

#### Scenario: Usuário que avisa que voltou
- **WHEN** o usuário relatou "sem luz" e 5 horas depois relatou "voltou" no mesmo bairro
- **THEN** esse relato conta como resolvido e o score sobe acima de 0,5

#### Scenario: Usuário que some
- **WHEN** o usuário relatou "sem luz", um vizinho relatou "voltou" 10 horas depois e o usuário não relatou mais nada em 72 horas
- **THEN** esse relato conta como abandonado e o score cai abaixo de 0,5

### Requirement: Score privado
O score MUST ficar acessível só para a administração do projeto. Usuários anônimos e autenticados não podem consultá-lo.

#### Scenario: Consulta pelo app
- **WHEN** o app (anon ou authenticated) chama `confiabilidade_usuarios`
- **THEN** recebe erro de permissão

### Requirement: Cor inalterada
O score SHALL ser usado só para análise nesta fase. A regra de cor dos bairros não muda.

#### Scenario: Usuário com score baixo
- **WHEN** um usuário com score 0,1 relata "sem luz"
- **THEN** o relato conta na cor do bairro como qualquer outro
