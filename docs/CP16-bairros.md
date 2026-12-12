# CP16.2 • Bairros da Rodovia 17

A expansão parte de 8988b73 e mantém a versão de campanha 0.15.0. Em **M**, selecione o estabelecimento para traçar a rota até o pátio. Pare o carro, desça com **F** e entre pela porta com **G**. As ruas ficam a leste da rodovia, à direita de quem sai de Blackwood rumo a Raven Falls. Cada bairro tem dois acessos.

| Cidade | Bairro | Destino do GPS | Serviços |
|---|---|---|---|
| Blackwood | Vila dos Cedros | Mercado dos Cedros | Compra e venda de suprimentos em L |
| Silent Creek | Alameda do Lago | Pousada do Lago | Descanso da equipe presente e espera até o amanhecer ou o entardecer em L |
| Raven Falls | Pátio Ferroviário | Garagem do Trilho | Abastecimento e reparo com carro parado no pátio, comércio no interior em L e bancada em P |

Os preços e o estoque seguem a economia da campanha. A melhoria de aderência continua disponível no Posto Pinheiro. A garagem aproveita o volume de um galpão existente. O acréscimo líquido é de onze prédios, incluindo mercado e pousada. Os nove edifícios de ambientação não têm interiores. A área externa continua dentro dos limites das três cidades. A ampliação não altera o formato do save.

## Construção e desempenho

O GPS recebeu doze segmentos de bairro e três acessos aos pátios. O asfalto da Rua do Centro já existia em Blackwood. As plantas somam 2.825 bytes em JSON e são carregadas ao entrar. Os letreiros compartilham o atlas de placas existente, com as células reajustadas para dezessete textos. Nenhuma imagem ou dependência foi adicionada. Os materiais continuam usando o WebP da etapa anterior.

O carregamento por setor preserva os prédios, as portas e as colisões independentemente da distância visual. Os detalhes curtos de fachada são agrupados em faixas de 32 m. Eles reaparecem ao chegar a 74 m do centro da faixa e saem ao ultrapassar 82 m, dentro do LOD próximo. As faixas longas da via ficam separadas. O asfalto usa planos e a superfície do terreno é desenhada depois das construções opacas e das ruas.

## Verificações

Lint, typecheck, build e 106 testes de lógica e integração passaram. Há testes para os dois acessos por bairro, giro do carro, obstáculos nas vias, circulação até cada porta, posição da equipe nos três interiores e ausência de troncos no asfalto novo. O pacote da cena passou de 209,49 para 211,35 kB gzip. O aviso do Vite para pacotes acima de 500 kB sem compressão permanece.

No Playwright, cinco cenários passaram nos grupos districts e smoke. O GPS mostrou os três destinos. Foi possível abrir o mercado, comprar uma ração, confirmar a carteira em $485 e sair. No teste inicial o motorista tentava atravessar o próprio carro. A rota do teste agora inclui estacionar antes do acesso. O uso dos serviços da pousada e da garagem ainda não foi validado no navegador.

### Travessia regional

Chromium 158 com SwiftShader em máquina virtual, perfil baixo, viewport 1280 × 720 e buffer 676 × 380. Uma execução por revisão, sem validação em GTX 1050. Cenário CP12 de 120 segundos após dois segundos de aquecimento, com tempestade, névoa e chuva. As três execuções chegaram a Raven Falls com o GPS e sem lacunas de setores.

| Medição | CP16.1 | Expansão inicial | Expansão após ajustes |
|---|---:|---:|---:|
| FPS mediano | 59,88 | 59,88 | 59,88 |
| p95 em ms | 16,8 | 33,3 | 16,8 |
| p99 em ms | 33,4 | 49,9 | 33,4 |
| Maior quadro em ms | 116,7 | 216,6 | 133,2 |
| Quadros acima de 100 ms | 1 | 2 | 1 |
| Pico de chamadas | 64 | 63 | 67 |
| Pico de triângulos | 21.964 | 23.430 | 20.792 |
| Heap JS após coleta em MB | 7,75 | 7,92 | 7,99 |

Ainda ocorreu uma pausa acima da meta de 100 ms. Uma execução por versão não basta para atribuir as diferenças a uma causa específica. Sem CI, integração à main ou deploy nesta etapa.

Com Chromium local configurado em CP00_CHROMIUM_PATH, reproduza com `CP00_SAMPLE_MS=120000 CP00_WARMUP_MS=2000 npm run perf:report -- -g CP12 --repeat-each=1`.
