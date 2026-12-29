# CP17T — Abertura e iluminação noturna

Base d6e3a30. Ao iniciar uma sessão, o código 3D, o catálogo e o mapa são solicitados em paralelo. O menu continua sem iniciar a campanha. Falhas cancelam as requisições da tentativa. A métrica local `#metrics[data-launch-ms]` vai do início da tentativa à cena pronta. O carregamento assíncrono do modelo articulado pode terminar depois.

A câmera testa os limites completos dos halos de postes em lotes com mais de uma instância. A ordem original se mantém e o retorno do dia para a noite restaura a visibilidade conforme o enquadramento. Lâmpadas com cor de missão, colisões e navegação permanecem independentes. O asfalto evita o cálculo de reflexão quando a umidade é zero e omite o facho com direção nula. Os materiais e texturas são os existentes.

## Verificação

- Node 24.24.0 em Linux. Passaram typecheck, lint, 292 testes de unidade e integração em 61 arquivos e o pacote de 45 arquivos do Pages.
- O teste de setor cobre borda parcialmente visível, câmera fora do lote, dia, retorno à noite e restauração das matrizes. O teste de navegador retém o módulo 3D e verifica as requisições antes de liberar o código.
- O CI mede a abertura e inclui uma amostra CP12 noturna de 15 s após 3 s de aquecimento em Chromium por software, perfil baixo e viewport 1280 × 720. Para a travessia completa, usar o workflow manual. Consultar o resultado da execução do PR para métricas de navegador.
- O módulo inicial passou de 34.695 para cerca de 38.250 bytes antes da compressão. A mudança antecipa a validação dos manifestos. A economia de tempo depende da rede. A compilação ainda alerta sobre um pacote maior que 500 kB. Não houve medição física em GTX 1050.
