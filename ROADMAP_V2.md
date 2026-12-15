# Sobrenatural • V2.0 em desenvolvimento

Base [e43ecfa](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/commit/e43ecfa). Os hashes abaixo são os commits remotos do [PR #5](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/5). Use o caminho relativo a src, salvo onde indicado. A matriz distingue as funcionalidades exercitadas das que ainda precisam de prova. Os números de desempenho são agregados. Não houve medição individual por commit.

|QA e estado|Problema e intervenção|Arquivos principais e commits|Verificação e evidência|Custo e pendências|
|---|---|---|---|---|
|01 Em validação|Separar diferenças de versão, falhas de carga e limitações locais|AUDITORIA_V2.md · 241fdfd|24/24 no Pages. Auditoria de imports e JSON|Sem efeito no jogo. Referência privada, colisões raras e teste prolongado pendentes|
|02 Em desenvolvimento|Foco de menu, vinheta e acesso a equipamento durante exploração|ui/campaign-style.css, core/exploration-mode.ts, index.html · 1efb142, 6e7d2e9, 4045376, 8959d3d|visual-shell testa foco, EMF, lanterna, inventário e resolução estreita|Composição CSS. Revisar navegação por controle e inventário visual|
|03 Em desenvolvimento|E antes girava a câmera. E e X acionam a opção destacada. Raios 2D para pistas, vestígios, dispositivo e vítima|ui/exploration-input.ts, core/exploration-mode.ts, core/investigation-mode.ts, core/hunt-mode.ts, hunts/encounter.ts, world/training-ground.ts, combat/targeting.ts · 4c6caa1|investigation coleta com E. blackwood entra com X. [Entrada](docs/visual/v2-entrada.webp)|Testa obstáculos próximos. Falta seleção direcional e oclusão universal, inclusive objetos verticais|
|04 Em desenvolvimento|Enquadramento e giro abrupto. Limitar câmera externa, deslocar ombro no interior, suavizar orientação e permitir K|characters/exploration.ts, characters/hunter-view.ts, core/exploration-mode.ts, ui/exploration-input.ts · e29853d, ce49773, 6cc1e23, 3219861|Exploração, travessia e [interior](docs/visual/v2-cabana.webp)|Um raio externo por quadro. Pendentes escadas, altura do solo, curvas de aceleração e inspeção de agachamento|
|05 Em desenvolvimento|Móveis eram volumes simples. Cama, sofá, mesa, livros, tapete, cortinas, vigas e janelas|world/blackwood/interior-view.ts · 253afc4, 2667c14|[Cabana](docs/visual/v2-cabana.webp), teste nas duas portas|Instâncias só no interior carregado. [Cozinhas, banheiro e divisória](docs/QA05-06.md). Rever proporções e desgaste externo|
|06 Em desenvolvimento|Detalhar postura, roupas e calçado da vítima|hunts/view.ts, characters/hunter-view.ts · 72dd990, ce49773|Compilação e regressão de caçadas. [Comparação da vítima e do mineiro](docs/visual/v2-resgate.webp)|Geometria partilhada. Modelos GLB licenciados, expressões, rig e transições pendentes|
|07 Em desenvolvimento|Contato sem expiração. Memória de 5 s, som atenuado, diferenciação de espécies|hunts/encounter.ts, hunts/view.ts, core/combat-mode.ts · 4ab786d, b015ae4|hunts e campaign cobrem confronto e pagamento. Sem prova individual de cada espécie|Percepção a 10 Hz. Faltam patrulha, busca, desvio de impasses, áudio de espécie e modelos próprios|
|08 Em desenvolvimento|Portas, armários e interruptores com retorno visual|world/blackwood/interior-access.ts, world/blackwood/interior-view.ts, core/exploration-mode.ts · ae9e481, 7a5785d|Rota Cabana alternou luz duas vezes e saiu pelos fundos|Modulação por material da sala. Gaveta, foto e [torneiras](docs/QA05-06.md). Faltam novos imóveis e luz por cômodo|
|09 Em desenvolvimento|Venezianas e ferragens variadas em fachadas baixas|world/blackwood/sector-view.ts · dbd37e9|Travessia regional. Falta comparar fachadas lateralmente|Detalhes em lotes de proximidade. Vegetação, terreno e variedade comercial pendentes|
|10 Em desenvolvimento|Ultra, 1,15× de escala, anisotropia até 16, 384 segmentos de chuva e alcance noturno de 265 m com céu limpo|performance/budgets.ts, ui/preferences.ts, ui/shell.ts, world/environment/visibility.ts, world/environment/weather-view.ts · dd8d42e|Ultra persistiu após recarga e aumentou o buffer. [Interior](docs/visual/v2-cabana.webp)|Maior custo opcional. Faltam PBR, mapas, sombras adaptativas, bloom e comparação de GPU|
|11 Em desenvolvimento|Sons de porta, coleta, EMF, passos e motor ligados às ações|ui/interface-sound.ts, core/exploration-mode.ts · a5dfc64, 48c7dd0|Regressão de comandos. Sem avaliação auditiva|Máximo de quatro vozes. Espaço 3D, clima, rádio, música e mixagem pendentes|
|12 Em desenvolvimento|Rever localização e ferramenta de pistas registradas|ui/investigation-hud.ts · 8bbe975|investigation e campaign exercitam leitura, contrato, vestígios e pagamento único|DOM no diário. Faltam consequências ampliadas para erro e ligação de todas as testemunhas|
|13 Em desenvolvimento|Lanterna direcional e inclinação do carro em curva|core/exploration-mode.ts · e756dc9, 6e7d2e9|vehicle e visual-shell. Falta prova visual do feixe em cada clima|SpotLight sem sombra quando acesa. Suspensão, impactos, equipamentos adicionais e animações pendentes|
|14 Em validação|Reconstruir setor após descarte na mesma coordenada e reduzir escritas no HUD|world/sector-stream.ts, world/blackwood/interior-access.ts, tests/integration/stream.test.ts · 85097aa, 68e7b7a|Teste de descarte passou. Ver métrica na auditoria|p95 acima da meta no software. Medir GPU, LRU, memória em travessia longa e custo de KTX2/Meshopt antes de adotar|
|15 Em validação|Cobrir atalhos, luz, procedência, navegadores e evidência visual|tests/e2e, tests/integration, playwright.config.ts, docs/visual · 6418dfa, 6cc1e23, 85483a0, d0cc4df|[Execução do PR](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/5/checks). [Comparativo](AUDITORIA_V2.md)|Sem carga adicional no jogo. Faltam ensaios de hardware e saves legados de usuários|
|16 Base integrada|Raven Falls e revisões anteriores|.github/workflows/ci-pages.yml, README.md, CHANGELOG.md, ROADMAP_V2.md|PR #5 integrado à main em ba9464d|Cada expansão posterior requer validação própria. Continua pendente o teste de desempenho no hardware alvo.|

## QA03, QA05, QA08, QA11 e QA12 · Foto Íris

[O negativo da colina](docs/QA-foto-iris.md) conecta a investigação da mina ao capítulo 6. O novo interior em Silent Creek inclui foco manual, descoberta de uma pista falsa, álbum reversível e decisão na igreja. A relação com Inês muda conforme a entrega. Ashfield aparece como pista para uma expansão futura.

## QA02, QA03, QA04, QA05, QA06, QA08, QA09 e QA12 · Raven Falls

[O trem das 2h17](docs/QA-raven-falls.md) conecta dois interiores com horários de atendimento, investigação de fichas e uma pista alternativa para o capítulo 5. A câmera usa os dois eixos, com retorno ao horizonte e teste da posição dos ecos na tela. Os três caçadores receberam joelhos articulados. Em **A voz sob os trilhos**, o jogador pode identificar o outro vestígio na Galeria do Eco. Nara e Ivo se revezam na mesa. A captura relativa do mouse permite giro contínuo a pé. O tronco acompanha a inclinação e a passada muda ao recuar e dar passos laterais. A medição local cobre um ponto do arquivo. QA14 e QA15 continuam em validação. O PR #5 integrou essa etapa à base.

## QA02, QA03, QA05, QA06, QA08, QA11 e QA12 · Silent Creek

[O nome no sino](docs/QA-silent-creek.md) amplia o capítulo 4 com uma testemunha, pistas nos interiores e uma alternativa de resolução confirmada no altar. O GPS acompanha os vestígios originais. A comparação no bar cobre apenas um interior. A medição na GTX 1050 continua pendente.

## QA02, QA03, QA04, QA05, QA06, QA08 e QA12 · Rua do Centro

[A última transmissão](docs/QA-radio.md) liga a rede, a investigação por sintonia, o GPS e uma escolha de reputação. As casas existentes receberam interiores com carregamento individual. O caso tem diálogos por escrito e feedback sonoro da sintonia. Faltam dublagem, animações faciais e medição em GPU física. QA16 continua bloqueado.

## QA02, QA03, QA06, QA08, QA12 e QA13 · Missões e viagem

[Guia e evidências](docs/QA-missoes.md) sobre as missões independentes, o boletim dentro da recepção, o guia de campo, a escolha da formação, a vida da equipe e o GPS. O posto tem abastecimento fracionado. Motel e pousada aceitam diária mesmo com a equipe saudável. A sessão continua usando a mesma campanha e o mesmo conjunto de setores. QA14 e QA15 continuam em validação.

## QA03, QA05, QA08 e QA12 · Cabana da Trilha

A [sequência de capturas](docs/visual/v2-gaveta.webp) mostra a gaveta aberta e os dois lados da foto. Em world/blackwood/interior-access.ts, a ação exige acesso pela frente, distância de até 1,48 m e passagem livre no plano. Em interior-view.ts, as peças móveis usam um lote instanciado adicional, restrito à cabana carregada. A gaveta fecha quando o interior é descarregado. A foto usa blackwood.webp sob demanda. A leitura pausa a simulação e mantém a investigação e os saves existentes.

O teste tests/e2e/blackwood.spec.ts percorreu a rota em Chromium local, verificou o carregamento da imagem, a anotação, a volta do foco, a coleta do recibo e a saída pelos fundos. O ganho ou custo em uma GTX 1050 continua sem medição.
