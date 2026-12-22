# CP17I — Streaming de viagens e estabilidade

- Prefetch considera a velocidade longitudinal em uma janela de 4 s mais 18 m de margem, limitada a 128 m, além da emenda. O setor atual e a emenda têm precedência. Uma montagem crítica preserva o progresso, exceto se a área imediatamente necessária estiver indisponível. Tarefas secundárias podem ser canceladas e seus lotes parciais liberados. Janela ativa de até 9 setores, cache de até 4/16 MiB, colisões e velocidade do jogo inalterados.
- Quando o relógio é impreciso ou a renderização lenta, a fila executa pelo menos uma etapa cooperativa por quadro, ainda com orçamento nominal de 1/2 ms. Uma etapa individual ou upload pode ultrapassar o orçamento.
- No interior, só o setor da saída e sua emenda continuam sendo preparados. Montagem secundária é retomada ao sair. A cena continua usando os mesmos assets e o mesmo LOD.
- Índice de prédios por linha: cada gerador visita apenas as estruturas de seu setor em ordem original, sem repetir todos os 54 prédios da região. Estradas estáticas são calculadas uma vez e recortadas por setor. Nos 14 setores, 1.027 → 325 etapas cooperativas na montagem completa (redução de 68,4% no número de etapas; não equivale a redução de 68,4% no tempo de CPU). Comparação temporária com o código anterior confirmou igualdade das transformações, matrizes de instâncias, cores e contagens de vértices de todas as malhas.
- Métricas locais: `data-stream-urgent`, `data-stream-cancelled`, `data-stream-cache-hits`, `data-stream-stops` (bloqueios do sedã especificamente por setor indisponível), além das métricas existentes. Nenhuma telemetria externa.
- CI CP17H: três shards E2E aprovados; o teste em viewport compacto da galeria falhou ao concluir o circuito. A ação de circuito podia ser recusada quando uma gravação de fundo ocupava o armazenamento. Agora aguarda a transação em andamento (mesmo padrão do Poço Nove). O teste também aguarda explicitamente o fim do carregamento e o botão correto. Nenhuma mudança de regras do circuito.

## Verificação

Comparação preliminar CP11, Chromium 158/SwiftShader, seed 1050, 1280×720, perfil baixo, buffer 506×284, 3 s de aquecimento/45 s de amostra por versão. A primeira amostra CP17I antecede o contador de paradas e o refinamento para reavaliar o orçamento a cada etapa:

| Métrica | CP17H | CP17I intermediário |
|---|---:|---:|
| p95 / p99 de frame (ms) | 50 / 83,4 | 50 / 83,4 |
| Quadros amostrados | 1.849 | 1.920 |
| Frames acima de 100 ms | 10 | 13 |
| Pico de frame (ms) | 183,4 | 316,6 |
| Draw calls máximas | 81 | 81 |
| Triângulos máximos | 36.116 | 36.092 |
| Setores ativos / cache máximos | 9 / 2 | 9 / 2 |
| Lacunas do setor atual | 0 | 0 |
| Heap após coleta (bytes) | 13.914.784 | 13.850.872 |

P95/p99 não regrediram nesta comparação; picos isolados aumentaram. A amostra não demonstra redução consistente de stutter ou ganho de FPS. Redução comprovada de etapas cooperativas de construção, não do custo de renderização. Hardware físico GTX 1050 e protocolo de três repetições ainda pendentes.

### Travessia da versão final

CP11, mesmas configurações, amostra de 120 s/3 s de aquecimento: Blackwood → Silent Creek → Raven Falls, chegada ao GPS, zero lacunas do setor atual e zero bloqueios do sedã por streaming. Nenhum erro de execução. 5.975 quadros, p95 33,4 ms, p99 50,1 ms, pico 200 ms, três quadros acima de 100 ms, 1% low 15,51 FPS. 81 draw calls e 36.104 triângulos máximos. Fila crítica e backlog máximos amostrados 0, maior trabalho de montagem amostrado 1,5 ms, sem cancelamentos ou reuso de cache nesta rota de sentido único. Máximo 9 setores ativos e 4 em cache (2.528.032 bytes estimados). Geometrias 42→71, estabilizadas nas últimas duas amostras; texturas 11→11, programas 47→48; heap após GC 13.820.968 bytes. A amostragem periódica pode não detectar picos entre leituras; não comprova ausência de vazamentos em dezenas de minutos.

`npm ci`, typecheck, lint, 270 testes em 55 arquivos e `pages:prepare` passaram na versão final (46 arquivos). Teste de integração simula 10 idas/voltas mantendo os limites de cache; os 14 setores passam pela verificação de montagem incremental. Na versão intermediária, 6 E2E aprovados (dois cenários de mina, dois de Serra, dez travessias de portal e shader).

Versão final: rechecagem Chromium do ramal azul em tela compacta, GPS/Ponte Alta e pré-aquecimento — 3/3 aprovados em 30,9 s.
