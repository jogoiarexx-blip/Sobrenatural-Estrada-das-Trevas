# CP17N — Linha de tiro e reação da equipe

A assistência usa o raio físico para contatos diretos. Quando o raio passa ao lado da criatura, o jogo exige alcance na direção da mira e visibilidade do centro pela trajetória corrigida. Isso evita ampliar o alcance frontal do golpe ou acertar através da quina. Durante a caçada, o marcador e as faíscas positivas exigem um ataque válido com redução de PV. O clarão da arma baixa 26 cm ao agachar e continua no mesmo lote de instâncias. O golpe dos modelos básicos agora alcança a extensão máxima aos 190 ms, como o modelo articulado de Jim.

A cobertura prioriza vampiros e wendigos interrompíveis, com mais de 180 ms de aviso e fora do intervalo de seis segundos da última interrupção. Empates favorecem o mais próximo. A linha livre, a distância segura, os aliados, a preparação e o limite de PV continuam obrigatórios. Não houve mudança de save, economia, dano ou qualidade gráfica.

## Verificação local

- npm run lint, npm test (281 testes em 59 arquivos) e npm run pages:prepare passaram.
- Chromium com SwiftShader, 11 cenários de combat, field-support e jim passaram. Incluem controle, recarga, combate próximo, cobertura, proteção, esquiva, direção e falha do modelo.
- firstBarrier passou de uma mediana de 232,1 ms para 12,5 ms no Node 24.24.0 em cinco lotes após um aquecimento. Cada lote percorreu 10 mil raios de alcance 30, origem (1,5 m em cada eixo), 128 direções uniformes e grade 16×16 de caixas de lado 1 m espaçadas em passos de 3 m, iniciando em −24 m. A soma das distâncias foi idêntica. Outros 10 mil casos determinísticos com 100 caixas e direções inclusive paralelas deram resultados idênticos individualmente. A medição isolada não prevê o ganho de FPS.

Na viagem CP12 em tempestade, mesmas condições da CP17M (Chromium 158, SwiftShader, 1280×720, baixo, 3 s de aquecimento e 30 s de amostra), duas execuções mantiveram mediana de 59,88 FPS e zero lacunas ou paradas de streaming. P95 de 50 e 33,4 ms, p99 de 66,7 e 66,6 ms, com quatro e zero quadros acima de 100 ms. Na CP17M o p99 foi 50,1 ms. A piora observada na cauda precisa de mais amostras para identificar a causa. Não houve coincidência dos picos com ajuste de buffer ou montagem. GTX 1050 física pendente.
