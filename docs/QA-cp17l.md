# CP17L — Custo de renderização durante viagens

O filtro dos setores testa primeiro a caixa do lote e depois grupos contíguos de 16 instâncias. Cada caixa reúne os limites individuais com as mesmas margens. Grupos parcialmente visíveis continuam com a verificação individual, na ordem de origem. Os limites de distância, a histerese, a resolução adaptativa, as texturas, os materiais e a iluminação foram preservados.

Os setores são construídos em coordenadas mundiais e ligados diretamente à cena com transformação identidade. As matrizes ficam fixas depois da montagem. A troca de nível de detalhe, a sinalização e os dados das instâncias continuam dinâmicos. Se um setor precisar mudar de posição no futuro, será necessário recalcular suas matrizes e limites.

O lote de moradores e trânsito prepara as cores antes da compilação e compara os componentes na precisão do buffer. Posições e cores usam faixas de envio independentes. Atualizações ainda pendentes são preservadas na troca de visibilidade.

## Comparação com 8d671dc

Reprodução temporária em memória dos 14 setores com 350 posições de câmera, incluindo inversões de direção. Para cada quadro, a comparação incluiu matrizes mundiais visíveis, contagens, matrizes e cores das instâncias ativas. A sequência gerou o mesmo SHA-256 nas duas versões, ef02a2e23a3e0412218776aa1201ae725873427f938b7911f67942bb485653ed. A verificação cobre os dados geométricos dos setores, sem comparar os pixels finais.

| Trabalho acumulado na reprodução | CP17K | CP17L |
|---|---:|---:|
| Testes de caixa no campo de visão | 576.208 | 331.829 |
| Recálculos locais de matrizes estáticas após a montagem | 148.750 | 0 |
| Bytes das faixas de atualização solicitadas nos setores | 2.681.852 | 2.646.364 |

A queda de 42,4% se refere aos testes de caixa. O custo de montar os limites adicionais ocorre ao criar o setor. A reprodução manteve todos os setores em memória para comparar a mesma geometria, enquanto o jogo usa uma janela de streaming.

## Validação no navegador

CP12 em tempestade, Chromium 158 com SwiftShader, perfil baixo, janela 1280 × 720, três repetições com 3 segundos de aquecimento e 30 segundos medidos por versão.

| Métrica | CP17K | CP17L |
|---|---|---|
| Buffer adaptativo por rodada | 506×284, 603×339, 554×312 | 506×284 nas três |
| FPS mediano nas três rodadas | 59,88 | 59,88 |
| p95 por rodada (ms) | 33,4 / 33,4 / 33,4 | 33,4 / 49,9 / 33,4 |
| p99 por rodada (ms) | 50 / 50 / 66,7 | 50,1 / 66,6 / 50,1 |
| Quadros acima de 100 ms | 1 / 1 / 5 | 0 / 1 / 1 |
| Pior quadro (ms) | 133,3 | 166,7 |
| Máximo de chamadas / triângulos / texturas | 57 / 32.480 / 11 | 57 / 32.480 / 11 |
| Máximo de programas | 58 | 59 |

Não houve lacunas de setor ou bloqueios do sedã por streaming. A resolução interna oscilou com o controle adaptativo já existente. As amostras curtas registraram menos quadros acima de 100 ms e um pico isolado mais longo. A comparação não comprova ganho de FPS. Validação em GTX 1050 física e sessões prolongadas segue pendente.

Typecheck e lint passaram. Os 277 testes unitários e de integração em 58 arquivos incluem retorno de setores à cena, inversão de câmera, descarte de lotes invisíveis, 60 quadros sem reenvio de dados de carros estacionados e retorno do interior. Build e pacote do Pages com 46 arquivos conferidos.

Quatro testes Playwright passaram em 59,4 s. O GPS e a entrada no mercado, a reação do trânsito a Sam, a preparação inicial de shaders e dez visitas ao bunker foram verificados. Nos dez retornos, os contadores permaneceram em 36 geometrias, 10 texturas e 62 programas. No GitHub a validação e os quatro grupos E2E da revisão anterior 8d671dc passaram.
