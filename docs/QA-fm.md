# V2 · Rádio do sedã e A passageira da 17

## Como jogar

No volante, clique na escala do rádio ou use **C** para percorrer Aurora (91,7), Rota 17 (98,3), Linha morta (107,9) e desligado. A Aurora traz a hora, o tempo e um boletim local. Em 98,3, o visor indica a posição da música, o artista e o título. Use as setas do painel ou as teclas `[` e `]` para trocar de faixa. A lista volta ao início depois da última música. Ao sair do sedã, pausar ou mudar de estação, a música para e pode ser retomada. Se nenhum arquivo estiver disponível, toca *Faróis na neblina*, composição instrumental original sintetizada no navegador. A música usa o volume do jogo. As chamadas têm legenda e aceitam a leitura opcional por voz local em português.

1. Pare em 107,9 FM e use **E** para atender Lídia.
2. Siga o GPS até a entrada do Motel Alvorada. Pare ao lado da mala vermelha e use **E** para dar carona.
3. Pare na rodovia em frente ao Posto Pinheiro. Escolha a frequência com **C** e confirme com **E**. Em 91,7 a Aurora divulga o caso. Em 107,9 a irmã recebe a mensagem em particular.
4. Abra **N → Missões paralelas** para conferir o desfecho. Durante uma viagem retomada, o botão de acompanhamento da passageira volta a marcar a parada no GPS.

A escolha é única por campanha. O save de versão 3 aceita a ausência dos campos da viagem. Quando presentes, a fase e a soma de verificação precisam ser válidas. A missão não muda a carteira nem a formação da equipe. A aparição reutiliza a geometria de caixa da cena em uma malha instanciada. A estação usa um único elemento de áudio ligado ao volume geral pelo Web Audio. Antes da sintonia, o jogo não solicita as gravações.

## Publicação

O Pages já estava ligado à raiz da main. O fluxo antigo também enviava um artefato depois dos testes. Entre as duas operações, o navegador podia receber o HTML de desenvolvimento com uma referência a TypeScript. Agora a raiz contém o build e somente o Pages publica. O fluxo do repositório tem permissão de leitura.

1. Edite o código em `src/`, inclusive `src/game.html`, e os recursos em `public/`. Use Node 24 e `npm ci`.
2. Execute `npm run pages:prepare`. Revise e inclua no PR a entrada `index.html`, o diretório gerado `assets/`, os avisos e o manifesto da raiz. Inclua as exclusões de pacotes antigos.
3. Aguarde a validação antes de integrar. O CI recompila, exige igualdade com o pacote da branch e distribui a suíte Chromium em quatro grupos. O PR também testa a abertura e controles em Chrome, Edge e Firefox.
4. Após a integração, o Pages publica a raiz. O CI compara os SHA-256 do site com o build da mesma revisão. Se o site divergir, examine o log de verificação e a publicação automática. Para voltar à versão anterior, reverta o commit completo, incluindo o pacote.

O envio direto à main pode publicar antes do fim dos testes. Preserve o fluxo por PR. Não habilite outro publicador em paralelo.

## Verificação local

- `npm run typecheck`, `npm run lint` e `npm test -- --maxWorkers=2` passaram, com 157 testes em 34 arquivos.
- `npm run pages:prepare`, nova compilação por `npm run build` e `npm run pages:check` conferiram 29 arquivos.
- `npx playwright test passenger.spec.ts` passou em dois percursos com seed 1050. A suíte verifica a sintonia por clique e teclado, geração de notas, os pontos do GPS, a viagem interrompida e a persistência de ambos os finais. Conferência visual em 1280×720 e 1024×640.
- O pacote principal de cena passou de 900,39 para 907,21 kB, de 269,14 para 271,94 kB com gzip. O aviso de tamanho do Vite permanece.

## Percurso de referência

`npm run perf:report -- --grep CP03` em Chromium 158 com SwiftShader, perfil baixo, viewport 1280×720, buffer 506×284. Três viagens por versão, seed 1050, trio, rádio desligado, 2 s de aquecimento e 38 s de amostra. A tabela mostra a mediana das viagens. A rota mede o custo da atualização no percurso comum. O custo durante a música e a aparição e o desempenho em uma GTX 1050 física ainda precisam de medição específica.

