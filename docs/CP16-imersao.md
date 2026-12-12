# CP16.5 • Apresentação da campanha

![Blackwood em 1476 × 915](visual/cp16-5-blackwood.jpg)

A captura de referência mostrava a interface técnica, a equipe quebrada em linhas estreitas e um cenário sem direção visual. A versão anterior ainda limitava a área 3D a 66% da altura. Esta revisão integra a interface da revisão 73f9818 à campanha ee0ef16, inclusive o atlas, o trânsito e a temporada.

## Como conferir

1. Abra o endereço sem parâmetros. A capa é uma captura WebP de 86.156 bytes feita no jogo. O motor 3D só carrega ao entrar.
2. Escolha Continuar ou Novo jogo. Carregar campanha mantém a campanha original acessível no mesmo navegador e domínio. O parâmetro `?jogar=1` abre diretamente o perfil ativo.
3. Recolha Ruído na Estrada pelo título ou clique no objetivo para abrir a temporada. N também abre a temporada. Marque o motel no GPS. Os locais próximos aparecem no minimapa.
4. Esc abre a pausa. Use Configurações para trocar o perfil gráfico e Controles e atalhos para consultar as teclas. A cena técnica e a área de treino estão nos créditos.

## Escopo e limites

O céu calcula duas camadas de relevo e o sol no shader existente. A câmera a pé mostra mais horizonte. O acostamento sul de Blackwood ganhou pinheiros, sombras de contato e cercas cenográficas sem colisão. O piso usa a textura existente em escala mundial. Os acessórios e roupas permanecem agrupados por articulação. As rodas usam as instâncias existentes. Os personagens continuam estilizados e a campanha ainda requer teclado ou controle para movimentação completa.

A pasta de distribuição ocupa aproximadamente 1,03 MB. Vite ainda alerta sobre o módulo da cena de 767 kB minificado. O perfil baixo limita a resolução interna quando a janela cresce. A interface permanece na resolução da tela.

## Medições

A rota CP14 em Chromium 158 com SwiftShader, 1280 × 720 e perfil baixo foi repetida três vezes com 5 s de amostragem após 1 s de aquecimento. Não representa uma GTX 1050 física.

| Medida | CP16.4 | CP16.5 inicial | CP16.5 com ajuste gráfico |
|---|---:|---:|---:|
| FPS mediano | 59,88 | 59,88 | 59,88 |
| P95 máximo em ms | 16,8 | 50 | 33,4 |
| P99 máximo em ms | 16,8 | 66,7 | 50,1 |
| Chamadas de desenho no pico | 68 | 71 | 73 |
| Triângulos no pico | 13.400 | 20.646 | 16.446 |
| Resolução interna ao final | 676 × 380 | 676 × 380 | 568 × 319 |

O perfil baixo ajusta a escala interna em passos de 8% sob carga, até 84% da escala original. A interface mantém a resolução nativa. As árvores externas usam quatro grupos de detalhe por proximidade. A cena ainda custa mais que no CP16.4. A captura acima foi feita durante a revisão, antes do ajuste automático.

Passaram npm run lint, npm run typecheck, npm test (113) e npm run build. No Playwright, os cenários selecionados de visual-shell, smoke, atlas, graphics, season, districts e traffic passaram ao longo da revisão após correções. O teste de trânsito posiciona Sam na faixa antes de avaliar frenagem e retomada e passou em três repetições finais. A suíte completa de navegador não foi repetida.
