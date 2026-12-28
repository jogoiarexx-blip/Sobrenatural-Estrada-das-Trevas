# CP17O — Direção e pré-carregamento em viagem

A direção ganha resposta progressiva. A 30 Hz, partindo do centro, o volante chega ao batente em cerca de três passos parado e seis a 15 m/s. Soltar o comando centraliza em até dois passos. Inverter a direção remove a curva residual antes de aplicar o novo comando. A cabine e as rodas acompanham o mesmo valor da simulação. Permanecem os limites de velocidade, a aderência da pista, a habilidade do motorista e os dois testes de colisão por passo.

Na campanha, o carregamento projeta a velocidade média durante quatro segundos de aceleração constante até o limite do veículo, incluindo ré. Ao frear ou soltar, usa a velocidade atual como margem conservadora. A projeção longitudinal para quando o veículo para. A pé, o cálculo se mantém. Em z = −10 m, acelerando para norte no primeiro passo, a próxima faixa já entra na prioridade crítica. A janela continua em nove setores e o cache em até quatro setores e 16 MiB.

As peças do trânsito e dos moradores usam matrizes de rotação no eixo Z, escala e translação. Só oito elementos podem mudar. A matriz é composta apenas nos índices alterados. Na comparação local de 240 quadros com 12 moradores e quatro carros em circulação, as duas versões produziram as mesmas contagens e cores e diferença absoluta inferior a 0,000001 nos elementos das matrizes. Sem mudanças de recursos gráficos, economia ou formato de campanha.

O relatório de desempenho passou a registrar tarefas longas do navegador e quantos intervalos de animação acima de 100 ms coincidem com elas. O observador existe apenas no teste e o relatório indica ausência de suporte com null. O intervalo de animação inclui a espera do navegador e da GPU. A coincidência de eventos não prova a origem do atraso.

## Verificação local

- npm run lint e npm test aprovados com 284 testes em 59 arquivos. npm run pages:prepare gerou e conferiu 45 arquivos.
- Chromium, sete cenários aprovados de cabine, veículos e região. A travessia passou pelas três cidades com GPS, carregamento de interiores, abastecimento e retomada. Após centralizar o horizonte de previsão na configuração e zerar o esterço sem motorista ativo, os seis testes de cabine e veículo passaram outra vez.
- Rota CP12 em tempestade, Chromium 158 com SwiftShader, perfil baixo, 1280×720, buffer final 506×284, 3 s de aquecimento e 30 s de amostra. Comparação com a CP17N usando o mesmo observador de tarefas longas.

| Medida | CP17N | CP17O intermediária | CP17O isolada |
|---|---:|---:|---:|
| FPS mediano | 59,88 | 59,88 | 59,88 |
| p95 em ms | 50 | 50 | 33,4 |
| p99 em ms | 50,1 | 83,3 | 50 |
| Máximo em ms | 150 | 250 | 116,7 |
| Quadros acima de 100 ms | 2 | 9 | 1 |
| Tarefas longas na página | 1 | 0 | 0 |
| Lacunas e paradas de carregamento | 0 | 0 | 0 |

A amostra intermediária coincidiu parcialmente com outras validações locais. Nenhum pico coincidiu com tarefa longa registrada. A versão final preservou os máximos de 57 chamadas, 32.480 triângulos e 11 texturas da referência. A variação entre execuções não permite afirmar ganho estável ou descartar travamentos. O p95 permanece acima da meta de 33,3 ms. Sem medição em GTX 1050 física.

Na amostra adicional de 120 s com tempestade, neblina e chuva, o GPS confirmou a chegada após Blackwood, Silent Creek e Raven Falls. Foram 6.329 quadros, mediana de 59,88 FPS, p95 de 33,4 ms, p99 de 50 ms e um pico de 150,1 ms, sem coincidência com tarefas longas, montagem ou redimensionamento. Nenhuma lacuna, parada ou cancelamento de setor. Máximos amostrados de nove setores ativos, quatro em cache (2.528.032 bytes estimados), 62 chamadas e 11 texturas. Heap JS via CDP de 17.796.660 bytes antes e 14.393.748 após coleta. Dois minutos não comprovam estabilidade por horas.
