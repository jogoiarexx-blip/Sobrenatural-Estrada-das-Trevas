# Raven Falls · O trem das 2h17 e A voz sob os trilhos

A Rodovia 17 leva a uma nova parada em Raven Falls. O relógio da Estação da Serra parou no mesmo minuto que aparece em dois registros da mina. A equipe precisa descobrir qual deles pertence ao último vagão.

## Como jogar

1. Abra **N → Missões paralelas → O trem das 2h17 → Seguir o trem no GPS**. O caso também aparece em **História principal** durante o capítulo 5, **Sangue na Mina**. Funciona com qualquer formação.
2. Procure a plataforma coberta a oeste da rodovia. Entre com **G** e aproxime-se do guichê central. Pressione **E** ou **X**, ou clique na ação destacada. Guarde o bilhete. O GPS passa a indicar o Arquivo da Mina.
3. Entre no arquivo e examine o fichário à esquerda. Compare o número do carro e o horário. Se um dado estiver errado, a resposta indica qual deles diverge. É possível tentar outra ficha.
4. Vá à mesa do fundo. Leia a transcrição do gravador e confirme a entrega da lista. Consulte os registros em **N → Missões paralelas → Documentos do turno**. Ao recarregar, use o botão de GPS para retomar uma investigação em andamento.
5. No capítulo 5, o diário reconhece a folha de ponto, inclusive para quem resolveu o caso antes de chegar à mina. As duas pistas ainda podem ser obtidas pelo pátio, onde ocorre o resgate.

## Galeria do Eco

1. Em **N → Missões paralelas → A voz sob os trilhos**, escolha **Seguir para a galeria no GPS**. Também é possível começar pela galeria antes de investigar a estação.
2. Caminhe pelos trilhos até a porta e use **G**. Compare o freio do vagonete amarelo à esquerda com o painel azul à direita. Em cada ponto, pressione **E** e escolha **Registrar pista**. A ordem é livre.
3. Vá à mesa de escuta no fundo. Fale com Nara ou Ivo, ou consulte o livro de plantão. Confira as batidas e a sequência de sinos de cada fita pelo som ou pela transcrição. Confirme a escolha. Uma resposta incorreta indica o detalhe a rever e permite outra tentativa.
4. A gravação identificada vale pelo segundo vestígio de **Sangue na Mina**. Os detalhes podem ser revistos em **Registros da galeria**. A resolução antecipada também conta quando a equipe chega ao capítulo 5.

|Morador|Atendimento|Rondas na rua|Descanso|
|---|---|---|---|
|Lia Nunes, bilheteira|06h às 21h|05h às 06h e 21h às 22h|22h às 05h|
|Bento Luz, arquivista|18h às 06h|06h às 07h e 17h às 18h|07h às 17h|
|Nara Reis, técnica de som|07h às 16h|06h às 07h e 16h às 17h|17h às 06h|
|Ivo Dias, vigia da mina|19h às 04h|04h às 05h e 18h às 19h|05h às 18h|

As rondas têm percursos e ritmos próprios. Os horários seguem o relógio do mundo. A mudança de local ocorre na troca de turno. Não há trajeto contínuo entre o interior e a rua. A conversa ocorre no balcão durante o atendimento. Em outros horários há anotações para prosseguir. Os diálogos e a voz são textuais. As batidas e os sinos da galeria usam áudio sintetizado e transcrição.

## Câmera e animações

- Arraste o mouse ou mova o analógico direito em qualquer direção. A pé ao ar livre, segure o botão direito ou **Z** e mova o mouse. A captura relativa permite girar continuamente sem esbarrar na borda. Solte os dois comandos para liberar o cursor. Se o navegador bloquear a captura, use o arraste ou as teclas. O centro da mira continua fixo na tela enquanto a visão se move.
- **Page Up** e **Page Down** inclinam a visão. **Home** restaura a altura de referência e mantém a direção horizontal. Vírgula e ponto giram a câmera. A sensibilidade é comum aos dois eixos. A inversão é individual e fica salva no navegador.
- Antes, a entrada vertical era descartada. Havia também perda da captura do ponteiro no Chromium ao soltar um dos dois botões. A entrada agora preserva o botão que continua pressionado e limpa o estado ao perder foco. A câmera respeita o limite do piso, do teto e a distância já encurtada por obstáculos. A seleção dos ecos compara a altura projetada na câmera com o centro do HUD.
- A lanterna acompanha a inclinação. Jim, Sam e Bob flexionam os joelhos ao caminhar e agachar. A cabeça acompanha a visão. Na mira, os braços e o tronco acompanham a altura da câmera e os pés acompanham as mudanças de direção ao recuar ou andar de lado. A corrida inclina o tronco, exceto com redução de movimento. Os moradores próximos alternam a passada e fazem gestos durante o atendimento.

