# CP17J — Atmosfera e iluminação

- Gradiente de neblina baixa nas superfícies externas, limitado e combinado com a neblina de distância existente. A contribuição cresce depois de 12 m e diminui com a altura. Não é neblina volumétrica real e não altera o alcance lógico das interações.
- Estrelas procedurais na mesma passagem de céu, visíveis quando noite e clima permitem.
- Luz direcional muda suavemente para a direção do pôr do sol e da lua, mantendo elevação suficiente para leitura do cenário. Sombra de contato reaproveita o atlas radial; não são sombras projetadas em tempo real.
- Reflexo analítico da pintura do carro acompanha cor do céu/luz e umidade. Asfalto molhado usa o grão já amostrado e o ângulo da câmera para o brilho difuso. Não há reflexos espelhados de objetos.
- Uniformes são compartilhados e atualizados sem recompilar shaders; fog adicional, umidade e iluminação retornam ao estado interno ao atravessar portas. O menu conserva os valores originais da pintura.
- Sem alteração de colisões, missões, comandos, economia, assets, dependências ou número estrutural de draw calls.

## Validação

CP12 em tempestade, Chromium 158/SwiftShader, viewport 1280×720, perfil baixo, 3 s de aquecimento e 30 s de amostra por revisão.

| Métrica | CP17I | CP17J |
|---|---:|---:|
| Buffer interno adaptativo | 554×312 | 506×284 |
| p95 / p99 (ms) | 50 / 116,6 | 33,4 / 50,1 |
| Quadros acima de 100 ms | 16 | 4 |
| Draw calls máximas | 57 | 57 |
| Triângulos máximos | 32.480 | 32.480 |
| Texturas / geometrias máximas | 11 / 52 | 11 / 52 |
| Programas máximos | 48 | 56 |
| Pré-aquecimento | pronto / 59,5 ms | pronto / 59,9 ms |
| Lacunas e paradas de streaming | 0 / 0 | 0 / 0 |
| Heap após GC (bytes) | 13.386.636 | 13.454.424 |

A resolução interna mudou automaticamente; portanto a diferença de frame time não comprova ganho de desempenho do shader. O custo adicional de variantes de programa é registrado; a rota não chegou a outra cidade nesta janela curta. Hardware físico GTX 1050, revisão visual em monitor e protocolo de três repetições continuam pendentes.

Typecheck/lint e 272 testes unitários/integração (56 arquivos) aprovados. A fixture cobre composição de shader do atlas, instâncias, asfalto, uniformes do carro, atualização de clima e reinicialização na entrada/saída de cômodo.

Cinco E2E Chromium aprovados: cabine, tempestade/motel, combustível/salvamento, dez entradas e saídas do bunker com lanterna e pré-aquecimento de materiais. Nenhum erro de shader nos cenários que monitoram o console. Build e pacote Pages (46 arquivos) verificados.
