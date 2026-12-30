# TDD — Arquitetura técnica

## Sam e Bob

Os caçadores procedurais compartilham uma geometria arredondada para o torso. Sam e Bob ganham um pivô por cotovelo; a arma acompanha o antebraço direito mantendo seu offset anterior na pose neutra. A camada de corrida se soma ao mixer e é removida antes do quadro seguinte, mantendo o estado de mira e o agachamento. A cabine continua usando sua pose dedicada.

## Animação do Jim

O tempo normalizado do clipe de caminhada controla a corrida com deslocamento de um quarto de ciclo. O pé esquerdo avança primeiro em ambos. O comprimento de duas passadas varia de 2,44 a 3,30 m conforme a velocidade. O ajuste vertical de 2 cm vale apenas para o clipe importado. O esqueleto continua sem mover a posição do jogador. Ao guardar a arma, seis articulações interpolam a partir da pose anterior por 200 ms. A esquiva mantém essa interpolação. As demais ações de combate e a entrada no carro a cancelam.

Na recarga, a arma se aproxima do peito e volta à inclinação da câmera se a mira continuar pressionada. A pose atual controla a visibilidade da arma inclusive ao sair do carro. Os tempos de combate permanecem inalterados.

Medição local da segunda etapa em Node 24, AMD EPYC 9V45, sem renderização. O último de quatro lotes de 30 repetições (60 quadros correndo, 30 mirando e 90 recarregando com passo de 1/60 s) passou de 12,6 para 13,0 µs por quadro. No teste com inclinação de +0,9 rad e mira mantida, o deslocamento da mão no primeiro quadro de esquiva caiu de 80 para cerca de 2 cm. O teste de regressão também cobre a mira baixa e o desembarque.

Em 20/12/2026 passaram typecheck, lint, 226 testes unitários e de integração, 11 cenários Chromium (Jim, combate e abertura) e a conferência local dos 45 arquivos da publicação. A verificação de joelhos mede os dois picos de flexão em vez de fixar um instante comum aos três caçadores.

Medição isolada em Node 24, AMD EPYC 9V45, sem renderização. Cada lote repetiu 30 vezes a sequência de 30 quadros em repouso, 54 andando, 60 correndo e 36 mirando com passo de 1/60 s. No último de quatro lotes, o custo médio por quadro passou de 10,1 para 10,7 µs. Uma amostra local não mede FPS nem desempenho em GPU ou celular.

### Golpe, deslocamento lateral e agachamento

A animação e a simulação usam o mesmo instante de contato, definido em `meleeImpact`. O golpe de 450 ms parte dos braços na pose anterior, arma a guarda nos primeiros 90 ms, atinge o alvo aos 190 ms e volta ao repouso. O tronco gira com o ombro direito e a mão esquerda permanece em guarda. A direção filtrada dos controles e a fase da caminhada orientam a abertura das pernas e a flexão dos joelhos. A esquiva conserva seu próprio movimento.

Medição local com o GLB, passo de 1/60 s e 100 quadros após estabilização. A separação lateral máxima entre os tornozelos a 2,04 m/s passou de 91 para 65 cm. A amplitude vertical da cabeça a 1,57 m/s agachado passou de cerca de 7 para 4 cm. Em Node 24 sobre AMD EPYC 9V45, o quarto lote de 40 sequências de 54 quadros laterais, 54 agachados e 27 de golpe passou de 9,94 para 11,15 µs por quadro. Essa medida isolada inclui atualização de matrizes e não mede renderização nem FPS em hardware real. Nenhum modelo ou textura adicional.

## Rede da serra

### Recuperação e streaming

CP17I: a fila mantém a janela de nove setores e o cache de quatro. A faixa crítica inclui a emenda de 18 m e o corredor projetado por 4 s de velocidade longitudinal (limitado a 128 m). Tarefas críticas mantêm a montagem; uma tarefa secundária pode ceder ao corredor ou à saída do interior. O índice de prédios por linha usa a mesma atribuição de centro das malhas anteriores. O jogo registra paradas do sedã por falta de setor, cancelamentos, reuso do cache e fila crítica.

