# Silent Creek · O nome no sino

Rota investigativa do quarto capítulo da temporada O despertar. A base de comparação é a [revisão 5974226](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/commit/5974226). O [PR #5](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/5) reúne os resultados do CI e as medições complementares.

## Onde começar

1. Após o relato do motel, abra **N → História principal → O nome no sino**. Selecione **Seguir a investigação no GPS**. A formação é livre.
2. Chegue à Fazenda Holloway. Entre com **G** e use **E** junto ao caderno na mesa à direita. Guarde a página. Se já recolheu a corrente por fora, ainda pode ler o caderno enquanto o capítulo estiver aberto.
3. Vá ao centro do balcão do Bar do Riacho. Célia trabalha das 10h às 23h. A conversa leva em conta a decisão anterior e traz uma pergunta própria para Jim, Sam ou Bob. Fora do expediente, leia o livro de contas. Registre a pista com o botão do diálogo. **L** continua abrindo os serviços.
4. Procure marcas de botas e um crachá entre as lápides. Registre ambos com **B**. Para seguir o caminho investigativo, volte à igreja antes de iniciar a caçada.
5. Na Igreja da Colina, siga pelo corredor central e use **E** junto ao altar. Consulte a pista do bar e reproduza a sequência. Os sinos têm tamanhos, rótulos e tons distintos. O texto permite jogar sem áudio. Erros permitem nova tentativa.
6. Se tocar os sinos antes de investigar o cemitério, o selo ficará registrado. Volte ao altar com os dois vestígios para decidir. A confirmação encerra o capítulo e concede até seis pontos em Silent Creek, com teto de 100. É possível desistir antes da confirmação e seguir o desfecho original.

A escolha afeta a fala no capítulo da mina e o epílogo. Não há pagamento nem XP de caçada pela libertação. Contratos, missões paralelas e os três finais da temporada são preservados. O GPS dá prioridade ao caso paralelo selecionado. Para retomar a rota após uma recarga, abra a história com **N**.

## Implementação

- A campanha guarda o campo opcional `season.moon` no esquema 3, com o hash da temporada e a cópia de segurança existentes. A origem da pista do bar permanece disponível durante a investigação. A transação valida a etapa, o local, a distância e a ordem dos toques. O avanço de capítulo e a reputação são gravados na mesma transação.
- A presença de Célia usa o relógio da campanha e o modelo compartilhado dos contatos, com avental, coque e brincos. A animação respeita a redução de movimento. Falas e desfecho são textuais. Não há cena animada de transformação.
- As três plantas originais continuam sob demanda. Mesa, balcão, luminárias, bancos, vitral e sinos entram com o interior ativo. O ambiente usa dois lotes, incluindo luzes, sem contar os personagens. As peças usam a caixa compartilhada ou a geometria estática da sala densa. O atlas e os recursos da cena sobrevivem à saída. As capturas abaixo ficam fora da build.
- Nenhum novo pacote, modelo, mapa de textura ou arquivo de áudio. O carrilhão usa o limite existente de quatro vozes. Permanecem os perfis gráficos, o carregamento por setores e os níveis de detalhe externos.

## Validação

```sh
npm run typecheck
npm run lint
npm test -- --maxWorkers=1
npm run build
npx playwright test moon.spec.ts
QA_INTERIOR_PERF=1 QA_FIXED=1 npx playwright test moon.spec.ts --repeat-each=3 --reporter=list
```

O último comando **substitui o percurso narrativo pela medição**. Para comparar, use o mesmo teste com a pasta dist produzida por cada revisão. A variável QA_CREEK_CAPTURES permite salvar as capturas. O teste de desempenho dirige direto ao bar com a mesma campanha inicial e sem completar a investigação. Usa 30 s de aquecimento e 120 s de amostra. QA_FIXED escolhe o perfil Médio em 800 × 450 ao entrar, com 720 × 405 internos.

Na validação local, typecheck, lint, build e 133 testes em 27 arquivos passaram. A suíte cobre as duas fontes, horário, lado de acesso, erros de sequência, estados inválidos, restauração, limite de reputação e impossibilidade de receber duas vezes. O teste das três salas verifica a liberação dos materiais e buffers locais, com menos de 256 KiB por sala para os vetores de geometria própria e instâncias. Esse valor exclui o atlas, os objetos compartilhados, o restante da cena e a memória do driver.

Em Chromium 158 com SwiftShader, a primeira passagem jogável levou 2,2 minutos. O teste dirigiu até a fazenda, registrou o depoimento com Jim, coletou os dois vestígios, tentou uma sequência errada, acertou, voltou da confirmação, confirmou e recuperou o capítulo da mina após recarregar. Não registrou erro de página nem resposta HTTP de erro. A retenção da origem do livro de contas no diário e a aproximação final dos pátios no GPS foram ajustadas em seguida. O CI do PR exercita a revisão atual.

## Custo inicial no Bar do Riacho

Seed 1050, Jim solo, movimento reduzido, AMD EPYC 9V74 virtualizado, Chromium 158 e SwiftShader. Na captura, o relógio marca 18h46 com tempestade. O perfil Baixo ajustou a resolução interna automaticamente. Cada linha é uma passagem exploratória em janela de 1280 × 720. A taxa é o inverso da mediana dos intervalos de requestAnimationFrame.

|Versão|Buffer ao final|Chamadas|Triângulos|FPS mediano|p95|p99|Quadros acima de 100 ms|
|---|---|---:|---:|---:|---:|---:|---:|
|5974226|676 × 380|9|2.328|59,9|16,7 ms|16,8 ms|0|
|Com Célia e cenário detalhado|568 × 319|11|5.352|59,9|33,3 ms|33,4 ms|0|

As duas chamadas adicionais correspondem à moradora e ao marcador. O módulo de cena passou de 238,00 kB para 242,86 kB em gzip antes da otimização e 243,02 kB depois. O Vite ainda alerta para o tamanho do módulo acima de 500 kB antes de gzip. Faltam execução em GTX 1050, consumo real de VRAM, teste auditivo e homologação da V2.

## Filtragem do atlas em interiores densos

A repetição no perfil Médio com resolução fixa confirmou a regressão. Em três passagens alternadas de 120 s por build no balcão, a mediana do p95 subiu de 16,8 ms na base para 33,4 ms em a2a50b0. O p99 passou de 33,3 para 50,0 ms. As médias calculadas pelo número de quadros em 120 s ficaram perto de 59,0 e 42,5 FPS, respectivamente, na execução central de cada série.

Em uma cópia temporária, retirar a moradora ou trocar a ordem dos objetos teve pouco efeito. Desativar o atlas como controle isolou o custo de amostragem. A correção mantém o atlas e os objetos. A malha estática dos interiores densos usa o tamanho já calculado do pixel na textura para escolher o nível de mipmap quando a anisotropia ativa é de até 4×. A filtragem trilinear pode suavizar texturas vistas em ângulo rasante. Acima de 4× e nos demais objetos, segue o caminho com gradientes. A troca de perfil vale com o interior aberto.

Em um ensaio isolado de 12 s por opção, com 3 s de aquecimento, Jim no mesmo ponto local (−0,10 e −1,76), perfil Médio e 720 × 405 internos, o p95 passou de 33,4 para 16,7 ms. A contagem permaneceu em 11 chamadas e 5.352 triângulos. As capturas de 800 × 450 deram diferença quadrática média com raiz normalizada de 0,00759 pelo ImageMagick. Essa comparação é de uma única posição. Os resultados das repetições longas da correção ficam no [PR #5](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/5).

Na [primeira execução do CI](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/actions/runs/49273371557), o teste da praça excedeu 16 s ao atravessar a partir da porta do motorista. O roteiro agora contorna o carro pela frente com base na posição real de parada. As colisões do jogo e o limite de tempo foram mantidos. Em Chromium local, passaram os quatro testes de atlas, praça e capítulo 4, inclusive alternando os quatro perfis no bar. Também passaram novamente typecheck, lint, build e 133 testes de lógica e integração.

## Capturas da build de teste

|Antes|Depois|
|---|---|
|![Balcão original](visual/v2-creek-bar-antes.webp)|![Bar com Célia e o livro](visual/v2-creek-bar-depois.webp)|

![Mesa da fazenda com a ação destacada](visual/v2-creek-fazenda.webp)

![Pergunta de Jim a Célia](visual/v2-creek-depoimento.webp)

![Interior da igreja com bancos e vitral](visual/v2-creek-igreja.webp)

![Sequência com pista consultável e opções de toque](visual/v2-creek-sinos.webp)
