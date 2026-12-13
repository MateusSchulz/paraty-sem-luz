## Score

Para cada relato "sem luz" do usuário, olhamos as 72 h seguintes no mesmo bairro:

| Desfecho | Conta como |
| --- | --- |
| O próprio usuário relatou "voltou" | resolvido (bom) |
| O próprio usuário confirmou "sem luz" de novo após 20 h | confirmado (bom) |
| Um vizinho relatou "voltou" e o usuário não disse nada | abandonado (ruim) |
| Nenhum dos casos acima | neutro (sem informação) |

`score = (bons + 1) / (bons + abandonados + 2)` (suavização de Laplace: usuário novo começa em 0,5 e o score só se afasta com evidência).

Relatos com menos de 72 h ainda não têm desfecho e ficam fora.

## Uso futuro

Quando o score estiver validado, a regra de cor pode ignorar relatos "sem luz" de usuários com score < 0,3 e pelo menos 3 abandonos. Isso será outra change, com aprovação do Schulz.
