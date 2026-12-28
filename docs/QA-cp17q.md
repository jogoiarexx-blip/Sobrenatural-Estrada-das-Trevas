# CP17Q — Mira e legendas

Na campanha, Configurações oferece três ajustes opcionais. Os padrões preservam a câmera e a apresentação anteriores. As escolhas ficam nas preferências locais, separadas dos arquivos de campanha.

- **Velocidade ao mirar** aplica 25% a 125% da sensibilidade da câmera nos dois eixos, inclusive com inversão. O ajuste entra em vigor quando a mira está ativa, sem mudar o giro da câmera livre ou da cabine.
- **Mira maior com alto contraste** mostra um aro amarelo de 24 pixels com contornos escuros interno e externo. O acerto muda a forma para quadrado e a cor para verde-claro.
- **Legendas maiores** amplia o texto e dobra a duração das próximas falas, até 18 segundos. O painel usa fundo opaco e o nome do interlocutor continua destacado.

Em **Pausa → Últimas falas**, a mensagem mais recente aparece primeiro. O histórico guarda até 12 avisos do canal de falas, inclusive mensagens recebidas com um diálogo aberto. A lista é atualizada somente na chegada de uma fala e descartada ao recarregar a página. Não inclui todos os textos do diário ou dos menus.

## Verificação

O teste de mouse compara os deslocamentos horizontal e vertical com a mira em 50% e com a câmera livre. Em 390 × 780, o teste de legendas confere a leitura além do tempo padrão, envia 15 mensagens durante a pausa e verifica a ordem das 12 restantes, o nome de quem falou, a largura do painel e o retorno do foco.

Na rota CP14 junto a Mara em Blackwood, seed 1050, Chromium 158 com SwiftShader, perfil baixo, 1280 × 720, buffer final 568 × 319, 3 s de aquecimento e 15 s de amostra por versão, a mediana ficou em 59,88 FPS e o p95 em 50 ms. O p99 passou de 50,1 a 66,6 ms e o máximo de 83,3 a 66,7 ms. As duas medições tiveram máximo de 71 chamadas de desenho e nenhum quadro acima de 100 ms. A piora no p99 requer acompanhamento. Esta amostra curta não comprova ganho de desempenho. Sem validação em GTX 1050 ou celular físico.

Passaram npm run lint, npm test (285 testes), npm run pages:prepare e npm run pages:check (45 arquivos). Os 21 cenários Chromium de accessibility, camera-axes, combat, touch e visual-shell passaram, incluindo restauração do foco, controle simulado, toque e recuperação de campanha.
