# Raven Falls · Abaixo da linha

## Como jogar

1. Use **N → Missões paralelas → Abaixo da linha → Seguir os túneis no GPS**. Entre na Galeria do Eco com **G**. Pode começar antes de investigar as fitas. A mesa de escuta continua utilizável.
2. Passe à esquerda ou à direita da grade. As trilhas de luz e os textos identificam cada ramal. As passagens junto à grade e no fundo ligam os dois lados.
3. No âmbar, acenda a lanterna com **F** ou pelo botão no painel. Mantenha a Sombra no feixe a até 12 m por 0,85 s. Ela desaparece por sete segundos. Mire com o mouse ou ajuste o ângulo com vírgula, ponto e Page Up/Down. Home volta ao horizonte.
4. No azul, segure **K** para avançar agachado. O Cego ignora a luz, ouve caminhada a até 6 m e corrida a até 16 m. Ao parar de fazer barulho, mude de posição. Ele segue a última pista por até dois segundos.
5. Em cada painel na lateral dos trilhos, use **E**, **X** ou o botão destacado. Cada acionamento fica salvo. Volte pelo lado interno da grade e use a chave geral. As luzes voltam, os ataques cessam e o registro em **N** mostra a conclusão.

Ao receber o aviso de ataque, saia do alcance de 1,2 m em até 0,63 s. A Sombra tira até 10 PV e o Cego até 14 PV. O dano para em 1 PV. Depois de acertar, a criatura desaparece por quatro segundos. Ela não atravessa a rocha para perseguir o outro ramal.

## Verificação

- Rode `npm run typecheck`, `npm run lint`, `npm test -- --maxWorkers=2`, `npm run pages:prepare`, `npm run build` e `npm run pages:check`.
- `tests/integration/depths.test.ts` cobre caminhos e barreiras, sequência livre dos dois painéis, chave geral, integridade da campanha, inclinação e obstrução do feixe, memória do som, aviso e dano.
- `npx playwright test depths.spec.ts echo.spec.ts visual-shell.spec.ts` exercita os dois sentidos, o caso EMF, os menus e os equipamentos. Os dois percursos dos túneis começam com Jim e Sam próximos à porta em uma posição salva. Um usa o teclado e recarrega o perfil depois de sair. O outro começa pelo Cego e aciona os painéis por clique em 800 × 450.

## Comparação curta no salão da galeria

Base 921855e e versão de desenvolvimento em Chromium 158, SwiftShader, CPU AMD EPYC 9V45, perfil baixo, janela 1280 × 720 e buffer 676 × 380. Semente 1050, Jim e Sam, posição externa de Jim em x = −20 e z = −1514,7. Entrar com G, caminhar até x ≈ 0 e z ≈ −4, esperar 2,1 s e coletar intervalos de animação por 10 s. Mediana de três execuções por versão.

| Indicador | Antes | Com túneis |
|---|---:|---:|
| Quadros em 10 s | 601 | 601 |
| Intervalo mediano em ms | 16,7 | 16,7 |
| p95 em ms | 16,7 | 16,8 |
| p99 em ms | 16,8 | 16,8 |
| Pico de chamadas de desenho | 16 | 17 |
| Pico de triângulos | 6.660 | 10.548 |
| Quadros acima de 100 ms | 0 | 0 |

O cenário e as criaturas acrescentaram 3.888 triângulos e uma chamada de desenho no salão. Esta leitura antecede o reaproveitamento das poses estáticas, o ajuste de colisão dos painéis e a revisão da interface compacta. A medição cobre o salão em repouso. Não mede o custo da perseguição nem o desempenho em GTX 1050 ou em celular físico.

## Custo da geometria

O primeiro empacotamento da sala ampliada ocupou 406.180 bytes nos dois lotes estáticos, acima do teto de 256 KiB. Uma alternativa com 490 instâncias ocupou só 37.240 bytes. Em duas medições prolongadas no SwiftShader, porém, essa alternativa levou o p95 de 16,7–16,8 ms para 33,4 ms e a resolução dinâmica caiu de 676 × 380 para 568 × 319.

A malha compacta preserva as 429 peças opacas em um lote com 236.808 bytes de vértices e índices. As 61 luzes consomem 4.636 bytes e o lote das criaturas e indicadores reserva 6.688 bytes. O total fica em 248.132 bytes. Essa conta exclui a caixa compartilhada, texturas e o restante da cena. A suíte mantém o limite original de 256 KiB por sala, exige menos de 12 KiB de instâncias e menos de 244 KiB no conjunto da galeria com criaturas. Outro teste compara coordenadas, cores e escalas de textura com a malha de referência.
