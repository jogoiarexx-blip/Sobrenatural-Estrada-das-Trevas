# CHANGELOG — Sobrenatural: Estradas das Trevas

## V2.0 em desenvolvimento

- CP17X adiciona uma perseguição noturna em dois trechos da rodovia. A velocidade decide se o espectro ultrapassa o carro ou perde o sinal.
- CP17W inclui três encontros noturnos com uma viajante espectral, sussurro direcional, halo e reações da equipe.
- CP17V varia silhuetas dos carros, roupas, acessórios e pausas dos moradores e cores das janelas residenciais. Pedestres comuns andam mais rápido na chuva e guardam o guarda-chuva para fugir.
- CP17U agrupa copas de Blackwood, inclui lotes pequenos no filtro de câmera e testa oclusão da vegetação por fachadas.
- CP17T carrega os manifestos em paralelo com o módulo 3D, filtra os halos estáticos dos postes e evita calcular reflexos em pista seca e fachos desligados.
- CP17S armazena os dois canais úteis do mapa ORM de Jim em RG8, preserva os mapas em 2K e o fallback RGBA, registra a memória estimada e divide o percurso longo do teste do bunker em trechos verificáveis.
- CP17R organiza a recuperação de abertura, detecta perda de contexto durante a inicialização e inclui diagnóstico opt-in dos quadros lentos e verificações de desempenho no CI.
- CP17Q adiciona um histórico de 12 falas, legendas maiores com tempo de leitura dobrado, mira de alto contraste e velocidade independente da câmera livre.
- CP17P adiciona A última carta, duas pistas na prisão e diálogos de Mara e Inês. A ação contextual também funciona nas lápides e no livro de detentos.
- CP17O suaviza a direção, antecipa setores ao acelerar e evita recompor matrizes inalteradas do tráfego e dos moradores.
- CP17N corrige contatos assistidos, sincroniza golpes e clarões e melhora a seleção de alvos pelos companheiros.
- CP17M unifica os ajustes de resolução e registra quadros lentos próximos a mudanças do buffer ou à montagem de setores.

- CP17L reduz testes de visibilidade, conserva as transformações dos setores estáticos e evita reenvios de posições e cores idênticas no trânsito.

- CP17K acrescenta dois postos com lojas, a Prisão do Desfiladeiro, o caso persistente O nome apagado, faróis automáticos, lanterna com foco variável e efeitos de combate em lote.

- CP17J: neblina baixa nas superfícies externas, estrelas procedurais, luz direcional adaptada ao anoitecer e à noite, reflexo analítico dependente do clima e brilho do asfalto molhado. Uniformes compartilhados e reinício dos efeitos externos ao entrar em cômodos. Sem novas texturas ou passes.

- CP17I: corredor de prefetch proporcional à velocidade, montagem de prédios indexada por setor e interrupção seletiva de tarefas secundárias. Interior preserva a saída sem montar setores de fundo. Diagnóstico de paradas por streaming, cache e fila urgente; a chave geral da galeria aguarda a gravação concorrente.

- CP17H: lote instanciado para corpo e braços de criaturas, preparação antecipada dos materiais, LOD de veículos com vidros e rodas em um lote e cadência visual dos companheiros conforme a distância. Espera explícita pela liberação dos controles nos testes de viagem e bunker.

- CP17G: variantes de iluminação pré-aquecidas no início e na entrada de interiores, setores externos ocultos sem perder o streaming de saída, sombra de contato adaptada à luz ambiente e medição de travadas sem contar pausas de diálogos.

- CP17F: reação dos moradores ao perigo, silhuetas distantes, prioridade nas emendas, pré-aquecimento de shaders e contadores de recursos e travadas.

- CP17E: passadas de criaturas sincronizadas à locomoção, desvios locais em perseguições comuns, atualização parcial do lote instanciado e retomada contínua das rondas da praça.

- CP17D: defesa tática dos companheiros, esquiva de áreas anunciadas, flancos que evitam perigo, divisão de impactos físicos e reação limitada de criaturas a disparos de apoio.

- CP17C: ordens de investigação e cobertura, com registro de vestígios pelo parceiro, munição individual, animações de apoio, validação de linha de visão e preservação dos rituais. Ajuste de concorrência nas gravações do Poço Nove e na recuperação do menu.

