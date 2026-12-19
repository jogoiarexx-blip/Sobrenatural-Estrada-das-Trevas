# Jim · modelo articulado

## Como experimentar

Abra uma campanha existente ou inicie outra. Selecione Jim com **1**. Caminhe com **WASD**, alterne entre caminhada e corrida com **Shift** e agache com **K**. No treino de combate, segure o botão direito, mire para cima e para baixo, dispare, recarregue e teste a esquiva. Entre no carro com **F** e alterne a câmera com **Y**. Confira os braços em curvas, o passageiro e a volta a pé.

O modelo é carregado em segundo plano. O visual anterior mantém o personagem jogável durante a carga ou na falta de um recurso essencial. Sam e Bob mantêm os modelos próprios. Não há mudança no formato de salvamento, dano, velocidade ou colisão.

## Origem e conversão

O responsável pelo projeto forneceu o pacote `Meshy_AI_Rigged_Man_in_T_Pose_20261218_animated_mixamo_Running.zip` para uso no jogo. A fonte permanece fora do pacote público. SHA-256 do ZIP `e9a18a1a86ca53e194e3c30587f8ea6bc4861ace7612b71c83b63f87c2c5983c`.

1. No Blender 4.3.2, importe o FBX em uma cena vazia com a orientação original dos ossos. Preserve a pose de referência, a escala e o intervalo de 1 a 20 a 30 fps. Exporte a ação como `run` em GLB, Y para cima, com amostragem por quadro e sem duplicar os materiais embutidos no FBX.
2. Grave os mapas de cor e normal em WebP sem perdas. Para o terceiro mapa, use 255 no vermelho, rugosidade no verde e metalicidade no azul. Confira a igualdade dos canais decodificados com os PNGs originais. Todos mantêm 2048 × 2048. Só a cor usa sRGB.
3. Execute `node scripts/jim-order.mjs original.glb public/assets/jim/jim.glb` sobre a exportação original. O script organiza os triângulos para reutilizar vértices no cache e confere a orientação de todas as faces e os bytes dos atributos. Em seguida, gere o índice distante com `node scripts/jim-lod.mjs`. O índice alternativo tem 3.996 triângulos. A troca ocorre acima de 25 m e a malha de 10.000 triângulos retorna abaixo de 21 m. Os dois níveis compartilham 7.521 vértices, esqueleto de 24 ossos, pesos, UV e material.
4. Atualize os tamanhos e SHA-256 no catálogo. Gere o pacote com `npm run pages:prepare`. As pastas de origem e de publicação apontam para o mesmo conteúdo no Git.

| Arquivo | Bytes |
|---|---:|
| jim.glb | 485.272 |
| far.bin | 23.976 |
| color.webp | 3.673.504 |
| normal.webp | 3.803.202 |
| orm.webp | 861.248 |
| Total | 8.847.202 |

O ZIP fornecido ocupa 26.553.157 bytes. A redução de 66,7% compara esse ZIP com os cinco arquivos do personagem. A estimativa de memória das três texturas em RGBA8 com mipmaps é 64 MiB, além de buffers de geometria, imagens decodificadas e estruturas do navegador.

## Animação e verificação

O arquivo contém uma corrida e a pose de referência. As demais ações aproveitam as animações do jogo. Uma correção da malha curva os dedos em conjunto porque o arquivo termina nos pulsos. O teste dos bancos considera cada vértice após aplicar os pesos dos ossos, nos quatro assentos e em três posições do volante. A câmera de Jim reduz a cabeça localmente para liberar a visão.

- Execute `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` e `npm run pages:check`.
- `npx playwright test jim.spec.ts cabin.spec.ts camera-axes.spec.ts` testa corrida, troca, embarque, direção, perspectiva, mira e falha de carregamento. Os atributos `data-jim-model` e `data-jim-motion` de `#metrics` permitem conferir a versão ativa.
- Para reproduzir a medição, use a [rota da praça](QA-praca-do-turno.md) na base e4f5e26 e com Jim carregado. A medição em SwiftShader não valida o desempenho em GTX 1050 nem em celular físico.

## Medição na praça

Chromium 158 com SwiftShader em CPU AMD EPYC 9V45, perfil baixo, janela de 1280 × 720 e cena de 568 × 319, semente 1050. Foram três sessões por versão, com um contexto de navegador novo em cada uma, 30 s de aquecimento e 120 s de coleta após a carga. Os tempos vêm dos intervalos entre quadros do navegador. Os números da tabela são as medianas das sessões.

| Versão | Quadros por sessão | FPS médio | p95 | p99 | Chamadas | Triângulos | Heap JS após coleta |
|---|---|---:|---:|---:|---:|---:|---:|
| Base e4f5e26 | 5038, 5131, 4906 | 42,0 | 33,4 ms | 50,0 ms | 59 | 14.432 | 9,97 MB |
| Jim antes da reordenação | 4779, 4626, 4107 | 38,6 | 50,0 ms | 66,7 ms | 51 | 22.276 | 10,86 MB |
| Jim com índices e vértices reordenados | 4296, 4739, 4888 | 39,5 | 33,4 ms | 50,1 ms | 51 | 22.276 | 10,85 MB |

O 1% low aproximado, calculado como 1000 dividido pelo p99 em ms, foi de 20 FPS na base e na versão final. O heap cresceu 8,8%. A primeira sessão final teve 12 intervalos acima de 100 ms e p95 de 50 ms. As duas seguintes ficaram sem intervalos acima de 100 ms. A carga da máquina variou entre as sessões. A comparação é de uma cena parada com os recursos carregados, sem medir o tempo da primeira carga ou a viagem de carro.