CP17J: uniformes compartilhados de neblina baixa, umidade e cor de reflexo. A altura é calculada no vértice, inclusive com transformação de instâncias, e a opacidade adicional é combinada ao fog existente; shaders de atlas continuam compostos. A posição da luz direcional e a sombra de contato acompanham o clima; os efeitos externos são desativados em interiores. Sem cubemap, raymarch, textura nova ou mapa de sombra.

CP17H: cada criatura mantém um lote dinâmico de três instâncias (torso e braços), reduzido a uma fora do detalhe próximo. O sedã distante usa nove cuboides com cores por instância. A cadência visual de companheiros é reduzida a 15/8 Hz a partir de 12/28 m, com retorno imediato ao combate e sem alterar sua simulação.

CP17G: o renderer prepara as variantes com e sem lanterna e usa o grupo real do interior como alvo de compilação antes de inseri-lo na cena. O orçamento de espera é compartilhado entre variantes (5 s na abertura, 2,4 s no portal). Os setores externos permanecem montados para a saída, mas não são filtrados/desenhados enquanto a câmera está no espaço interno. [Medições](QA-cp17g.md).

CP17F: antes de liberar a campanha, o setor inicial é montado e a cena real é pré-compilada de forma assíncrona, com fallback e cancelamento. A escolha da fila prioriza a emenda de 18 m; quando a emenda está pronta, quadros acima de 40 ms limitam o trabalho secundário a 1 ms. O filtro de instâncias reutiliza o resultado apenas com frustum e observador idênticos. [Detalhes e medições](QA-cp17f.md).


A montagem de setores de Blackwood usa `prepare`, um gerador que cede entre prédios e lotes de instâncias. `SectorStream` só adiciona o grupo e libera movimento após concluir a tarefa. Mudanças de destino cancelam tarefas obsoletas e executam o descarte dos lotes parciais. A entrada da campanha aguarda o setor atual ficar pronto. Os 2 ms são um orçamento cooperativo: uma etapa individual e o envio posterior para a GPU ainda podem ultrapassá-lo.

Setores completos fora da janela ficam em cache LRU, separados da cena. O limite é de quatro setores e 16 MiB estimados de recursos exclusivos, o que ocorrer primeiro. A estimativa inclui buffers de instância e margem para objetos/filtros de CPU; não é uma leitura de VRAM. Materiais, geometrias e texturas compartilhados não são duplicados nem descartados na expulsão. Setores desejados são retirados do cache antes de reter os que saem, evitando expulsar o próprio destino na inversão do trajeto. O encerramento da cena libera tarefas, ativos e cache.

CP17V define perfis estáveis por posição na lista de moradores e veículos. A malha instanciada de rua reserva dezesseis peças por entidade. Os acessórios detalhados usam a faixa de proximidade existente, com entrada a 30 m e saída a 36 m. As janelas reutilizam as instâncias dos setores.

CP17W reutiliza a caixa, o plano e a textura radial da cena. Um lote de doze peças e um halo acrescentam até duas chamadas de desenho durante a aparição. A chave da noite muda às 20h e a máscara de locais vistos dura apenas na sessão.

CP17U seleciona no máximo uma face de construção opaca por setor. A caixa de cada instância de vegetação só é descartada quando inteiramente atrás da face e dentro do cone de oclusão. Instâncias da mesma árvore nos dois níveis de detalhe usam limites comuns e histerese de 43 a 49 metros. Ver [verificação](QA-cp17u.md).

CP17T inicia módulo e manifestos no mesmo lançamento. A tentativa controla o cancelamento das requisições. A geometria plana completa de cada halo estático entra no filtro de instâncias, preservando a ordem de transparência e o lote original para a volta da câmera. O asfalto mantém um único programa para pista seca ou molhada e faróis ligados ou apagados.

