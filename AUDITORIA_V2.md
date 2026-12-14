# Auditoria V2 • 12/12/2026

Base e43ecfa, 216 arquivos versionados. O histórico inclui CP00–16.5, RV01 e interações do PR #4. Todas as referências remotas buscadas são ancestrais da main. Nenhum marcador de conflito em src/tests. A listagem de PRs pelo conector veio vazia, embora o histórico confirme #3 e #4. Comparação SHA-256 por GET em 24/24 arquivos de dist, incluindo HTML, módulos e assets. Sem divergência no Pages. Referência privada pendente por autenticação. Não há base para atribuir diferenças atuais ao Vite.

A entrada main.ts instancia shell e start-scene sob demanda. exploration-mode liga simulação, câmera, veículo, interiores, investigação e HUD. O mundo usa setores, lotes e atlas. As gravações de campanha e diário têm ciclos distintos. Preservar seus esquemas. A suíte da base passou em [Actions](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/actions/runs/48972633326).

|Gravidade|Evidência na base e causa|Tratamento e acompanhamento|
|---|---|---|
|Alta|exploration-mode escolhe o primeiro botão disponível no DOM. KeyE já gira a câmera em exploration-input.|Separar comandos e restringir coleta com oclusão. QA03–04.|
|Alta|Câmera externa a distância fixa pode atravessar fachadas. Interior usa apenas limites da sala.|Limitar o braço por interseção com construções. QA04.|
|Média|interior-view representa cada móvel por um bloco. Planta da cabana 10 × 9 para exterior 14 × 12.|Detalhar por função dentro das colisões existentes. QA05 e QA08.|
|Média|hunts/view compartilha máscara entre espécies. encounter guarda contato sem expiração.|Diferenciar anatomia e limitar memória. QA07.|
|Média|interface-sound só sintetiza tom de clique. Perfis terminam em Alta.|QA10–11. Medir custo dos efeitos.|
|Alta|SwiftShader, Chromium, 1280 × 720, baixa, seed 1050, origem (0,8), janela de 6 s após 1,2 s. 197 intervalos rAF, p95 50,1 ms, 80 chamadas e 17.936 triângulos. Heap arredondado 12,7 MB nas duas leituras.|Acima do orçamento de 33,3 ms. Amostra curta não permite excluir vazamento. Repetir na GPU alvo e durante travessias.|
|Pendente|Sem exceções ou HTTP ≥400 na inicialização local observada. O teste não cobre toda combinação de botões, colisões, saves antigos e missões.|Acompanhar suíte, perfis de memória, Firefox, Edge e inspeção manual.|

Este levantamento é parcial. O quadro de execução em ROADMAP_V2.md registra as correções verificadas.

## Comparação com a candidata

As imagens usam a mesma rota pelo motel e posto, Jim a pé, Sam no carro, seed 1050 e uma janela de 1280 × 720. Na primeira metade está a main e na segunda, a candidata 2667c14. As imagens foram reduzidas e codificadas em WebP para documentação. Há pequena variação de posição na abordagem, pois o deslocamento é feito pelo teclado.

![Varanda e indicação de ação, antes e depois](docs/visual/v2-entrada.webp)

![Cabana às 18h42 com chuva, antes e depois](docs/visual/v2-cabana.webp)

A câmera próxima à parede ocultava a sala com o corpo de Jim. O deslocamento de ombro e a mira à frente permitem ver cama, livros, janela e armário. O teste acionou o interruptor duas vezes e saiu pela porta dos fundos. A pista de recibo continua usando o diário já existente.

|Origem, 6 segundos|Intervalos rAF|p95|Heap inicial e final aproximados|Chamadas|Triângulos|
|---|---:|---:|---:|---:|---:|
|e43ecfa|197|50,1 ms|12,7 / 12,7 MB|80|17.936|
|68e7b7a|214|50,1 ms|11,2 / 11,2 MB|80|17.936|

Chromium com SwiftShader, 1280 × 720, perfil baixo, movimento reduzido, seed 1050, início da rodovia, sem deslocamento, 1,2 s de aquecimento. O contador é de intervalos de animação do navegador. Uma janela por versão e memória arredondada de performance.memory não medem retenção de GPU, nem sustentam conclusão de ganho ou ausência de vazamento. O chunk de cena continua acima do aviso de 500 kB do Vite.

## Verificações

- Varredura de 219 arquivos antes dos anexos da auditoria, sem duplicata binária exata. Os 416 imports relativos encontrados em src resolvem no disco. JSONs válidos, 175 IDs únicos em index.html e três entradas do catálogo com bytes e SHA-256 corretos. Duplicação lógica e sobreposição de seletores ainda exigem revisão.
- npm run typecheck, npm run lint, npm test (113 em 23 arquivos), npm run build e git diff --check passaram na candidata. O esquema de salvamento permaneceu compatível por construção. O perfil Ultra usa a mesma chave de preferências. Os testes de campanha e diário exercitam recarga, recuperação de cópia e pagamento único.
- Primeira rodada local em versão intermediária, 46 de 47 testes. O deslocamento ao motel na tempestade excedeu 16 s durante capturas paralelas. Reexecução isolada na candidata aprovada em 25,2 s para o cenário inteiro. Não foi aumentado o limite do teste. A causa precisa do atraso permanece indeterminada.
- A primeira versão da roda processava o fechamento assíncrono e perdia a seleção ao reabrir rapidamente. Correção em 4045376. A nova execução de roda e Ultra passou em 9,5 s.
- Firefox 159 local abriu o menu e as configurações, mas a sessão sem tela não iniciou WebGL2. Chrome e Edge locais falharam na criação de socket antes de abrir a página. A matriz do PR usa tela virtual e renderização por software. Os três testes por navegador cobrem subcaminho e assets da cena técnica, menu e pausa, roda e inventário.
- [Primeira matriz](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/actions/runs/48976449262) com três sucessos no Firefox e dois em cada um dos demais navegadores. Em Chrome e Edge, abrir e fechar a roda antes do próximo ciclo do HUD fazia o inventário herdar o estado desabilitado. O commit 8959d3d verifica a campanha diretamente e direciona o foco ao inventário. Consultar a [última validação](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/5/checks) para o resultado após a correção.
