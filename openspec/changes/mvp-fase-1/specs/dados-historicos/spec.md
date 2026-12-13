## Purpose

Guardar todos os dados desde o primeiro dia de forma imutável, para permitir análises históricas, ranking de bairros e medição de confiabilidade no futuro.

## ADDED Requirements

### Requirement: Eventos imutáveis
Todo relato, confirmação e mudança de protocolo SHALL ser guardado como um evento com data e hora. Eventos MUST NOT ser editados nem apagados pelo app.

#### Scenario: Luz voltou
- **WHEN** um usuário relata "voltou" depois de um "sem luz"
- **THEN** os dois eventos continuam guardados

### Requirement: Snapshots de status
O sistema SHALL salvar a cor e as contagens de cada bairro a cada 15 minutos.

#### Scenario: Reconstrução do passado
- **WHEN** um analista consulta um bairro num horário passado
- **THEN** encontra o snapshot mais próximo com a cor e as contagens daquele momento

### Requirement: Localização com consentimento
Quando o usuário permitir, o sistema SHALL guardar a localização do relato com precisão reduzida a cerca de 100 metros, a precisão informada pelo GPS e se o ponto está dentro do bairro relatado. A localização MUST NOT ser exposta publicamente.

#### Scenario: Localização salva
- **WHEN** um usuário com localização permitida envia um relato
- **THEN** a coordenada arredondada fica guardada em área privada

#### Scenario: Sem permissão
- **WHEN** o usuário não permite a localização
- **THEN** o relato é salvo marcado como "sem localização"

### Requirement: Retenção de localização
O sistema MUST apagar coordenadas com mais de 12 meses, mantendo os demais dados do evento.

#### Scenario: Dado antigo
- **WHEN** uma coordenada completa 12 meses
- **THEN** ela é removida e o evento continua no histórico