CP17R: o status e a recuperação ficam em um painel responsivo único. Uma perda de contexto durante a abertura não libera os controles como se a cena estivesse pronta. A instrumentação opt-in mantém as 24 ocorrências de intervalo acima de 50 ms mais recentes, correlacionando cada intervalo com os tempos de CPU do quadro anterior. A amostragem não altera simulação, LOD ou escala e não atribui o tempo restante à GPU.

Cada tentativa de inicialização tem um AbortController próprio. Falhas liberam recursos já registrados, listeners e observadores da tentativa. O shell só marca a sessão como iniciada depois de a promessa resolver. A mensagem de erro oferece nova tentativa no mesmo perfil ou retorno ao menu. A ausência de WebGL2 continua sendo um requisito explícito, sem simular uma campanha funcional.

Em dispositivos de ponteiro grosso, os controles de toque alimentam o mesmo snapshot de movimento e combate e os mesmos handlers das ações de teclado. Cada dedo tem uma captura independente. Cancelamento, perda de foco, abertura de diálogos e descarte zeram botões e movimento. O joystick controla aceleração/ré e direção ao embarcar; a interface mantém apenas as ações relevantes ao carro e reposiciona o painel para preservar sua leitura.

O limite leste jogável passa de x = 61 para x = 146. A via usa os segmentos de `highlands.ts` no grafo do GPS, na reserva de terreno e na pavimentação por setor. Cada trecho é recortado em z e recebe rotação conforme a inclinação do eixo. A margem leste usa uma semente própria e as geometrias e materiais já carregados. Edifícios, bombas e margens têm colisões estáticas. O acesso do bunker sai do km local 0,426 da Rodovia 17 e termina em x = −45, z = −426. O interior e as chaves de gravação permanecem os mesmos.

Este documento reúne a arquitetura proposta e as decisões implementadas por checkpoint. Base: [GDD](GDD.md). Referências: [PERFORMANCE](PERFORMANCE.md), [ASSETS](ASSETS.md), [TESTING](TESTING.md).

## V2 · Jim articulado

O módulo assíncrono `jim-model.ts` carrega o GLB e os mapas do catálogo com caminhos relativos ao site. O controle do personagem continua em `Exploration`. Os pivôs do caçador fornecem as poses que o adaptador transfere aos eixos de repouso do rig. A corrida usa o clipe do FBX, com a oscilação local da pelve. A posição de jogo depende do movimento e das colisões.

CP17S: o mapa ORM opaco é convertido em RG8 linear durante o carregamento. G/B da origem tornam-se R/G sem mudar dimensão, orientação, resolução ou filtragem; o shader de Jim lê a amostra uma vez para os dois fatores. Falha da extração mantém RGBA e o shader padrão. O cálculo da cadeia completa de mips é uma estimativa de armazenamento, não a leitura total de VRAM.

Cada cena usa um único esqueleto para Jim. O banco recebe a mesma figura ao embarcar. A mão do motorista acompanha a posição do volante por cinemática inversa. O índice de distância reutiliza os vértices e pesos do modelo principal. Cancelar a cena interrompe a carga e libera as texturas, o esqueleto e as geometrias próprias. [Origem, limites e testes](QA-jim.md).

## V2 · Abertura e transição

A camada de apresentação em `src/ui/shell.ts` inicializa o arquivo de campanha em modo de leitura. O módulo dinâmico `src/road/sequence.ts` usa uma cena independente, a geometria compartilhada do sedã, as poses de `createRiders`, o horizonte e a chuva do jogo. O mundo aberto só é importado ao iniciar a partida. A interface permanece bloqueada até a campanha ser lida e o primeiro quadro ser enviado ao renderizador. A trilha e os efeitos contínuos usam o mesmo reprodutor e o mesmo contexto de áudio da campanha. Ao sair, o módulo cancela o quadro e os temporizadores da viagem, encerra os efeitos, solta os recursos exclusivos e remove o canvas.

