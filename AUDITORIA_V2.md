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