- CP17B: aprimoramento procedural de Sam e Bob, com torso arredondado compartilhado, acessórios e rosto detalhados, antebraços articulados e oscilação de corrida diferenciada.

- CP17A: controles por toque divididos em três grupos, barra inferior reservada e equipe separada do objetivo. Atalhos de missão adaptados ao toque, rádio e eventos acessíveis no carro. Jim começa com os braços baixados mesmo antes do primeiro quadro.

- O golpe do Jim acompanha o impacto aos 190 ms. Passos laterais alternam o pé de apoio e a caminhada agachada reduz o balanço vertical. Sem mudanças de dano, alcance, velocidade ou gasto de energia.

- Jim mantém a empunhadura durante a recarga, volta à mira sem saltos e baixa os braços ao esquivar. Ao desembarcar, a arma da pose anterior permanece guardada.

- Jim sincroniza os pés nas mudanças de ritmo, aproxima as botas do chão no apoio, transfere o peso em repouso e separa o movimento dos braços da corrida ao mirar. O modelo e as texturas permanecem os mesmos.

- [Correções da auditoria](docs/QA-auditoria.md): recuperação de falhas de inicialização, cancelamento de tentativas e descarte de recursos; montagem incremental de setores com publicação apenas após conclusão; cache LRU limitado; controles por toque para exploração, direção e combate, com liberação segura ao cancelar ou pausar.

- A [Estrada da Serra](docs/QA-serra.md) conecta três bairros novos com seis acessos, a Ponte Alta, postos, placas, GPS e minimapa. O Bunker dos Caçadores foi transferido para o fim do Ramal da Vigília e os diálogos agora orientam o percurso.

- [Jim articulado](docs/QA-jim.md) recebe a malha e a corrida do arquivo Meshy. A caminhada e as ações de combate usam o novo esqueleto. O mesmo personagem ocupa o banco escolhido e acompanha o giro do volante. As texturas em 2K usam WebP sem perdas. O visual anterior continua disponível em caso de falha de carregamento.

- A preparação do Pages remove os pacotes antigos de training-car gerados pelo Vite quando o nome muda.

- [Raven Falls Viva](docs/QA-praca-do-turno.md) transforma a praça ao lado da estação em um ponto de encontro. Bia e Otávio trabalham por turnos. Lara e Davi voltam à superfície após o resgate e dão pistas para identificar uma voz na rádio AM. A solução muda os diálogos e encerra a aparição.

- [Poço Nove](docs/QA-poco-nove.md) abre o piso inundado de Raven Falls. O elevador leva a equipe até dois sobreviventes. O Afogado tem duas fases e uma fraqueza ligada ao som das correntes. Cada resgate e cada corrente rompida ficam salvos.

- Em [Abaixo da linha](docs/QA-abaixo-da-linha.md), a Galeria do Eco ganha dois túneis conectados. A Sombra recua diante da lanterna e o Cego segue o último ruído. A campanha guarda cada circuito religado. A chave geral restaura a luz e encerra as perseguições.

- Em [O último apito](docs/QA-ultimo-apito.md), o detector EMF indica intensidade, direção e distância até os ecos de Raven Falls. As leituras ficam na campanha. A resposta ao mineiro identifica a folha de ponto do capítulo 5 e mantém o resgate no pátio. O medidor também acompanha a pista do Motel Alvorada.