O [Modo Viagem](QA-viagem.md) pertence ao módulo da sequência. O controle em `src/road/tour.ts` pede um novo enquadramento ao diretor existente. Uma câmera fixa suspende a troca de planos e de motorista. Ao voltar ao automático o diretor revê a proximidade do túnel. A foto pede um desenho no mesmo WebGL e chama `toBlob` logo após o desenho, sem manter o buffer entre quadros. Só o retrovisor usa uma cópia 2D temporária para inverter a imagem.

O observador de diálogos força um quadro legível e suspende a animação até fechar o último painel. A volta zera a referência do relógio, inclusive depois de ocultar a aba. O controle é consultado na primeira apresentação e ao conectar. Só permanece em leitura por quadro enquanto o menu está ativo, visível e há controle disponível.

O cenário usa 11 trechos de 48 m. Posição, tangente e rampa derivam da distância na pista. As extremidades compartilham amostras da mesma função. Uma fila circular reaproveita as malhas, com instâncias para árvores, postes, montanhas, construções e lâmpadas. O asfalto usa uma textura local, luzes calculadas no material e reflexos aproximados. O plano do retrovisor inverte a vista interna para trás. A sombra de contato troca de resolução conforme o perfil. Não há captura de vídeo ou segunda câmera renderizada por quadro.

`src/save/road-snapshot.ts` grava um complemento opcional em `localStorage` por perfil e semente. A cada dez segundos de simulação, ao sair ou ocultar a aba, atualiza a duração e tenta registrar uma posição externa segura. Valida grupo, assentos, vida, coordenadas, limites e colisões antes da restauração. A leitura da campanha em IndexedDB preserva o esquema 3 e as cópias de recuperação. O registro complementar pode ser ignorado se estiver corrompido ou indisponível. A entrada técnica direta mantém o ponto inicial de Blackwood para testes e links anteriores.

No jogo, o plano de corte da câmera é atualizado depois da posição e da atmosfera. Os lotes estáticos elegíveis mantêm as matrizes e cores originais para recompor as instâncias em ordem quando a câmera gira. O teste usa o volume de cada instância, incluindo objetos parcialmente visíveis. Lâmpadas mutáveis e lotes transparentes ficam fora dessa compactação. Trânsito e pedestres continuam simulados. A filtragem modifica apenas o desenho.

## Stack e limites

Three.js + TypeScript em modo strict, Vite, WebGL2 como alvo inicial. Fixar versões compatíveis e lockfile no CP00; WebGPU e multiplayer são opcionais futuros. Avaliar biblioteca de física leve (por exemplo Rapier WASM) em spike com colisões e veículos; escolher somente após medir custo de download, CPU e integração. Nenhum backend obrigatório para campanha. GitHub Pages serve arquivos compilados; configurar base relativa ou subcaminho correto, assets via URL resolvida e fallback de rotas por hash quando necessário.

## Organização

```text
src/
  core/         # bootstrap, relógio, eventos, serviços
  world/        # setores, streaming, entidades, clima, navegação
  characters/   # controle, troca, inventário, animações
  vehicles/     # física, assentos, combustível, porta-malas
  ai/           # percepção, decisões, navegação, companheiros
  combat/       # dano, equipamentos, efeitos, cobertura
  investigation/# pistas, diário, hipóteses, validação
  missions/     # diretor, estados, persistência, campanha
  economy/      # carteira, transações, lojas, propriedades
  progression/  # XP, domínio, perks, reputação
  audio/        # buses, vozes, prioridades
  ui/           # HUD, menus, input, acessibilidade
  save/         # schema, migrações, recuperação
  performance/  # métricas, qualidade, budgets
  data/         # definições tipadas e loaders
public/assets/  # recursos de runtime otimizados
 tests/         # unit, integration, e2e, fixtures
```