## Persistência e recursos

A transação confere sala, posição, etapa e ficha. Os campos opcionais `train` e `gallery` usam o esquema 3, com verificações independentes por `trainHash` e `galleryHash` e a cópia de segurança da campanha. Campanhas anteriores sem os campos continuam válidas. Há até seis pontos de reputação em Raven Falls, limitados a 100, uma única vez. A carteira e a experiência ficam intactas. O encerramento preserva vestígios que a equipe já encontrou.

A fachada usa os lotes de proximidade do setor e os moradores compartilham as instâncias de rua e de atendimento. A sala ativa usa dois lotes para o cenário e a iluminação. As plantas são solicitadas na entrada. O teste da viagem verifica que nenhum interior chegou antes da primeira porta e que a estação, o arquivo e a galeria carregaram nessa ordem.

Os vetores locais de geometria, índices e instâncias do cenário do arquivo passaram de 2.128 para 224.920 bytes. A estação usa 156.264 bytes. A diferença vem do mobiliário e do agrupamento estático das salas densas. A galeria usa uma planta JSON de 683 bytes. As três salas ficam abaixo de 256 KiB cada e o teste de saída confere o descarte. A conta exclui o atlas, a caixa compartilhada, os personagens e o driver. Cada caçador em pé tem dois novos pivôs com malhas, um por joelho. Os clipes são compartilhados. Nenhuma nova dependência ou textura. As imagens de validação ficam fora da build.

## Testes e reprodução

```sh
npm run typecheck
npm run lint
npm test -- --maxWorkers=1
npm run build
npx playwright test camera-axes.spec.ts combat.spec.ts exploration.spec.ts raven.spec.ts
QA_RAVEN_SHIFT=night npx playwright test raven.spec.ts
QA_RAVEN_SHIFT=day npx playwright test raven.spec.ts
QA_INTERIOR_PERF=1 npx playwright test raven.spec.ts --repeat-each=3 --reporter=list
```

### Revisão da Galeria do Eco

Nesta revisão passaram `npm run typecheck`, `npm run lint`, `npm test -- --maxWorkers=2` (143 testes em 30 arquivos) e `npm run build`. No Chromium 158, os 15 testes de `npx playwright test camera-axes.spec.ts combat.spec.ts exploration.spec.ts smoke.spec.ts` passaram. O teste da captura obtém o bloqueio real do ponteiro e injeta deslocamentos relativos para evitar a reposição do cursor pelo navegador automatizado. Os testes de arraste cobrem captura indisponível e recusada. A primeira tentativa revelou um salto lateral ao conceder a captura. O código ignora o reposicionamento durante essa transição.

O teste `npx playwright test raven.spec.ts` percorreu a estação, o arquivo e a galeria. Conferiu os avisos das fitas incorretas, a identificação da gravação, o retorno do GPS à mina e os dois vestígios ao recarregar. A integração também testa a ordem inversa das pistas, turnos, rondas e alterações inválidas no salvamento.

O ensaio `QA_INTERIOR_PERF=1 npx playwright test raven.spec.ts` cobre **o balcão do arquivo**. Uma passagem por versão, com Jim solo, seed 1050, movimento reduzido, Médio, viewport 800 × 450 e renderização 720 × 405. Aquecimento de 30 s e amostra de 120 s em AMD EPYC 9V74 virtualizado, Chromium 158 e SwiftShader.

|Versão|Posição final (x, z)|FPS mediano|p95 (ms)|p99 (ms)|Chamadas|Triângulos|
|---|---|---:|---:|---:|---:|---:|
|[13c1a2f](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/commit/13c1a2f)|−0,23 e −1,27|59,88|33,3|50,0|13|5.636|
|Galeria do Eco em desenvolvimento|−0,23 e −1,15|59,88|33,2|33,4|13|5.636|

