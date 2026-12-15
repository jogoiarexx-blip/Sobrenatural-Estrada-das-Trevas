# Blackwood · Missões, equipe e viagem

Versão em desenvolvimento no [PR #5](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/5), com base em 81ec215.

![Menu inicial, formação, história principal e casos paralelos](visual/v2-missoes.webp)

Capturas da build local no Chromium em 1280 × 720, com movimento reduzido. As quatro telas mostram o menu inicial, o painel da equipe e as duas abas de missões.

## Como jogar

Abra **N**. A primeira aba mostra a temporada e os sete capítulos. A segunda apresenta missões paralelas, as pistas lidas, a frequência de rádio e o contrato atual. Escolha **Acompanhar no GPS** para colocar o caso paralelo no painel de objetivos. Ao pegar a próxima pista, o GPS acompanha o novo destino. Marcar outro destino encerra esse acompanhamento.

| Missão | Onde investigar | Resultado |
|---|---|---|
| História · Ruído na Estrada | Use N na entrada do Motel Alvorada ou E na cópia à esquerda do balcão | Avança para Vozes de Blackwood |
| Paralela · O hóspede sem nome | Ficha à direita do balcão do motel, segunda via no fundo da loja do posto, pacote no móvel à direita da cabana | 1 kit médico |
| Paralela · A rota das lanternas | Caixa à direita da entrada do Mercado dos Cedros e mesa perto da saída do motel | 1 conjunto de peças de manutenção |

Os documentos só podem ser lidos na sala correta e a até 1,62 m. Use **E**, **X** ou o botão na tela. Se a mochila estiver cheia, a pista final fica disponível até haver espaço. As duas tramas podem avançar em qualquer ordem entre si. Dentro de cada caso, as pistas seguem a sequência da tabela.

### Formação

- **Partir solo**, **Partir em dupla** e **Partir em trio** aplicam a sugestão do capítulo e marcam a rota. **Marcar no GPS** conserva a equipe atual. Sem nova ordem, o jogo começa com os três.
- Com o carro parado, todos fora dos interiores e sem confronto ou caçador caído, abra **Equipe**. Para escolher um parceiro específico, selecione o nome antes de clicar em **Dupla**. Quem estiver na reserva espera no lugar ou fica no carro. O resgate e a troca automática ficam a cargo dos integrantes em missão.
- **Trio** chama os dois companheiros. A mais de 44 m, o retorno da reserva a pé procura terreno livre e carregado atrás do jogador. Se faltar espaço, tente novamente em local aberto. A formação e a rota são da sessão. A campanha salva capítulos, pistas e recompensas.
- O HUD mostra retrato, nome, PV e atividade. A barra fica âmbar a partir de 60 PV e vermelha a partir de 30 PV, com indicação numérica e estado de incapacitação.

### Estrada

O mapa regional e o minimapa usam norte para cima, no sentido de Z negativo. A seta do jogador acompanha a câmera a pé e a frente do veículo ao dirigir. O ponto fora do círculo mantém o ângulo até o próximo trecho. Dentro de imóveis, a origem do trajeto usa a porta de acesso.

Em **M**, selecione **Posto Pinheiro**. Com o carro parado no pátio, use **E** ou **Abastecer e reparar**. **L** continua disponível e **F** permite sair. Um tanque cheio percorre 2.250 m no mapa. O serviço completo custa $45. A opção fracionada mostra o valor cobrado antes de confirmar, até $11,25 por 562,5 m. Abaixo de 20% aparece o aviso de reserva. O socorro gratuito continua disponível para tanque vazio.

No interior do Motel Alvorada ou da Pousada do Lago, abra **Hospedagem**. Pagar $45 avança o relógio até 06h30 e restaura 100 PV para quem estiver hospedado. É possível dormir com a vida cheia. O botão fica indisponível até fechar o painel para evitar compra repetida. Aguardar é gratuito e só altera o relógio. Descansar imediatamente continua disponível para feridos.

## Implementação e compatibilidade

- Os documentos usam uma única InstancedMesh com a caixa e o material compartilhado das faixas da estrada. Os dados mudam apenas na troca de interior ou de etapa. O descarte libera o lote próprio. O posto reutiliza o lote de detalhes próximos. Cabelo, gola, roupa e acessórios dos caçadores são agrupados nas articulações existentes. Os retratos usam SVG local.
- A campanha continua no schema 3. O bloco opcional cases usa um checksum ligado ao conteúdo principal. Saves anteriores começam com os dois casos opcionais por fazer. Cada transação valida etapa e alcance. Registrar a última pista e entregar o item são uma operação única. O pagamento da diária e o avanço do relógio são gravados juntos. A vida dos presentes é restaurada na sessão depois da confirmação.
- A bússola usa o mesmo sentido de movimento da câmera e do carro. O GPS guarda os pontos restantes até o próximo avanço ou recálculo. A seleção de destino aceita o posto e o estacionamento do motel.

## Validação local

TypeScript, lint, build e 123 testes de lógica e integração em 25 arquivos passaram. A cobertura nova verifica o acesso físico a cada documento pelas plantas das salas, o encadeamento das missões, o bloqueio de repetição, os saves, os limites do tanque e a transação da diária. O JavaScript principal da cena passou de 227,26 para 232,81 kB com gzip. O Vite ainda sinaliza o tamanho do módulo de cena. As verificações completas do navegador ficam no [histórico do PR](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/5/checks).

### Percurso curto CP04

Base 81ec215 e candidata com o mesmo arquivo de benchmark. A fixture CP04 agora fixa a seed 1050. Três passagens em série por versão no Chromium 158 com SwiftShader, perfil baixo, movimento reduzido, janela de 1280 × 720 e resolução dinâmica final de 568 × 319. O teste anda para a frente durante oito segundos após dois de aquecimento. A tabela mostra medianas, exceto os quadros acima de 100 ms, que foram somados.

| Métrica | Base | Candidata |
|---|---:|---:|
| FPS mediano | 30,03 | 30,03 |
| p95 em ms | 66,6 | 66,7 |
| p99 em ms | 83,4 | 83,4 |
| Quadros acima de 100 ms | 3 | 1 |
| Pico de chamadas | 80 | 80 |
| Pico de triângulos | 19.164 | 19.788 |
| Heap JS após coleta em bytes | 7.722.808 | 7.747.988 |

Os detalhes dos caçadores aumentaram o pico em 624 triângulos. O p95 e o p99 ultrapassam os orçamentos de 33,3 e 50 ms. As amostras curtas não demonstram estabilidade em viagens longas. Faltam medição em GTX 1050 física e homologação de desempenho. O PR permanece em desenvolvimento.

Comandos usados com as dependências do projeto e Chromium disponível no ambiente de execução.

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright test --config playwright.perf.config.ts --grep 'CP04 ' --reporter=line
```

O comando `npx playwright test field-cases.spec --reporter=line` passou nos dois cenários em Chromium. O primeiro verifica a orientação do GPS e as ordens de formação. O segundo parte de uma campanha com a lista do mercado já recolhida. Confere o embarque solo, o amanhecer após pagamento, a entrega da lista no motel, a recompensa, a ficha do hóspede, o redirecionamento para o posto, a leitura do boletim principal e a retomada no capítulo 2. O teste agora aguarda o título da história na aba correta. Fechar uma missão devolve o foco à cena de imediato. O ajuste de foco foi posterior ao benchmark e não altera o percurso CP04, que não abre o painel.

### Validação dos interiores

Em 55ca086, um percurso adicional no Chromium recuperou a lista no Mercado dos Cedros, caminhou de volta ao motel e validou a entrega, a recompensa e a permanência no capítulo 1 após recarregar. Outra viagem até a cabana revelou que o relatório térmico no posto podia ocupar o atalho do documento e cobrir o início da barra de vida.

O painel de investigação agora se ajusta acima do HUD da equipe. Perto de documentos de missão, **E** ou **X** lê o papel e **I** continua disponível para investigar. O comando `npx playwright test blackwood.spec --grep 'segue as três' --reporter=line` passou no Chromium após a correção. O teste confere o espaço entre os painéis na loja, o valor descontado na compra parcial, as três pistas com E, a entrega do kit e a volta dos dois companheiros ao veículo. O ajuste da posição dos painéis foi feito depois da medição CP04.