- A [Câmera de campo](docs/QA-camera-de-campo.md) revela cinco negativos nas caçadas e nos contratos. A interpretação correta registra o rastro principal e anexa a imagem ao diário. A busca por uma segunda fonte e a coleta presencial com **B** continuam disponíveis.
- O HUD de combate evita substituir textos, barras e estados de controles que permanecem iguais.
- O [Modo Viagem](docs/QA-viagem.md) permite manter a câmera escolhida, pausar a cena e baixar uma foto da estrada sem interface. A abertura deixa de renderizar continuamente sob os diálogos. O menu lê o controle conectado a cada quadro e libera a leitura na campanha.
- A [abertura da Rodovia 17](docs/QA-abertura.md) usa o sedã e os ocupantes em uma estrada 3D contínua. O menu acompanha a temporada, exibe os dados do perfil e dá acesso ao diário, bestiário, rádio e ajustes de movimento.
- O jogo filtra as instâncias fora do campo de visão, reduz o envio de dados de trânsito à GPU e preserva o último quadro 3D durante a pausa. A renderização da cabine passa a priorizar os objetos próximos.
- A [cabine do sedã](docs/QA-cabine.md) ganha quatro lugares, volante, instrumentos e câmera interna com **Y**. Posturas próprias para dirigir e viajar corrigem personagens atravessando a carroceria e os vidros. Lídia ocupa um lugar livre durante a carona.
- [Rastros e instintos](docs/QA-rastros.md) diferencia 13 tipos de vestígio. O diário cruza o rastro principal com outra fonte. As cinco espécies têm avisos próprios, com retorno do fantasma na geada, revezamento dos vampiros, investida do lobisomem, círculo do demônio e imitação do Wendigo.

- [O pacto das cartas](docs/QA-pacto.md) coloca Mara, Inês ou Otto em campo. O jogador cruza carimbo e lacre, escolhe entre três destinos para a carta e pode recrutar quem ajudou. A confiança da cidade, as relações entre facções, as chances de operações e o boletim local da Aurora refletem a escolha.

- [A última entrega](docs/QA-farol.md) adiciona a mesa de rádio do bunker, montagem de um farol com duas peças e uma trilha de pegadas luminosas. A central de escuta cruza horário e reservas já recolhidas para marcar combustível ou kit médico no GPS.

- [Ecos no acostamento](docs/QA-resgate.md) traz Vera Lins à Curva dos Pinheiros. A identificação da caçadora muda a confiança de Blackwood e o boletim da Aurora. A tecla T abre o porta-malas compartilhado do sedã com 12 espaços e uma maleta de missão.

- A Rota 17 toca a seleção da pasta Radio. O painel mostra artista, música e posição na fila. A sintonia carrega uma música por vez, conserva o ponto de reprodução ao pausar e mantém o instrumental original se a lista estiver indisponível.

- Corrigida a mira que podia continuar ativa quando o navegador liberava o cursor logo após a captura. Manter Z pressionado durante a saída não reativa a mira por repetição automática.

- [A passageira da 17](docs/QA-fm.md) adiciona uma carona sobrenatural com dois desfechos. O sedã recebe sintonia FM, boletins regionais e a faixa instrumental original *Faróis na neblina*.
- O Pages publica o pacote compilado da raiz da main. O fluxo de validação verifica o conteúdo da branch e do site. Removida a segunda publicação que concorria com a automática.

- [Sinal de retorno e troca de grupo](docs/QA-equipes.md) dão a Jim e Sam uma rota em dupla e a Bob dois capítulos solo. A tecla O abre a seleção com retratos. O trio se reúne no novo caso e no último capítulo.
- Moradores indicam locais no GPS. Sam avisa sobre vestígios e Jim protege o parceiro em caçadas. Quando o sedã está longe, é possível chamá-lo vazio até o acostamento.
- Novos sons para superfícies, motor, clima, interações, pistas, serviços e criaturas. As falas de viagem e investigação têm texto e leitura opcional por voz local em português.

- [Sedã e painel de estrada](docs/QA-seda.md) com carroceria preta de quatro portas, quatro faróis, cromados, rodas animadas e luzes de freio. O velocímetro horizontal reúne ponteiro, leitura digital e marcha. A equipe, o minimapa e os atalhos ganharam uma apresentação mais compacta.
- Redução de 20% no consumo por metro. A autonomia passa de 1.800 para 2.250 m. O tanque, os preços, o desgaste e as quantidades salvas permanecem iguais.

- Corrigido o contraste das anotações em papel claro no diário de Raven Falls e do Foto Íris.
- [O negativo da colina](docs/QA-foto-iris.md) abre o estúdio Foto Íris em Silent Creek. Uma câmera de fole revela imagens ocultas em três cenas. O álbum permite virar as chapas, e uma das imagens é uma pista falsa.
- A fita de Raven Falls muda o relato de Bob. As fotos válidas podem substituir os vestígios do pátio em **Vozes Emprestadas**. O livro à direita do altar permite escolher o destino das chapas. A resposta de Inês, a reputação e o epílogo refletem a escolha.

