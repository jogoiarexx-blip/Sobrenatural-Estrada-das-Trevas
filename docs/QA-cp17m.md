# CP17M — Redimensionamento e diagnóstico de quadros lentos

O renderer recebe largura, altura e escala em uma única chamada. A entrada ou saída do carro e um ajuste de escala no mesmo quadro passam por um único redimensionamento. As notificações repetidas preservam o buffer existente. A restauração do contexto invalida a escala em cache para recompor o viewport. Os limites, perfis de qualidade, anisotropia e simulação foram mantidos.

O teste em Chromium 158 alternou médio, alto, ultra e baixo, com três eventos por perfil. Antes, a reprodução registrou 24 escritas por dimensão. Depois, quatro. As dimensões foram iguais nas duas execuções, respectivamente 760×427, 845×475, 971×546 e 676×380. A redução de escritas refere-se ao teste de eventos duplicados.

O relatório de desempenho inclui frameEvents com variações dos contadores de redimensionamentos, quadros acima de 100 ms e coincidências com redimensionamento ou montagem de setores. Um mesmo quadro pode pertencer a ambas as categorias. A amostragem do painel é periódica. Esses sinais não determinam causalidade e uma fila parada no interior não conta como montagem.

Typecheck, lint, 277 testes em 58 arquivos, seis cenários Chromium (incluindo cabine, mudança de perfil, pausa e restauração de contexto), build e pacote Pages de 46 arquivos passaram.

Na viagem CP12 em tempestade, Chromium 158/SwiftShader, perfil baixo, janela 1280×720, buffer final 506×284, 3 s de aquecimento e uma amostra de 30 s por versão, a mediana ficou em 59,88 FPS. P95/p99 de 50,1/116,7 ms antes e 33,4/50,1 ms depois. Os picos passaram de 183,3 para 116,6 ms. Ambas tiveram zero lacunas e paradas de streaming, 57 chamadas e 11 texturas máximas. A amostra anterior coincidiu parcialmente com validações locais, portanto a diferença não comprova ganho de FPS. Na CP17M foram registrados dois ajustes do buffer e um quadro acima de 100 ms, sem coincidência com ajuste de buffer ou montagem. GTX 1050 física pendente.