| Indicador | 65e19b9 | Com FM |
|---|---:|---:|
| FPS mediano | 59,88 | 59,88 |
| Tempo de quadro p95 | 33,4 ms | 33,4 ms |
| Tempo de quadro p99 | 50,1 ms | 50,1 ms |
| FPS no 1% mais lento | 14,99 | 15,23 |
| Máximo de chamadas de desenho amostrado | 79 | 79 |
| Heap após coleta | 9,53 MB | 9,56 MB |

Cada execução apresentou um quadro acima de 100 ms. Os picos chegaram a 166,6 ms antes e 166,7 ms depois. A terceira viagem com FM registrou p95 de 49,9 ms. As medianas de p95 e p99 ainda excedem as metas de 33,3 e 50 ms. O resultado não garante fluidez em hardware físico.

Em uma cópia separada, o verificador rejeitou uma entrada que apontava para TypeScript e um pacote antigo extra. A preparação recuperou a saída correta. O build limpo da cópia replicou os 29 arquivos. A listagem dos quatro grupos Playwright soma 66 testes distintos, sem omissões ou duplicatas.

O primeiro teste remoto de trânsito manteve o carro freando após a travessia de Sam. Na reprodução com 240 ms entre a troca e a abertura das ordens, Jim aguardava em x = −2,09, dentro da faixa centrada em −2,45. O teste passou a posicionar a dupla a leste antes de dar a ordem e confere que o carro permanece na cena quando volta a avançar. Foram cinco execuções locais aprovadas e mais uma com o mesmo atraso, com Jim em x = 0,71. A lógica de trânsito do jogo permanece igual.

## Correção após o primeiro merge

Na repetição da suíte na main, o teste de saída da captura do mouse falhou mantendo a mira após a liberação do cursor. O teste novo de captura curta reproduziu a falha no build 218e1e5. A entrada agora reconhece a captura mesmo quando o aviso chega após a saída e ignora a repetição de Z. A recusa de captura mantém os controles alternativos. O comando `npx playwright test camera-axes.spec.ts --repeat-each=3` passou nas 12 execuções locais após o ajuste. A suíte completa passa a ter 67 testes de navegador. O pacote de cena desta correção tem 907,25 kB e 271,96 kB com gzip.

Na revisão intermediária e9ffa81, um deslocamento inicial de −803 pixels durante a captura reproduziu o giro involuntário de 4,82 radianos observado no CI. A câmera só aceita movimento relativo após a confirmação da captura. O cenário de captura curta também confere os dois ângulos da câmera. Após o ajuste, quatro repetições dos quatro cenários de mouse e teclado passaram, totalizando 16 execuções. Na medição CP03 da revisão intermediária, os tempos medianos p95 e p99 ficaram em 33,4 e 50,1 ms, com pico de 233,3 ms em SwiftShader.

## Rota 17 · Biblioteca do projeto

| Ordem | Artista | Música |
|---|---|---|
| 1 | AC/DC | Back In Black |
| 2 | AC/DC | Thunderstruck |
| 3 | Europe | Carrie |
| 4 | Kansas | Carry On Wayward Son |

O responsável pelo projeto forneceu os quatro arquivos AAC em `Radio/` na revisão 1868890. Os arquivos permanecem nos caminhos originais. As gravações têm direitos próprios e a autorização de uso público não foi verificada no repositório. O manifesto do Pages inclui a soma SHA-256 de cada faixa. A lista é gerada no build. Para alterá-la, use arquivos autorizados com nomes como `Artista - Musica.aac`, sem acentos ou caracteres especiais, e rode `npm run pages:prepare`.

A validação de 33 arquivos abrange os quatro originais. O teste `playlist.spec.ts` verifica a ausência de requisições de música antes da sintonia, avanço, retorno, som em reprodução, pausa e mudança de estação. O cenário de Lídia simula a indisponibilidade das músicas para validar o instrumental de reserva e a continuidade da missão.

Na verificação local, passaram os 157 testes de lógica e integração, os dois percursos da passageira e o teste da playlist no Chromium. Uma segunda execução com reprodução acelerada detectou sinal de áudio nas quatro faixas, a passagem automática de Kansas para AC/DC e a pausa ao desembarcar. O JavaScript de entrada passou de 8,90 a 9,59 kB com gzip. Os 18,80 MB de AAC ficam fora do carregamento inicial.
