# CP17H — Combate e LOD

- Corpos e braços compartilham geometria e material, agora num lote instanciado: três chamadas potenciais por criatura próxima viram uma. A quantidade de instâncias cai de três para uma no LOD distante e para fantasmas; a atualização de pose parada não reenvia matrizes. A esfera de culling conservadora cobre o chefe mais alto.
- O conjunto reutilizável de criaturas e marcadores geométricos é criado durante a inicialização, participando da compilação de shaders existente (inclusive as variantes da lanterna). Texturas de vestígios e geometrias de sobreviventes continuam sob demanda.
- Sedã a partir de 60 m (com histerese de 12%): nove cuboides em um lote de 108 triângulos, contra dois cuboides/24 triângulos anteriores. Preserva uma chamada de desenho e não adiciona texturas; o custo geométrico extra conserva teto, vidros, rodas e lanternas.
- Companheiros: cadência completa abaixo de 12 m, aproximadamente 15 Hz até 28 m, 8 Hz até 44 m; além disso mantém o limite anterior. Acumula o tempo entre atualizações, descarta-o ao ficar fora da faixa ou mudar de contexto. Combate e saída de pose são imediatos. Personagem ativo e regras de jogo inalterados.
- CI anterior: 2 testes E2E falharam (GPS da Serra e acesso à central do bunker). Ambos podiam consumir métricas de salvamento antes da liberação dos controles; os testes agora aguardam fim do carregamento e retirada de inert da interface, sem aumentar o tempo de percurso.

## Validação
Testes unitários de transição do lote, matrizes, descarte, silhueta e cadência. Sem novos assets ou dependências. Não há medição em GTX 1050 física neste ambiente.

CP07 (confronto do demônio), Chromium 158/SwiftShader, seed 1050, perfil baixo, viewport 1280×720 (buffer adaptativo 568×319), 3 s de aquecimento + 15 s de amostra por versão. Uma execução por versão, sem GPU física:

| Métrica | CP17G | CP17H |
|---|---:|---:|
| Chamadas de desenho (máximo) | 52 | 50 |
| Triângulos (máximo) | 19.952 | 19.928 |
| Mediana FPS | 20 | 20 |
| p95 de frame (ms) | 83,3 | 66,7 |
| p99 de frame (ms) | 100,1 | 83,3 |
| Frames acima de 100 ms | 3 | 0 |
| Geometrias / texturas (máximo) | 39 / 13 | 39 / 13 |
| Programas (máximo) | 45 | 47 |
| Pré-aquecimento (ms) | 75,8 | 112,3 |
| Heap após coleta (bytes) | 13.160.916 | 13.281.700 |

Amostra curta e renderização em software: não determina FPS em hardware real nem comprova ausência de vazamentos. A compilação inicial custa mais (36,5 ms nesta amostra), dois programas extras são mantidos e os detalhes distantes aumentam a geometria por veículo. Em troca, o lote reduz chamadas de desenho no confronto e o shader é preparado antes da primeira caçada.

## Regressões e teste de repetição
- `npm run typecheck`, `npm run lint`, `npm test`: 268 testes em 55 arquivos, todos passaram.
- `npm run pages:prepare`: build e conferência dos 46 arquivos passaram.
- Chromium/SwiftShader: 5 E2E (GPS da Serra, central do bunker, duas regressões do Jim, shaders), mais 3 E2E (mira/recarga/esquiva, golpe corpo a corpo e repetição de portais), todos passaram.
- `CP17G_SOAK_MS=60000` no teste de interiores: 74 ciclos em 60,676 s; geometrias 36→37, texturas 10→10, programas 50→50, heap após coleta 12.620.096→13.949.384 bytes; sem erros de página/consolo, dentro dos limites do teste. Ainda não equivale a uma sessão de 30–60 minutos.