A medição antecede os ajustes finais de câmera e gestos. Uma única passagem por software, com pequenas diferenças na posição, é insuficiente para atribuir ganho de desempenho. O módulo de cena passou de 848,21 para 858,58 kB e de 248,15 para 252,24 kB com gzip. Persiste o aviso do Vite acima de 500 kB. Não houve medição de VRAM, da taxa de quadros na galeria ou de desempenho em GTX 1050. Falta validar o mouse e o controle em hardware físico.

### Histórico da revisão anterior

A validação local passou em typecheck, lint, 139 testes de lógica e integração e build. O trajeto completo verificou o GPS, as duas respostas incorretas, os dois atendentes, a entrega única, o retorno de foco e a recuperação dos registros após recarregar. O primeiro ensaio de câmera revelou uma falha ao soltar o botão esquerdo mantendo o direito pressionado. Após a correção, os dez testes de câmera, exploração e combate passaram em Chromium, incluindo controle simulado e inversão vertical persistente.

As variantes night e day verificam respectivamente a ausência de Lia e a de Bento. Para medir, use o último comando com o mesmo teste e as pastas dist de cada revisão. A variável QA_INTERIOR_PERF troca o percurso narrativo pela ida direta ao arquivo. QA_RAVEN_CAPTURES indica o diretório de capturas. A [base 4e1ef99](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/commit/4e1ef99) e a versão nova usam Jim solo, seed 1050, movimento reduzido, viewport 800 × 450, perfil Médio no interior e buffer 720 × 405. O teste aguarda 30 s e mede 120 s diante do balcão. A taxa mediana é 1000 dividido pela mediana do intervalo entre quadros em ms. A coluna low do log usa 1000 dividido pelo p99. Ambiente virtualizado AMD EPYC 9V74, Chromium 158 e SwiftShader.

Na primeira passagem, a base parou em (−0,23, −1,39) e a candidata em (−0,23, −1,15), dentro da tolerância de caminhada de 0,30 m. A cena passou de 9 para 13 chamadas e de 2.412 para 5.636 triângulos. São dois joelhos, Bento e o marcador. As duas medições tiveram 59,9 FPS medianos e nenhum intervalo acima de 100 ms. Os p95 foram 16,8 e 16,7 ms, com p99 de 33,4 e 16,8 ms. Essa passagem antecede a correção de sobreposição no HUD. Variação entre quadros em software e diferença na posição final limitam a comparação.

O módulo de cena passou de 834,27 para 848,21 kB e de 243,02 para 248,15 kB com gzip. O alerta do Vite acima de 500 kB permanece. Os [resultados das repetições e do CI](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/5) complementam esta comparação local. Ainda faltam desempenho numa GTX 1050, medição de VRAM, controle físico e homologação das demais rotas da V2.

## Capturas de teste

A primeira comparação registra a descoberta de uma sobreposição em 800 × 450. O botão de conversa cobria a extremidade do painel da equipe. O ajuste oculta a saída indisponível ao falar com os atendentes ou consultar documentos e reserva a lateral para a vida da equipe. O teste de Raven Falls agora compara as posições dos dois painéis. Uma verificação isolada com o CSS da build confirmou a separação em 601, 640, 700, 720, 800, 900, 1000 e 1280 pixels de largura.

|Arquivo anterior|Arquivo com atendimento|
|---|---|
|![Arquivo anterior](visual/v2-raven-antes.webp)|![Bento e o arquivo da mina](visual/v2-raven-depois.webp)|

|Plataforma|Guichê|
|---|---|
|![Estação da Serra](visual/v2-raven-estacao.webp)|![Interior da estação](visual/v2-raven-sala.webp)|

|Conversa com Lia|Fichário|
|---|---|
|![Bilhete da estação](visual/v2-raven-bilhete.webp)|![Comparação de fichas](visual/v2-raven-fichario.webp)|

|Olhando para cima|Olhando para baixo|
|---|---|
|![Visão para o alto](visual/v2-raven-alto.webp)|![Visão para o chão](visual/v2-raven-baixo.webp)|
