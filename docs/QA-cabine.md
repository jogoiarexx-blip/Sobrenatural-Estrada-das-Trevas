# V2 · Cabine do sedã

## Como conferir no jogo

1. Entre com **F**. Pressione **Y** ou clique em **Ver cabine**. A câmera começa no banco do caçador selecionado. A pé, **Y** continua abrindo os equipamentos.
2. Arraste o mouse ou use o analógico direito. Pelo teclado, use **vírgula** e **ponto** para olhar para os lados, **Page Up** e **Page Down** para inclinar e **Home** para recentralizar.
3. Ao dirigir, faça uma curva, observe o movimento das mãos no volante e confira a velocidade. **C** muda a estação. O painel físico indica velocidade, combustível e sintonia. O GPS e a leitura numérica continuam disponíveis.
4. Com o carro parado e a equipe embarcada, alterne entre Jim, Sam e Bob com **1**, **2** e **3** quando disponíveis. A câmera muda de assento. Confira o banco traseiro durante a missão de Lídia.
5. Volte à vista externa com **Y** ou saia com **F**. A exploração a pé restaura a projeção original.

## Geometria e compatibilidade

A carroceria anterior mantinha uma superfície contínua sob os vidros, na altura do peito. O modelo de caminhada perdia a parte visível das pernas e usava as coordenadas de embarque. Agora o capô e o porta-malas terminam junto aos vidros e o espaço entre ambos recebe piso rebaixado, forro, portas, bancos e painel. Os pontos de acesso, as colisões externas, a economia e os dados salvos permanecem iguais.

A posição de cada assento é local ao carro. Os caçadores sentados reutilizam rostos, cabelos e cores dos personagens a pé, com pernas dobradas e poses distintas para dirigir e viajar. A câmera interna oculta apenas a cabeça de quem observa. O modelo de Lídia mantém a aparência de uma aparição e prioriza um lugar livre na fileira de trás.

A cabine usa o nível de detalhe próximo do sedã. Os revestimentos formam uma malha estática, os braços do motorista usam instâncias e o mostrador é gerado na primeira visita. Só os ponteiros se movem sobre a escala. Os retrovisores são decorativos. Não há uma segunda renderização da estrada. A mudança de pose ao entrar e sair é imediata.

## Verificação local

- `npm run typecheck`, `npm run lint` e `npm test -- --maxWorkers=2` passaram com 187 testes em 39 arquivos. A verificação geométrica cobre os três caçadores em cada um dos quatro bancos, a inclinação do vidro traseiro, os braços durante curvas e a câmera presa ao veículo.
- `npm run pages:prepare`, `npm run build` e `npm run pages:check` validaram os 33 arquivos do pacote. A cena passou de 961,67 para 971,64 kB, de 291,97 para 296,02 kB com gzip. Permanece o aviso do Vite sobre o tamanho do arquivo.
- `npx playwright test cabin.spec.ts smoke.spec.ts` passou nos cinco cenários. A campanha 1050 com Lídia a bordo cobre os quatro lugares, a alternância de perspectiva por botão e teclado, a troca de caçador, a sintonia, a curva e a saída. A inspeção visual incluiu vistas internas, laterais, dianteira e traseira.

## Desempenho na estrada

Medição com `npm run perf:report -- --grep CP03`, Chromium 158, SwiftShader, perfil baixo, janela de 1280 × 720 e buffer de 506 × 284. Mesma campanha 1050, trio embarcado e câmera externa. Três percursos por versão, 2 s de aquecimento e 38 s de amostra por percurso. A tabela apresenta a mediana de cada indicador.

| Indicador | Base 809efdf | Cabine |
|---|---:|---:|
| FPS mediano por intervalo | 59,88 | 30,03 |
| Tempo p95 (ms) | 50,1 | 50,1 |
| Tempo p99 (ms) | 100,1 | 83,3 |
| FPS do 1% mais lento | 7,24 | 7,72 |
| Pico de chamadas de desenho | 79 | 73 |
| Pico de triângulos | 29.782 | 34.526 |
| Memória após coleta (bytes) | 9.754.484 | 9.978.124 |
| Quadros acima de 100 ms | 13 | 7 |
| Maior intervalo (ms) | 216,6 | 233,3 |

A taxa calculada pelo intervalo mediano variou entre 30 e 60 FPS nas duas versões. Os intervalos centrais se alternaram entre cerca de 16,7 e 33,3 ms. Pelas contagens de quadros nos 114 s amostrados de cada versão, a média aproximada passou de 35,42 (4.038 quadros) para 34,56 FPS (3.940 quadros), queda de 2,4%. O pico aumentou em 4.744 triângulos e caiu em seis chamadas de desenho. O maior intervalo individual nas duas séries foi 366,6 ms.

As metas de 33,3 ms no p95 e 50 ms no p99 seguem pendentes no renderizador por software. Esse ensaio não cobre uma GTX 1050 física, a taxa de quadros da vista interna ou o protocolo longo de viagem.
