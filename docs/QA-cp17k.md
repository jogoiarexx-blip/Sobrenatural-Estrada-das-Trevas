# CP17K — O nome apagado

Os postos do Vale e da Ponte usam a planta do Posto Pinheiro e os mesmos preços, estoques e serviços de reparo e abastecimento. O estacionamento precisa estar ocupado pelo veículo da equipe. As bombas têm colisão e ficam recuadas em relação à rota indicada pelo GPS. As lojas e a prisão carregam seus interiores somente ao entrar.

A prisão tem 34 × 50 m, duas alas com dezesseis celas ao todo, bancos de visita, mesas, estantes e arquivo. O cenário usa a geometria compactada e o atlas compartilhado dos interiores. O corredor e as entradas das celas são percorríveis. A planta é gerada localmente.

O nome apagado é uma investigação paralela à história de Davi. Começa na lápide próxima à estrada no Cemitério da Colina, passa pelo livro no fundo da prisão e termina junto à vela na lápide oposta. O GPS indica a etapa. Cada ação valida etapa, ambiente e distância. A recompensa é um kit médico, entregue uma vez. Com a bolsa cheia, o jogador pode liberar espaço e tentar de novo. Saves anteriores começam sem o caso iniciado.

Os faróis acendem ao dirigir fora do período diurno ou sob névoa. No perfil baixo, dois fachos são calculados no shader do asfalto, sem iluminar objetos laterais. Nos demais perfis o carro reutiliza o foco dinâmico da lanterna para iluminar também a cena. A pé, a lanterna abre o foco nos cômodos e o fecha ao mirar. O lote de disparos e impactos usa até 24 instâncias da caixa existente e já está na cena quando compileAsync percorre os materiais com e sem luz. Movimento reduzido desativa as faíscas. Nenhum recurso de imagem ou dependência adicional.

## Verificação

Typecheck, lint, 275 testes em 57 arquivos, build e conferência de 46 arquivos Pages aprovados. O teste da malha viária identificou interferências de bomba e placa nos acessos. As bombas e a placa foram reposicionadas e a varredura dos eixos a cada 50 cm passou. Oito cenários Playwright aprovados em Chromium, incluindo os três locais, as duas ações no cemitério, combate, tempestade com embarque/desembarque e pré-aquecimento. Os cenários de missão usam saves de etapas distintas. A sequência completa com gravação e leitura a cada passo foi validada em integração.

CP12 em tempestade, Chromium 158/SwiftShader, perfil baixo, viewport 1280 × 720, aquecimento de 3 s e amostra de 30 s. Referência CP17J com buffer 506 × 284, p95/p99 de 33,4/50 ms, máxima de 57 chamadas, 11 texturas, 56 programas. Versão intermediária com foco dinâmico em todos os perfis registrou 50/66,6 ms. A medição inicial dos fachos no asfalto coincidiu com outros testes e registrou 50,1/100 ms. O teste cobre a saída de Blackwood, sem medir o interior da prisão ou uma sessão longa. GTX 1050 física e outras GPUs ainda pendentes.

Repetição isolada final com o mesmo buffer de 506 × 284 e mediana de 59,88 FPS em ambas as versões. O p95/p99 subiu para 50/66,6 ms. Pico de 83,4 ms, zero quadros acima de 100 ms, zero lacunas ou bloqueios de streaming, 56 chamadas máximas, 32.480 triângulos, 11 texturas, 58 programas e pré-aquecimento pronto em 67 ms. A regressão dos percentis merece nova medição em hardware físico. A amostra não demonstra ganho de desempenho.