- [A voz sob os trilhos](docs/QA-raven-falls.md) abre a Galeria do Eco em Raven Falls. As marcas do vagonete e os sinais do painel permitem identificar uma gravação para o capítulo 5. O jogo salva cada descoberta. Nara Reis e Ivo Dias se revezam na mesa de escuta e fazem rondas em horários diferentes.
- A mira a pé acompanha os dois eixos além da borda da tela quando o navegador permite a captura do mouse. Soltar o último comando ou trocar de janela libera o cursor. Jim, Sam e Bob acompanham a inclinação com o tronco e os braços e ajustam os passos ao recuar ou andar de lado.

- [O trem das 2h17](docs/QA-raven-falls.md) liga a nova Estação da Serra ao Arquivo da Mina. O caso opcional guarda as pistas, atualiza o GPS e pode identificar a folha de ponto em Sangue na Mina. Lia Nunes e Bento Luz têm horários de trabalho, ronda e descanso.
- A câmera e a lanterna acompanham a inclinação vertical. Corrigida a interrupção ao usar dois botões do mouse. O analógico direito usa os dois eixos e a inversão de cada eixo é independente. Home nivela a visão.
- Jim, Sam e Bob flexionam os joelhos ao caminhar e agachar, inclinam o corpo ao correr e acompanham a visão com a cabeça. Moradores próximos alternam os braços e as pernas ao caminhar.

- [O nome no sino](docs/QA-silent-creek.md) abre um caminho alternativo para o capítulo 4. Célia reage ao depoimento do motel e ao caçador ativo. O livro de contas permite continuar depois do expediente. A decisão na igreja tem confirmação, consequência na mina e lembrança no epílogo.
- Otimizada a seleção de mipmap do atlas nos interiores densos com anisotropia de até 4×. O teste da praça contorna o carro parado antes de atravessar.
- Novos detalhes na Fazenda Holloway, no Bar do Riacho e na Igreja da Colina. GPS com novos destinos no bar e no cemitério e acesso aos pátios da fazenda e da igreja. O carrilhão combina sinais sonoros e texto.

- [A última transmissão](docs/QA-radio.md) acrescenta um caso opcional com Mara Voss e Helena Leal, sintonia de FM, duas decisões com consequências de reputação e transcrição persistente. Rádio Aurora e Casa Leal abrem sob demanda na Rua do Centro.
- A câmera abre espaço para ver o contato no acostamento. Mara, Inês, Otto e Helena compartilham animações de proximidade. Jim, Sam e Bob passam a compensar a passada com os ombros e a cabeça.
- Norte e orientação corrigidos nos mapas. GPS atualizado a pé, pátios do motel e do posto no grafo e marcador circular que preserva a direção.
- A história e os casos paralelos têm abas próprias. Duas investigações opcionais com progresso salvo e recompensas únicas. O boletim inicial também pode ser encontrado no interior do motel.
- Formação por missão, reservas, retratos, barras de vida e guia de campo. Novos detalhes nos três modelos e nas bombas de combustível.
- Abastecimento fracionado, autonomia e alerta de reserva. A diária no motel e na pousada recupera a equipe presente e avança para 06h30. [Roteiro e validação](docs/QA-missoes.md).

- Interiores detalhados passam a preparar a malha dos móveis fixos ao entrar. As torneiras, a gaveta e as luzes mantêm seus controles.
- A Cabana da Trilha e a Fazenda Holloway receberam cozinhas com torneiras funcionais. O Motel Alvorada recebeu banheiro, balcão de recepção e uma indicação sobre o quarto 12 no espelho.
- A câmera considera divisórias internas. A vítima da clareira e o mineiro agora têm roupas, rostos e gestos de atenção próprios, com redução de detalhes à distância.
- A gaveta da Cabana da Trilha guarda uma foto examinável. O verso orienta a busca pelo recibo do quarto 12.
- Ação E com X alternativo, seleção radial Y, passo furtivo K, inspeção de procedência e lanterna.
- Câmera com limite de obstáculos, cabine do carro com inclinação, interior da cabana, venezianas e interruptores.
- Audição e memória das criaturas, variação de silhueta, postura da vítima e sons sintetizados.
- Qualidade Ultra, validação de recarga de setores e testes de navegadores no PR.
- Consulte [escopo e pendências](ROADMAP_V2.md). Versão em avaliação, sem migração de formato de campanha.

