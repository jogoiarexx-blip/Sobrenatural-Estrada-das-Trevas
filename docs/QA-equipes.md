# V2 · Sinal de retorno

## Como jogar

No começo de Blackwood, abra **N → Missões paralelas → Sinal de retorno → Seguir o sinal no GPS**. A dupla começa perto do sedã. Vá até o telefone leste e pressione **E**. Grave a chamada, assuma Bob com **3** e sintonize o telefone oeste. A gravação pode ser repetida ou lida. Uma sequência incorreta permite tentar novamente. Chame o trio pelo diálogo e use **E** com os três perto do telefone. A prova fica no diário e identifica a gravação do capítulo 5. A equipe se separa de novo quando estiver em segurança.

| Comando | Resultado |
| --- | --- |
| O | Abre os retratos com local, vida, função e próximo capítulo. |
| 1 ou 2 | Controla Jim ou Sam. O parceiro segue, salvo se houver uma ordem de espera. |
| 3 | Retoma Bob na frente solo. Durante um reencontro, controla Bob no trio. |
| Equipe | Permite trocar de formação, reunir os três, chamar um parceiro distante ou trazer o sedã vazio quando estiver a pelo menos 35 m. |
| N | Mostra qual equipe conduz o capítulo, oferece a troca em segurança e mantém os casos paralelos no mesmo diário. |
| E ou clique junto ao morador | Abre uma conversa com duas sugestões de rota. |

Jim e Sam conduzem os capítulos 1, 2, 4 e 6. Bob conduz O Quarto 12 e Sangue na Mina. A Última Trilha exige o trio perto do marcador. Para trocar de grupo, desembarque todos e saia de interiores e confrontos. Socorra feridos antes de separar as frentes. Ao retomar um grupo no decorrer da sessão, a posição e a vida são preservadas. Uma reunião explícita pode trazer companheiros de longe. Ao recarregar, o jogador começa com a dupla e mantém o progresso da campanha.

Sam aponta vestígios próximos durante a investigação de uma caçada. Se Jim acompanha o jogador e está a até sete metros no momento do primeiro impacto que puder cobrir, reduz o dano pela metade, arredondado para cima. As duas ações exigem a presença física do parceiro. Bob é o único que consegue sintonizar a linha oeste.

## Som e acessibilidade

O navegador inicia o áudio após interação. Web Audio produz os efeitos localmente com osciladores e um buffer compartilhado de ruído de dois segundos. Há limite de 20 camadas de efeitos curtos, além das faixas de chuva e motor. Os passos variam com a superfície e os dos demais caçadores também com a posição. Os avisos de rádio têm legenda. No enigma, a gravação e o texto representam a mesma sequência.

A leitura de falas fica desligada inicialmente. **Configurações → Ler falas por voz local em português** usa apenas vozes que o navegador identifica como locais em português. Sem voz disponível, as legendas e efeitos continuam funcionando. Não há arquivo de dublagem, serviço remoto ou dependência nova. Os dois telefones usam a geometria e o material existentes em duas malhas instanciadas com descarte na saída. Os retratos são os mesmos do HUD.

## Persistência e verificação

O perfil continua na versão 3. O estágio do caso e seu selo só aparecem após a primeira gravação. O decodificador lê os perfis anteriores e rejeita etapas fora da faixa e selos inconsistentes. As transações verificam a ordem das etapas, os integrantes presentes, a posição e a resposta antes de salvar. A pista da mina usa o mesmo indicador da investigação da galeria, sem recompensa duplicada.

Os testes em `tests/integration/crews.test.ts` cobrem formações, persistência, transcrição, erros e envelopes de som. Os de `tests/e2e/crew-signals.spec.ts` cobrem as duas trocas de frente, o reencontro e a separação, amostras do sinal gerado por Web Audio, silêncio, legenda, viagem com passageiro, morador, GPS e chamada do carro. A leitura de voz depende do sistema de áudio do jogador.

## Referência local de desempenho

Comparação da rota CP03 durante a integração com a base `3ddf133`. Três passagens por versão, seed 1050, trio no carro, Chromium 158, perfil baixo, 1280 × 720, buffer 506 × 284, movimento reduzido, 2 s de aquecimento e 38 s por amostra em SwiftShader. A tabela mostra as medianas das três execuções. A medição precede o ajuste final da colisão dos telefones e dos passos dos parceiros.

| Indicador | Base | Integração |
| --- | ---: | ---: |
| FPS mediano | 59,88 | 59,88 |
| p95 do tempo de quadro | 49,9 ms | 49,9 ms |
| p99 do tempo de quadro | 66,6 ms | 66,6 ms |
| FPS do 1% mais lento | 13,92 | 13,52 |
| Pico amostrado de chamadas de desenho | 79 | 79 |
| Pico amostrado de triângulos | 29.782 | 29.782 |
| Heap após coleta | 9.228.696 B | 9.493.036 B |

O 1% mais lento caiu 0,40 FPS e o heap após coleta subiu cerca de 258 KiB. Houve um ou dois quadros acima de 100 ms por execução na integração. Os dois cenários ultrapassaram os alvos de 33,3 ms no p95 e 50 ms no p99. A renderização por software não valida uma GTX 1050. A cena final gerou 900,39 kB de JavaScript (269,14 kB em gzip), com o aviso de tamanho do Vite.

Para repetir, rode `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npx playwright test crew-signals.spec.ts team.spec.ts season.spec.ts` e `npm run perf:report -- --grep CP03`. Os 155 testes de lógica e integração passaram, incluindo a passagem do carro por todas as ligações do GPS com os telefones sólidos. A execução completa do navegador e a validação da publicação ficam nos registros do GitHub Actions.
