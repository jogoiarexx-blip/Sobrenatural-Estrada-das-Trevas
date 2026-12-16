# V2 · Rastros e instintos

## Como investigar

A pé, aproxime-se do símbolo e pressione **B** para registrar a pista da caçada. O ícone sobe quando a equipe chega perto. A descrição permanece no diário. No Quarto 12, use **I** e selecione a ferramenta indicada. O detector EMF e a comparação de hipóteses continuam disponíveis.

Na aba **Caçadas**, consulte os vestígios das caçadas fixas. Em **Contratos**, cruze o rastro principal com uma confirmação de campo ou um evento no acostamento. Registrar as duas confirmações ainda exige encontrar o rastro principal. A aba **Bestiário** reúne o sinal sonoro, os indícios e o comportamento de cada espécie. A temporada mostra as pistas do capítulo atual em **N**.

| Espécie | O que observar | O que muda no encontro |
|---|---|---|
| Fantasma | Gelo que acompanha uma chave | O círculo azul antecipa o retorno. A contenção impede o deslocamento. |
| Vampiro | Golas perfuradas e turnos alternados | Um vigia o ninho enquanto o outro persegue. O revezamento ocorre após um bote ou ferimento. Desfazer o ninho encerra a guarda e a regeneração. |
| Lobisomem | Pegadas humanas viram patas e seguem em linha reta | A faixa âmbar anuncia a investida. Mover-se para o lado faz a criatura passar direto. Um obstáculo também interrompe a corrida. |
| Demônio | Selo partido e voz dupla | O círculo violeta fixa o ponto atingido. Saia da marca ou comece o banimento antes que ela se feche. |
| Wendigo | Cortes altos e uma frase que se repete | A voz desvia a atenção enquanto a criatura contorna a clareira. A luz interrompe a imitação. O Wendigo Branco pode repetir o engano em intervalos menores. |

## Compatibilidade

Os vestígios usam os registros existentes da campanha e do diário. A identidade, a posição, os pagamentos e a ordem de sorteio dos contratos foram preservados. O documento anterior de uma pista já registrada passa a usar a descrição atualizada ao carregar. A apresentação não depende do áudio, da síntese de voz ou de distinguir cores.

Os 13 desenhos originais usam texturas locais geradas sob demanda. Os marcadores reutilizam as texturas e são liberados ao fechar a sessão. O círculo de aviso é compartilhado entre a geada e a maldição. A percepção mantém a cadência original e a movimentação continua no passo fixo da simulação.

## Verificação local

- `npm run typecheck`, `npm run lint` e `npm test -- --maxWorkers=2` passaram com 184 testes em 38 arquivos. Os novos testes cobrem as cinco espécies, o bloqueio da investida, 1.000 sementes de contratos e os tipos de sinais. A vantagem noturna do Wendigo foi mantida no deslocamento lateral.
- `npm run pages:prepare`, `npm run build` e `npm run pages:check` conferiram os 33 arquivos publicados pelo pacote. A cena passou de 942,83 para 961,67 kB, de 285,59 para 291,97 kB com gzip. Permanece o aviso do Vite sobre o tamanho do arquivo.
- A primeira rodada de Playwright passou em cinco cenários de investigação, com o resgate na clareira, o contrato alternativo, o selo da praça, a recuperação das fichas e a purificação do Quarto 12. Após os ajustes de ícones e áudio, `npx playwright test hunts.spec.ts smoke.spec.ts` passou nos seis cenários. A captura da praça confirmou a visibilidade do símbolo acima do personagem. O teste do bestiário verifica o disparo do sinal sonoro no navegador.

## Medição da caçada

`npm run perf:report -- --grep CP07` em Chromium 158 com SwiftShader em perfil baixo, tela de 1280 × 720, buffer de 568 × 319. O percurso leva Jim ao Selo da Praça, com o mesmo encontro fixo nas duas versões. Três repetições por versão, 2 s de aquecimento e 8 s de amostra em combate. A tabela usa as medianas.

| Indicador | Base 01fecd5 | Rastros e instintos |
|---|---:|---:|
| FPS mediano | 20 | 20 |
| Tempo p95 (ms) | 83,3 | 83,4 |
| Tempo p99 (ms) | 100 | 100 |
| FPS do 1% mais lento | 9,23 | 9,23 |
| Pico de chamadas de desenho | 47 | 48 |
| Memória após coleta (bytes) | 9.987.696 | 10.219.628 |
| Quadros acima de 100 ms | 1 | 1 |
| Maior intervalo (ms) | 116,7 | 116,6 |

Esta primeira série usou o CP07 anterior, com o mesmo encontro e sorteio de campanha a cada repetição. A amostra mais lenta da versão nova registrou um intervalo de 233,4 ms. Para controlar o clima e as condições iniciais na comparação alternada, a configuração do CP07 agora usa a campanha 1050. Os resultados da repetição ficam na descrição do pull request.

O aviso da maldição usa um círculo de 80 triângulos em vez de depender apenas do indicador aos pés da entidade. O acréscimo medido foi de uma chamada no pico. As metas de 33,3 ms no p95 e 50 ms no p99 permanecem pendentes no renderizador por software. O ensaio curto da praça não cobre o protocolo longo, todas as espécies em hardware real ou uma GTX 1050 física.