## CP16 — V0.15 em validação

- [CP16.5](docs/CP16-imersao.md) integra RV01, objetivos recolhíveis, atalhos, minimapa com edifícios e nova iluminação da Rodovia 17.
- [CP16.4](docs/CP16-transito.md) integra os sedãs em movimento às colisões do carro e da equipe e destaca as lanternas durante a frenagem.
- [CP16.3](docs/CP16-vida.md) adiciona moradores, trânsito ambiente e carros estacionados com colisão.
- Três bairros com ruas de acesso e retorno, pátios, vegetação e interiores sob demanda. [Guia dos bairros](docs/CP16-bairros.md)
- Atlas WebP de 512 × 256 para materiais externos, interiores, roupas e carro. Mipmaps, filtragem conforme o perfil e retorno às cores originais se a textura falhar.

- Níveis de detalhe ligados à neblina noturna, céu com lua, iluminação de postes, sombras de contato, vegetação, fachadas, carro e caçadores mais detalhados.
- Frequência perdida, investigação em três torres com progresso salvo e recompensa única. [Guia e medições](docs/CP16.md)

## CP15 — V0.14 em validação

- Sete casos de O despertar, encontros regionais, resgate na mina e Wendigo Branco em duas fases.
- Escolhas persistentes com efeitos na reputação, três epílogos e exploração livre. [Guia do CP15](docs/CP15.md)

## RV01 — 2026-12-11 — visual-overhaul

- Menu de abertura e pausa integrada, saves isolados por perfil, configurações persistentes e créditos.
- Cena de tela inteira, HUD contextual com vida, fôlego, munição e instrumentos de direção, e minimapa ligado ao GPS e ao contrato.
- Painéis integrados para diário, bestiário, inventário, propriedades, serviços, rede e evolução. [Relatório RV01](docs/RV01.md) · [Roadmap visual](docs/ROADMAP_VISUAL.md)

## CP14 — 2026-12-11 — V0.13

- Sete facções, três contatos em campo e reputação regional com consequências persistentes.
- Patrocínio opcional de contratos, proteção ou compartilhamento de relatos e recuperação de relações por contratos independentes.
- Recrutamento e envio de uma operação por vez. Custos, risco, suprimentos e recibos ficam no save. [Relatório do CP14](docs/CP14.md)
- Próximo checkpoint CP15 / V0.14, com chefes e história da primeira temporada.

## CP13 — 2026-12-11 — V0.12

- Bunker dos Caçadores em Blackwood, com acesso pelo primeiro caso resolvido ou compra. Cabana da Trilha, Garagem da Cascata e Fazenda Holloway passam a oferecer depósitos após a compra.
- Transferência de suprimentos, ampliação de depósito, bancada de fabricação e enfermaria no bunker.
- Cópia de segurança nas propriedades, com recuperação de propriedade, saldo e estoque na mesma campanha. [Relatório do CP13](docs/CP13.md)
- Próximo checkpoint CP14 / V0.13, com facções, reputação, NPCs e rede de caçadores.

## CP12 — 2026-12-10 — V0.11

- Ciclo de amanhecer, dia, entardecer e noite. Neblina, chuva e tempestade por região, com transições graduais e abrigo nos interiores.
- A pista molhada reduz a resposta do esterço e a frenagem ativa. Companheiros aproximam a formação, e vampiros e Wendigo rastreiam melhor à noite.
- Veículo abandonado, alerta de desvio no rádio e lanterna com suprimento. Relógio e recibos são registrados no save. [Relatório do CP12](docs/CP12.md)
- Próximo checkpoint CP13 / V0.12, com bunker e propriedades.

## CP11 — 2026-12-10 — V0.10