O núcleo compõe serviços; sistemas recebem interfaces por injeção explícita. Dados de gameplay não dependem de objetos Three.js. UI lê snapshots e envia comandos; não altera saldo ou HP diretamente. Evitar dependências circulares; eventos tipados e IDs estáveis, não referências de meshes para persistência.

## Loop e sincronização

Simulação física fixa a 30 Hz inicialmente (avaliar 60 Hz para estabilidade do veículo), renderização por requestAnimationFrame com interpolação. Limitar passos de recuperação a 4 e clamp de delta após aba em segundo plano. Pausar single-player ao perder foco por padrão; nenhum acúmulo de XP offline. IA próxima com decisões escalonadas; colisões críticas continuam no tick de física. Simulação regional em eventos/intervalos, sem entidades 3D remotas. Workers podem decodificar dados ou calcular navegação; usar mensagens versionadas, transferíveis e cancelamento, sem bloquear thread principal.

## Contratos de dados mínimos

| Entidade | Campos e invariantes |
|---|---|
| CharacterState | id jim/sam/bob, level, xp, skillXP, hp, stamina, status, inventoryId, position, vehicleSeat; exatamente um controlador ativo |
| PartyState | activeId, sharedWalletCents, discoveredLore, propertyIds, vehicleIds; carteira inteira não negativa |
| VehicleState | id, transform, fuel, integrity, upgradeIds, trunkInventoryId, seats; assentos exclusivos |
| MonsterDef | id, species, tier, maxHP, resistances, evidenceIds, counterTags, behaviors, rewardRange |
| CaseDef | id, seed, region, species, graph, difficulty, clues, deadlines, payout, resolutionVariants |
| CaseState | id, status, foundClues, unlockedNodes, consequences, settlementId; recompensa uma vez |
| SectorDef | id, bounds, neighbors, spawnAnchors, nav, assetRefs, interiorLinks |
| ItemDef | id, category, tags, stackMax, priceCents, modifiers, assetId |
| SaveEnvelope | schemaVersion, gameVersion, timestamp, slotId, payload, integrityHash |

Usar schemas validados em runtime e IDs estáveis, com referências verificadas na inicialização/testes. Serialização JSON de estados puros, não de geometrias. Seed registrada para geração procedural; substreams separados para casos e clima para não alterar missões por efeitos visuais.

## Diretor de casos

Pipeline: selecionar região e ameaça → escolher template compatível → reservar âncoras e NPCs → instanciar grafo de pistas → validar alcançabilidade, recursos e solução → publicar rumor. Estados: rumor, disponível, aceito, investigando, identificado, preparado, confronto, resolvido/falhou/expirou. Permitir confronto antecipado sem bloquear progresso; não exigir uma pista perdida sem alternativa. Ações finais são idempotentes. Suspender escalada letal de casos ativos durante pausas; prazos de jogo explícitos. Casos concorrentes não podem reservar o mesmo NPC/âncora incompatível.

## IA e combate

Companheiros usam máquina de estados (seguir, investigar, combater, proteger, reagrupar, socorrer, embarcar). Priorizar resgate e perigo imediato; ordens canceláveis, cooldown e watchdog de navegação. Não gastar consumível raro sem permissão configurável. Embarque reserva assento e porta; fallback para reagrupar fora da visão quando preso, jamais teleportar durante confronto visível. Troca de protagonista transfere input/câmera, preserva HP e efeitos e não concede invulnerabilidade.

Monstros: percepção por visão, som e sinais de investigação; comportamento por espécie, fuga e fraquezas. Dano usa eventos tipados, resistências e condição de finalização; não confundir zerar HP com resolver possessão ou purificação. Tabela de balanceamento em BALANCE.

## Streaming e recursos

