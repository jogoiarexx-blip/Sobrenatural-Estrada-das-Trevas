# CP17P — A última carta

A investigação fica disponível depois de ler a lápide junto à entrada do Cemitério da Colina. Também funciona em campanhas que já devolveram a placa. O GPS regional mostra o próximo passo sem trocar a rota do jogador.

1. Entre na Prisão do Desfiladeiro e procure a primeira cela à direita. Aproxime-se da cama para copiar o recado.
2. Vá ao arquivo no fim do corredor central. Fotografe a carta na primeira mesa à direita, marcada por uma faixa azul. A ação registra a foto como prova na campanha.
3. Converse com Inês Vale perto do bar de Silent Creek e mostre a carta. Mara Voss indica onde procurar Inês. Se Inês estiver em missão, aguarde o retorno.

As marcas na parede, a gaveta e os papéis usam os lotes existentes do interior. A interação contextual por E e pelo controle agora inclui as lápides e o livro de detentos. O botão de tela permanece disponível. A conclusão muda o diálogo de Inês e não altera saldo, confiança, inventário ou o kit médico do caso original.

## Persistência e verificações

O campo opcional valeLetter armazena as etapas 1 a 3 da campanha. O envelope continua na versão 3. Campanhas sem o campo iniciam sem a inscrição. A entrega exige a conversa presencial e a posição junto a Inês. O teste de integração salva e recarrega cada etapa, verifica a ordem das pistas, rejeita a cela vizinha, a entrega à distância, a repetição e um estado inconsistente.

Passaram npm run lint, npm test (285 testes em 59 arquivos), npm run pages:prepare (45 arquivos) e sete cenários Chromium de roadside e network. O teste do GPS revelou perda do foco após clicar na lápide. A ação devolve o foco ao jogo e os testes verificam a abertura do GPS pela tecla M após usar o mouse e a tecla E. A prisão e a entrega a Inês usam saves separados no navegador. O teste de integração cobre o ciclo completo com reabertura entre etapas.

## Desempenho

CP14 em Blackwood perto de Mara, seed 1050, Chromium 158 com SwiftShader, perfil baixo, janela 1280×720, buffer final 568×319, 3 s de aquecimento e 15 s de amostra.

| Medida | CP17O | CP17P | CP17P repetição |
|---|---:|---:|---:|
| FPS mediano | 59,88 | 59,88 | 59,88 |
| p95 em ms | 50 | 50 | 50 |
| p99 em ms | 50,1 | 66,6 | 66,7 |
| Máximo em ms | 66,7 | 166,6 | 100 |
| Quadros acima de 100 ms | 0 | 1 | 0 |
| Chamadas máximas | 71 | 71 | 71 |

O p99 piorou nas duas amostras. O pico de 166,6 ms não coincidiu com tarefa longa registrada na página, redimensionamento ou montagem de setor. A causa permanece em investigação. Esta rota mede a interação exterior, sem medir o custo do interior da prisão. A GTX 1050 física continua sem validação.
