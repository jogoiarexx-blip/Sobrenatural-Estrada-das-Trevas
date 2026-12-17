# Raven Falls · O último apito

## Rota

1. Abra **N → Missões paralelas → O último apito**. Escolha **Seguir o EMF no GPS**. Qualquer formação pode investigar. Depois de recarregar o jogo, o botão retoma a rota a partir da primeira pista pendente.
2. Estacione na Estação da Serra. A pé, selecione **Y → Detector EMF**. O visor indica o ponto cardeal e a distância aproximada. Procure o capacete luminoso junto aos trilhos do lado de fora. Com o sinal em **5/5**, pressione **I** ou toque em **Ler sinal**.
3. Confira o número de apitos e escolha **Registrar sinal**. Repita no pátio do Arquivo da Mina, onde se ouvem batidas. A ordem de coleta é livre. Fechar sem registrar deixa o sinal disponível.
4. Siga para a Galeria do Eco. Do lado de fora, procure a figura de Elias. Compare os dois relatos, reconstrua o caminho pedido e escolha a sequência de pulsos. Uma resposta incorreta dá uma dica. As transcrições permitem jogar sem áudio.
5. Consulte os registros em **N**. A chapa de Elias vale pela folha de ponto no capítulo 5. Ainda é preciso identificar a gravação e resgatar o mineiro. Os casos do trem e da galeria continuam independentes e podem ser concluídos normalmente.

O detector identifica o eco em um raio de 16 m com o caminho livre. O nível máximo começa a 2 m. Para guardar o detector, use **Y → Inspeção**. No Motel Alvorada, a recepção mantém o fluxo original de coleta com **I**.

## Verificação

- `npm run typecheck`, `npm run lint`, `npm test -- --maxWorkers=2`, `npm run pages:prepare`, `npm run build` e `npm run pages:check`.
- Os testes de missão cobrem as duas ordens de coleta, as quatro sequências possíveis, tentativa fora de alcance, repetição, integridade do registro e efeito no capítulo 5.
- `npx playwright test echo.spec.ts` usa posições externas salvas próximas a cada pátio para testar GPS, foco, cancelamento, recarga entre sinais, escolha errada e encerramento. A verificação visual inclui 1280 × 720 e 360 × 740. A captura em tela estreita usa Chromium com viewport reduzido.

## Medição curta com o detector selecionado

Comparação com a base d9e98bb em Chromium 158, SwiftShader, CPU AMD EPYC 9V45, perfil baixo, 1280 × 720, buffer 568 × 319. Jim e Sam na Estação da Serra, semente 1050, posição inicial de Jim x = −18 e z = −1435. Abrir a roda e selecionar EMF, aguardar 2,1 s e amostrar os intervalos de animação e os contadores da cena por 10 s. Mediana de três execuções por versão.

| Métrica | Base | Com o sinal ativo |
|---|---:|---:|
| Quadros em 10 segundos | 479 | 458 |
| Intervalo mediano em ms | 16,7 | 16,7 |
| p95 em ms | 33,4 | 33,4 |
| p99 em ms | 50,0 | 50,1 |
| Pico de chamadas de desenho | 54 | 56 |
| Pico de triângulos | 14.732 | 14.782 |
| Quadros acima de 100 ms | 0 | 0 |

A cena com capacete e halo desenhou cerca de 4,4% menos quadros no período. A resolução se manteve. O p95 ficou 0,1 ms acima da meta de 33,3 ms nas duas versões. Esta medição antecede o ajuste lateral da luz e a revisão do texto do diálogo. Faltam o ensaio prolongado em GTX 1050 e o teste em celular físico.