Setores de 128 m como ponto inicial; manifestos por cidade. Carregamento assíncrono com prioridade, cancelamento e estado loading/ready/failed. Nunca liberar colisão do caminho atual antes de o próximo setor estar pronto. Interiores em cenas isoladas, com entrada/saída e fallback. Cache de recursos por ID e contagem de referências; dispose ao remover último usuário, incluindo texturas e geometria quando não compartilhadas. Em pressão de memória, expulsar LRU não fixados; conservar grupo, setor atual e vizinhos críticos. Ver PERFORMANCE para budgets.

## Persistência

IndexedDB com transação atômica; manter save anterior e slot de backup. Autosave em conclusão de missão, compra, entrada segura e intervalos de exploração; não salvar durante transição inconsistente. Validar checksum para corrupção acidental (não segurança), versões e invariantes; migrações sequenciais testadas. Exportação/importação JSON com limite de tamanho e validação; nunca executar código do save. Se quota falhar, manter backup e avisar. Restaurar grafo de missões, reservas e carteira conjuntamente. Configurações separadas do progresso.

## Praça do Turno

O setor de Raven Falls reaproveita um quarteirão, o atlas de letreiros e os lotes de fachadas. A definição dos dois balcões e do receptor em `region/square.ts` orienta colisão, interação e visual. As rotinas usam o relógio regional e o estado de evacuação. A aparição usa um lote próprio apenas nas proximidades, à noite e durante a investigação. Ao sair, libera instâncias e material e mantém a caixa compartilhada.

O campo opcional `frequency` registra recibo (1), anotação (2), ambos (3) ou conclusão (7). O carregamento exige `shaft === 'safe'` e confere a soma de integridade. Perfis anteriores continuam válidos. A transição confere tempo, proximidade e, para transmitir, horário noturno, ambas as pistas e a frequência derivada da semente. O visor não altera o gerador de contratos. [Verificação](QA-praca-do-turno.md).

## Poço Nove

O acesso à galeria mantém a porta externa e alterna a planta ativa ao viajar. A equipe presente muda de piso em conjunto. O embarque redefine posição anterior, orientação e entrada de movimento. A malha da galeria é liberada na descida e reconstruída na volta com o mesmo atlas. A sala inferior só cria seus três lotes quando aparece na câmera. A saída descarta os materiais e buffers locais e mantém a caixa compartilhada.

Em `src/mine/shaft.ts`, a simulação fixa congela a posição de cada alvo no aviso. O impacto usa o ponto atual do caçador. A transação exige uma origem junto à corrente correta e uma posição livre fora do golpe. Os ataques espontâneos não rompem as correntes. O controle em `src/core/shaft-mode.ts` separa o tempo de recuperação das animações e bloqueia ações duplicadas durante a gravação.

O campo opcional `shaft` do esquema 3 exige `circuit = 7`. A soma `shaftHash` inclui o resumo do perfil, o circuito e a etapa. As etapas lara ou davi registram o primeiro resgate, pair registra os dois, west ou east identificam a corrente quebrada, drained registra a drenagem e safe registra a evacuação. Perfis anteriores funcionam sem o campo. O jogo salva as etapas e não retoma uma onda em curso.

## Galeria do Eco e circuitos

A extensão de 30 m entra após a validação do salão de `galeria`. A posição da porta e os pontos locais da investigação original são preservados. A câmera usa as paredes e a navegação considera também os armários. Os elementos estáticos entram nos lotes do interior. Um lote adicional compartilha a geometria de caixa entre as criaturas e os indicadores. A malha fixa da galeria usa coordenadas relativas ao centro em milímetros (Int16), cores lineares normalizadas em Uint16 e UV em meia precisão. A escala e a origem do objeto repõem as coordenadas locais. A malha continua usando a mesma densidade de textura das salas empacotadas. As demais salas conservam a precisão anterior. As instâncias das criaturas só são regravadas quando a pose, a preferência de movimento ou o circuito mudam. A saída da galeria descarta o lote e seu material.

`src/mine/pursuit.ts` calcula o cone da lanterna com o deslocamento lateral do ombro, inclinação vertical e barreiras do cenário. O Cego memoriza a última posição audível durante dois segundos. Os temporizadores avançam na simulação. `src/core/depth-mode.ts` coordena avisos, dano e controles contextuais.