- Rodovia 17 liga Blackwood a Silent Creek e Raven Falls, com desvios de terra, placas e a Ponte da Cascata.
- GPS com mapa, escolha de destino, preferência por terra, orientação durante a direção e recálculo após desvios.
- Seis interiores sob demanda, comércio e abrigo no Bar do Riacho e serviços na Oficina da Cascata e no Refúgio dos Mineiros.
- Colisão indexada por setor, carregamento antecipado pelo próximo trecho do GPS e XP persistente nas duas novas chegadas. [Relatório do CP11](docs/CP11.md)
- Próximo checkpoint CP12 / V0.11, com clima, ciclo de dia e noite e eventos rodoviários.

## CP10 — 2026-12-10 — V0.9

- Progressão individual por uso, níveis 1–100, habilidades, pontos de perk e domínio das cinco espécies.
- Bancada de fabricação, calibração de pistola e escopeta, melhoria de aderência e redistribuição de perks no motel.
- Save de progressão com migração das campanhas anteriores e crédito único por pista, viagem ou caçada. Consulte o [relatório do CP10](docs/CP10.md).
- Próximo checkpoint CP11 / V0.10, com Silent Creek e Raven Falls conectadas a Blackwood.

## CP09 — 2026-12-10 — V0.8

- Loja no Posto Pinheiro com compra, venda, estoque renovado após caçadas e suprimentos utilizáveis.
- Combustível e desgaste por deslocamento, desgaste extra por colisão física, abastecimento e reparo no pátio do posto.
- Descanso no Motel Alvorada, abrigo gratuito para a equipe sem saldo para a diária e combustível de emergência com tanque vazio.
- Migração dos saves CP08 para preservar contratos, carteira e recompensas. Compras, estoque, suprimentos e estado do carro são persistidos. Consulte o [relatório do CP09](docs/CP09.md).
- Próximo checkpoint CP10 / V0.9, com progressão por uso e melhorias.

## CP08 — 2026-12-10 — V0.7

- Diretor determinístico com contratos em Blackwood, variação de ameaça e vestígios, três eventos de estrada e pistas alternativas.
- Carteira compartilhada de $500, pagamento único por resolução e persistência de contratos e caçadas fixas no IndexedDB, com cópia de recuperação.
- Validação em 1.000 seeds. Consulte o [relatório do CP08](docs/CP08.md).
- Próximo checkpoint CP09 / V0.8, com economia, comércio, motel e oficina.

## CP07 — 2026-12-09 — V0.6

- Cinco caçadas fixas em Blackwood com vestígios, comportamentos, sinais de ataque e contramedidas por espécie.
- Purificação do vínculo do fantasma de O Quarto 12 após o diagnóstico, neutralização do ninho dos vampiros, prata fictícia contra o lobisomem, selo de banimento do demônio e resgate com luz ígnea fictícia contra o Wendigo.
- Guia de locais no diário, HUD de campo, retomada das caçadas abandonadas e reutilização dos controles e do arsenal do jogo. Consulte o [relatório do CP07](docs/CP07.md).
- Próximo checkpoint CP08 / V0.7, com diretor dinâmico, eventos, recompensa única e save/load.

## CP06 — 2026-12-09 — V0.5

- Caso O Quarto 12 em Blackwood, com cinco pistas, inspeção, detector EMF e fontes alternativas de manifestação e vínculo.
- Diário com locais a investigar, comparação de hipóteses e confirmação baseada em evidências de dois tipos.
- Bestiário de referência com cinco espécies. Diário versionado em IndexedDB, com gravação transacional e recuperação da cópia anterior. Consulte o [relatório do CP06](docs/CP06.md).
- Próximo checkpoint CP07 / V0.6, com cinco espécies e resoluções distintas.

## CP05 — 2026-12-09 — V0.4

- Treino de combate em Blackwood com dois ecos fictícios, preparação visual de ataque, dano e encerramento da rodada.
- Mira sobre o ombro, pistola de pulso, escopeta espectral, recarga, golpe corpo a corpo e esquiva com gasto de fôlego.
- Vida e munição individuais durante a rodada, HUD de combate e troca de controle quando um aliado disponível precisa assumir.
- Clipes de combate compartilhados e validação no [relatório do CP05](docs/CP05.md).
- Próximo checkpoint CP06 / V0.5, com investigação, diário e bestiário.

## CP04 — 2026-12-09 — V0.3

