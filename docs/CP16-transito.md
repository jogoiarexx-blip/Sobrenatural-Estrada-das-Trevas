# CP16.4 • Trânsito na Rodovia 17

Selecione Sam no início da campanha. Dê a ordem Aguardar aos companheiros e fique na faixa inicial até o sedã parar. Saia da faixa com A para liberar o trânsito. Ao dirigir, use a faixa da direita e mantenha distância dos veículos que vêm no sentido oposto.

O trânsito agora participa das colisões do carro, do deslocamento a pé e da escolha de uma saída livre ao desembarcar. O impacto do carro do jogador usa o cálculo de desgaste existente. Os motoristas freiam, formam fila e voltam a acelerar. As lanternas traseiras mudam de cor na frenagem de perto, sem luz dinâmica extra.

Os nove retângulos móveis são reutilizados nas consultas por posição sem alterar os setores permanentes. Um teste de ocupação evita que o veículo avance sobre um caçador ou o carro da equipe, inclusive fora da câmera. Os pedestres dos bairros continuam ambientais. Ainda não há ultrapassagens, deformação ou impulso entre carrocerias.

## Testes e custo

A simulação cobre impacto frontal, ré, faixa livre, saída alternativa, bloqueio a pé, entrada lateral fora da câmera e fila de nove carros por 200 segundos simulados. O build inclui o mesmo atlas WebP e o Vite avisa que o módulo da cena tem 758,91 kB minificado.

Comparação com edafe96 em Chromium 158 e SwiftShader, perfil baixo, 1280 × 720, buffer 676 × 380, npm run perf:report -- -g CP14. Três rodadas de 5 s com 1 s de aquecimento. A mediana ficou em 59,88 FPS e os picos em 68 chamadas e 13.400 triângulos nas duas versões. O P99 foi de 16,8 ms nas três rodadas anteriores e de 16,8 / 16,8 / 83,3 ms após a mudança. A terceira rodada teve sobreposição com outros testes. Esse percurso curto não cobre toda a estrada ou hardware físico.

Na repetição isolada, as três rodadas tiveram mediana de 59,88 FPS e P99 de 16,8 ms. Passaram lint, typecheck, build, 113 testes de lógica e integração e 11 de navegador (traffic, districts, team e smoke).