O campo opcional `circuit` do esquema 3 usa os bits 1 (âmbar), 2 (azul) e 4 (geral). Aceita 1, 2, 3 e 7 com `circuitHash` associado à integridade da campanha. Perfis antigos começam sem o campo. O redutor exige sala, alcance e posição transitável e recusa repetições. O progresso persiste a cada acionamento. As posições e os tempos das criaturas são transitórios.

## Leitura EMF

O campo opcional `echo` usa os bits 1 para a estação, 2 para o arquivo e 4 para a resposta na galeria. Apenas 1, 2, 3 e 7 são válidos. A ausência do campo significa caso aberto sem pistas. O envelope v3 mantém o checksum da campanha base e inclui `echoHash` separado quando necessário. A ação valida posição, local, progresso e resposta recalculada a partir da semente. A integração com o capítulo 5 usa a mesma evidência da folha de ponto, sem duplicar uma pista já conhecida.

O medidor consome o sinal existente do motel. Para as leituras externas, o cliente verifica se o setor está pronto e se o caminho está livre antes de apresentar o sinal e ao abrir o painel. Uma instância de desenho em lote e um halo compartilham a geometria e a textura da cena. A visão é criada apenas na aproximação. A simulação para durante a leitura. O áudio da sequência é cancelado ao sair ou gravar. O HUD respeita a seleção de ferramenta, os interiores, o veículo e o combate.

## Fotografia de campo

O HUD consulta a caçada ativa e testa o rastro de índice zero contra o cenário e o sedã. Ao abrir o diálogo, a simulação para. A cena oculta os marcadores, aponta a câmera a partir do jogador e copia o quadro imediatamente depois de renderizar. O Canvas 2D combina o quadro com uma figura procedural por espécie. A nitidez varia com um filtro CSS sobre a mesma imagem até o fechamento, sem renderizar o mundo novamente a cada ajuste.

Uma interpretação válida passa pelas ações de evidência existentes. Somente após a confirmação da campanha, o álbum tenta gravar um JPEG de 360 × 216 no armazenamento local, com até 85 mil caracteres por imagem. Há uma chave por perfil e espécie fixa e uma para o contrato mais recente fotografado. A exibição requer a pista registrada, a mesma semente e o mesmo identificador de caso. A imagem é opcional e fica fora do save exportado. Uma falha de quota preserva o registro textual. A versão da campanha permanece compatível.

## Build e observabilidade

Scripts previstos: dev, build, preview, typecheck, test, test:e2e, lint e perf:report. CI: instalação pelo lockfile, typecheck, testes, build e smoke de base path. Capturar logs de falha de assets e contadores de setores, entidades, draw calls, triângulos, tempos de CPU e heap quando disponível. Não coletar dados pessoais. Testar contexto WebGL perdido/restaurado e fallback de qualidade; mensagem clara para hardware incompatível. Multiplayer futuro exige arquitetura de autoridade, sincronização e segurança próprias; não prometer P2P automático.

### Visibilidade lateral da serra

Com o mapa mais largo, duas árvores do mesmo setor podem ficar a mais de 150 m uma da outra. O filtro de instâncias usa a distância da câmera à caixa da copa em x e z. A copa detalhada cede lugar à simplificada acima de 49 m e volta a 43 m. As duas usam os mesmos limites para evitar lacunas. Os acabamentos pequenos de fachada alternam a 49 e 55 m. Faixas longas, paredes, sinalização, colisões e navegação continuam independentes dessa seleção.

CP17X usa um lote instanciado de 16 peças e o halo radial compartilhado. O grupo oculto fora da perseguição adiciona até duas chamadas de desenho quando visível. A simulação usa o relógio e os setores ativos, sem incluir o espectro no tráfego físico. A interferência é sintetizada pelo sistema de efeitos.
