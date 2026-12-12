# CP16.3 • Vida nas ruas

Na campanha, observe a faixa oposta da Rodovia 17 nos primeiros segundos. Abra o GPS com M e escolha Mercado dos Cedros. Procure dois carros estacionados no pátio e os moradores em frente à loja. Entre com G. O exterior deixa de desenhar esses objetos. A pousada e a garagem também têm duas vagas ocupadas cada.

Dez moradores seguem trajetos curtos com pausas nos três bairros, no motel e no posto. Metade se recolhe durante tempestades e à noite. Os pedestres distantes ou em setores indisponíveis param de simular. Nove veículos circulam em sentido único, com frenagem por proximidade. O tráfego em movimento e os pedestres são ambientais e podem ser atravessados. Os carros estacionados têm colisão. Não há diálogos novos nem mudança de save.

A cena usa uma malha instanciada com capacidade fixa, descarte por distância e setor, detalhes adicionais a curta distância e o atlas WebP existente. Nenhuma textura nova. Build estático de 902.185 bytes incluindo diretórios conforme du -sb.

## Verificação

Passaram npm run lint, npm run typecheck, npm test (109), npm run build e npm run test:e2e -- smoke.spec districts.spec (5). O Vite alerta para o módulo da cena de 758 kB minificado. O navegador da prévia integrada ficou sem WebGL2. Os testes usaram Chromium 158 com SwiftShader.

Comparação com e4e694d via npm run perf:report -- -g CP14, três repetições de 5 s após 1 s de aquecimento, perfil baixo a 1280 × 720 e buffer 676 × 380.

| Medida | Antes | CP16.3 |
|---|---|---|
| FPS mediano | 59,88 | 59,88 |
| P95 máximo em ms | 16,8 | 16,8 |
| P99 por rodada em ms | 16,8 / 16,8 / 16,8 | 16,8 / 16,8 / 50 |
| Pico de chamadas | 67 | 68 |
| Pico de triângulos | 13.208 | 13.400 |

A terceira execução teve piora no P99. A amostra curta não isola a causa nem representa a viagem completa. Pendente medir em GPU física e celular.