- Troca de caçador pelas teclas 1–3 ou pelo seletor. Vida, posição e assento são mantidos durante a troca.
- Ordens individuais e coletivas de seguir, aguardar, reagrupar e embarcar, com desvio de obstáculos.
- Companheiros embarcam em assentos de passageiro exclusivos, desembarcam após a saída do jogador e atravessam portas quando alcançam o acesso.
- Treino de resgate em Blackwood com socorro manual e assistência automática. Validação no [relatório do CP04](docs/CP04.md).
- Próximo checkpoint CP05 / V0.4, com armas e combate.

## CP03 — 2026-12-09 — V0.2b

- Primeira rota jogável de Blackwood, com rodovia, malha inicial do centro, praça, floresta, Motel Alvorada, Posto Pinheiro e Cabana da Trilha.
- Três interiores com mobília, colisão, entradas e saídas. A cabana tem acesso por duas portas. As plantas são buscadas na entrada e a cena interna é descartada na saída.
- Streaming da região por setores de 128 m, prefetch por velocidade e proteção de fronteira antes de mover o personagem ou a carroceria.
- GPS inicial com três pontos e treino preservado em `?modo=treino`. Consulte a [validação do CP03](docs/CP03.md).
- Próximo checkpoint CP04 / V0.3, com ordens e IA de companheiros.

## CP02 — 2026-12-09 — V0.2a

- Carro clássico jogável com aceleração, freio, ré, esterço, colisão e câmera de perseguição.
- Entrada e saída com o carro parado, assentos exclusivos e possibilidade de assumir o volante após a saída do motorista.
- Velocímetro, ocupação visível dos assentos e dois pontos sequenciais de GPS na área de treino.
- Modelo procedural original com três níveis de detalhe, materiais e geometrias compartilhados. Validação no [relatório do CP02](docs/CP02.md).
- Próximo checkpoint CP03 / V0.2b, com a primeira rota de Blackwood e interiores.

## CP01 — 2026-12-09 — V0.1

- Jim, Sam e Bob jogáveis na área de treino, com posição individual, câmera em terceira pessoa e animações compartilhadas de idle e caminhada.
- Movimento orientado pela câmera, corrida, colisão com deslizamento e suporte inicial a teclado, mouse e gamepad padrão.
- Cena técnica do CP00 disponível em `?modo=cp00`. Validação e medidas registradas no [relatório do CP01](docs/CP01.md).
- Próximo checkpoint CP02 / V0.2a, com carro, direção e passageiros.

## CP00 — 2026-12-09 — preparação

- Adicionados base modular Three.js, TypeScript estrito e Vite, preview 3D WebGL2, scripts reprodutíveis e workflow GitHub Pages.
- Adicionados relógio fixo a 30 Hz, carga progressiva de setores, LOD/HLOD, instâncias, reuso de recursos e perfis gráficos.
- Adicionados catálogo com SHA-256, manifesto dos setores e textura WebP compartilhada.
- Validação local aprovada com 12 testes unitários/de integração, 4 E2E e 3 amostras da rota técnica. Consulte [comandos, ambiente, resultados e pendências](docs/CP00.md).
- Próximo checkpoint CP01 (V0.1). Jim, Sam e Bob, câmera, movimento, colisão, idle e controles básicos.

## Pré-produção 1.0 — 2026-12-09

- Preservado o GDD V2.0 de 45 seções.
- Adicionados 13 documentos complementares/operacionais, totalizando 14 arquivos Markdown: arquitetura, roadmap, agentes, arte, mundo, bestiário, história, balanceamento, desempenho, assets, testes, README e changelog.
- Formalizados Jim, Sam e Bob, alternância, economia compartilhada, XP individual por uso, domínio de espécies, upgrades, casos dinâmicos e critérios de expansão.
- Definidos orçamentos de desempenho, LOD/HLOD, streaming, reuso de texturas e materiais, compressão e testes de regressão.

Estado: planejamento criado. Nenhum código, asset de runtime, teste de jogo, benchmark ou publicação realizado. Próximo checkpoint: CP00.

## Modelo para entradas futuras

### CPxx — data — versão/commit

- Adicionado:
- Alterado:
- Corrigido:
- Otimizado (com dados antes/depois):
- Testes executados e resultado:
- Pendências, riscos e decisões:
- Branch, commit, CI e status de deploy:
