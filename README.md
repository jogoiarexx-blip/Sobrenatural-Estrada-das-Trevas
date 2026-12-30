# Sobrenatural: Estradas das Trevas

> Toda cidade guarda um segredo. Toda estrada leva a uma nova caçada.

RPG de ação, investigação e terror em terceira pessoa, com Jim, Sam e Bob, cidades interligadas e casos dinâmicos. Projeto original para PC e navegador.

Jim usa o mesmo ciclo de passos para caminhar e correr. Ao soltar a mira ou iniciar uma esquiva, ele baixa os braços em 0,2 segundo. Se você mantiver a mira pressionada durante a recarga, a arma volta à direção da câmera. A preferência de movimento reduzido desativa o balanço extra em repouso e a transição ao baixar os braços.

**Correções da auditoria:** falhas de abertura permitem tentar novamente ou voltar ao menu. O streaming monta setores em etapas e reaproveita setores recentes em cache limitado. Em telas de toque, use o controle à esquerda para andar/dirigir e arraste o cenário para olhar. Os botões à direita estão organizados em Explorar, Combate e Apoio. Combate abre automaticamente quando a caçada começa. Toque em Missão ou no título do objetivo para abrir a história. [Verificação e limites](docs/QA-auditoria.md).

No combate, Jim prepara o golpe com o tronco, mantém a mão esquerda em guarda e estende a direita no instante do dano. Ao mirar e andar de lado, alterna o apoio dos pés. Agachado, dá passos mais curtos e mantém o corpo mais baixo.

**CP17X — [Frequência 17](docs/QA-cp17x.md)**. Dirija à noite pela Rodovia 17. Se ouvir estática, olhe para trás.

**CP17W — [A passageira da 17](docs/QA-cp17w.md)**. Viaje à noite pela Rodovia 17 e procure a luz de uma lanterna no acostamento.

**CP17V — [Cidades mais vivas](docs/QA-cp17v.md)**. Observe as calçadas junto ao mercado de Blackwood em tempo seco e durante a chuva. Moradores mudam o passo, usam acessórios e abrem guarda-chuvas. Na rua aparecem sedãs, peruas e cupês.

**CP17U — [Visibilidade da vegetação](docs/QA-cp17u.md)**. As copas no início de Blackwood mudam de detalhe por árvore. Fachadas sólidas podem ocultar a vegetação completamente encoberta.

**CP17T — [Abertura e iluminação noturna](docs/QA-cp17t.md)**. A campanha solicita os dados do mapa durante a carga do código 3D. A câmera filtra a luz dos postes no chão e o asfalto evita cálculos de efeitos inativos.

**CP17S — [Texturas e memória gráfica](docs/QA-cp17s.md)**. Jim conserva os mapas de 2048 × 2048; o material reaproveita uma única textura de rugosidade e metal com dois canais, com fallback para o caminho anterior.

**CP17R — [Recuperação e diagnóstico de quadros](docs/QA-cp17r.md)**. A falha de abertura apresenta a mensagem e ações em uma única tela responsiva. Acrescente `&diagnostico=1` ao endereço da campanha para coletar timings locais por etapa sem alterar o perfil gráfico.

**CP17Q — [Mira e legendas](docs/QA-cp17q.md)**. Em Configurações, ajuste a velocidade da mira, o contraste e o tamanho das legendas. Abra Últimas falas na pausa para recuperar uma instrução.

**CP17P — [A última carta](docs/QA-cp17p.md)**. Leia a lápide na entrada do Cemitério da Colina. Na Prisão do Desfiladeiro, entre na primeira cela à direita e examine a cama. O GPS mostra a pista seguinte.

**CP17O — [Direção e estrada](docs/QA-cp17o.md)**. Volante progressivo, pré-carregamento durante a aceleração e menos cálculos repetidos na rua.

**CP17N — [Combate e cobertura](docs/QA-cp17n.md)**. Companheiros priorizam ataques interrompíveis. A mira respeita a cobertura e o clarão acompanha o agachamento.

**CP17M — [Resolução e estabilidade](docs/QA-cp17m.md)**. Trocas de perfil e entrada no carro evitam redimensionamentos duplicados, preservando a escala dos quatro perfis.

**CP17L — [Desempenho nas viagens](docs/QA-cp17l.md)**. O cenário reaproveita transformações fixas e testa a visibilidade por grupos. O trânsito e os moradores atualizam somente as faixas de dados alteradas.

**CP17K — [Postos, prisão e O nome apagado](docs/QA-cp17k.md)**

Escolha Posto do Vale ou Posto da Ponte no GPS, estacione sob a cobertura e use L para abastecer ou reparar. Entre com G para comprar suprimentos. No Cemitério da Colina, procure a vela perto da estrada e leia a lápide para começar o caso. O GPS indica a etapa atual. Na Prisão do Desfiladeiro, siga pelo corredor central até o arquivo.

**CP17J — [Atmosfera e iluminação](docs/QA-cp17j.md):** neblina baixa, céu estrelado, reflexo do clima na pintura do sedã e brilho do asfalto molhado, usando os materiais existentes.

**CP17I — [Streaming de viagens](docs/QA-cp17i.md):** prioriza o corredor de deslocamento, indexa os prédios por setor, pausa a montagem externa secundária em interiores e aguarda gravações concorrentes na chave geral da mina.

**CP17H — [Combate e LOD](docs/QA-cp17h.md):** agrupa torso e braços das criaturas, prepara seus materiais no início, conserva a silhueta do sedã distante e ajusta a frequência das animações dos companheiros sem atrasar poses de combate.

**CP17G — [Shaders e interiores](docs/QA-cp17g.md):** prepara as variantes da lanterna e os materiais dos cômodos, mantém a saída carregada sem filtrar os setores externos, adapta a sombra de contato ao clima e corrige a atualização da escuridão na mina.

**CP17F — [Perigo e streaming](docs/QA-cp17f.md):** moradores reagem a criaturas visíveis e veículos próximos, silhuetas distantes mantêm detalhes estruturais, e a abertura da campanha pré-aquece shaders. Novas métricas locais ajudam a detectar travadas.

**CP17E — [Criaturas e moradores](docs/QA-cp17e.md):** passadas ligadas ao deslocamento, contorno de obstáculos durante a perseguição e movimentação contínua de moradores na Praça do Turno após uma espera. Sem novos modelos ou texturas.

**CP17D — [Defesa tática](docs/QA-cp17d.md):** na equipe, use Proteger líder para dividir impactos físicos com um parceiro próximo. Os parceiros em cobertura ou proteção reconhecem áreas de perigo, esquivam e podem ficar feridos.

**CP17C — [Ordens de campo](docs/QA-cp17c.md):** abra Equipe para mandar um parceiro investigar vestígios próximos ou dar cobertura durante uma caçada. O parceiro respeita obstáculos, munição e a preparação da criatura. O jogador inicia e finaliza o confronto.

## [Estrada da Serra](docs/QA-serra.md)

Use **M → Preferência → Estrada da Serra** para viajar entre Blackwood, Silent Creek e Raven Falls. A Vila do Pinhal, a Vila das Águas e a Fundição Velha têm pátios de abastecimento e reparo. O **Bunker dos Caçadores** fica no ramal a oeste da Rodovia 17, depois do Posto Pinheiro e antes da cabana.

**V2 em desenvolvimento · [Missões, equipe e viagem](docs/QA-missoes.md)**

- **[Novo Jim](docs/QA-jim.md)** usa o modelo 3D fornecido para o jogo. Selecione Jim com **1**, caminhe com **WASD**, corra com **Shift**, mire com o botão direito e use **F** perto do carro. **Y** alterna a câmera da cabine. O visual é aplicado aos perfis existentes.
- [Abra o menu da Rodovia 17](https://jogoiarexx-blip.github.io/Sobrenatural-Estrada-das-Trevas/). Use as setas e **Enter**, toque ou controle. **G** abre o guia. A [viagem em 3D](docs/QA-abertura.md) acompanha a temporada. Em **Configurações**, escolha 24, 30 ou 60 FPS para a abertura ou ative o menu estático.
- **[Modo Viagem](docs/QA-viagem.md)** abre a Rodovia 17 sem o menu sobre o carro. Pressione **V**, escolha a câmera com **← / →**, congele a imagem com **P** e salve uma foto em PNG com **F**. **H** ou um toque no cenário oculta os controles. **Esc** volta ao menu.
- **Continuar história** retoma a sessão ou o último ponto externo salvo para o perfil. **Carregar campanha** permite trocar de perfil. O link com `?jogar=1` mantém a entrada direta em Blackwood.
- **N → Missões paralelas → [A voz da praça](docs/QA-praca-do-turno.md)** marca a Praça do Turno em Raven Falls. Depois de evacuar os dois mineiros, pegue o recibo no Café da Serra e a anotação na Rádio Farol. O receptor funciona das 20h às 05h30. O café permite adiantar o relógio.
- **[Poço Nove](docs/QA-poco-nove.md)** fica no fundo da Galeria do Eco. Depois de concluir **Abaixo da linha**, use **E** na plataforma listrada. Liberte os dois mineiros, atraia o Afogado para as correntes e volte ao elevador para evacuar a equipe.
- **N → Missões paralelas → [Abaixo da linha](docs/QA-abaixo-da-linha.md)** abre a rota até a Galeria do Eco. Passe pelos lados da grade. No túnel âmbar, acenda a lanterna com **F** e mire na Sombra. No azul, segure **K** para passar pelo Cego em silêncio. Religue os dois painéis com **E** e volte à chave geral atrás da grade.
- **N → Missões paralelas → [O último apito](docs/QA-ultimo-apito.md)** leva a Raven Falls. Selecione **Seguir o EMF no GPS**. A pé, abra **Y → Detector EMF**, siga as barras e use **I** no nível 5. Compare os sinais da estação e do arquivo na entrada da Galeria do Eco.
- Com a [Câmera de campo](docs/QA-camera-de-campo.md), pare a pé entre 1 e 8 m do rastro principal na área da caçada. Aperte **C**, ajuste o foco com **← / →**, fotografe com **Enter** e interprete o negativo. Registre a segunda fonte de perto e confira a foto com **J**. No carro, **C** continua sintonizando a rádio.
- Em [Rastros e instintos](docs/QA-rastros.md), use **B** junto aos símbolos da caçada. Consulte **Diário → Caçadas** ou **Contratos** para rever os vestígios e a conclusão. Em **Bestiário**, selecione **Ouvir sinal** para reconhecer cada espécie. As pistas do Quarto 12 continuam usando **I** e as ferramentas de investigação.
- Aproxime-se do [sedã preto de quatro portas](docs/QA-seda.md) e pressione **F**. Use **W** para acelerar e **S** para frear ou dar ré. O ponteiro e o visor mostram a velocidade em km/h. **P**, **D** e **R** indicam parada, avanço e ré. O tanque agora rende **2.250 m** na escala do mapa. O aviso de reserva aparece abaixo de 20%.
- Dentro do carro, pressione **Y** ou clique em **Ver cabine**. Arraste o mouse para olhar ao redor e pressione **Home** para recentralizar. A [câmera interna](docs/QA-cabine.md) acompanha o assento do caçador selecionado.
- Em **N → Missões paralelas → [O pacto das cartas](docs/QA-pacto.md)**, siga o GPS até Mara. A pé, abra a rede com **V**, decida o destino do relato e escolha **Investigar com Mara Voss**. Inês e Otto também aceitam o caso pessoalmente ou pela rede após o recrutamento. Use **E** nos malotes oeste e leste. Confira os efeitos sobre cada cidade antes de entregar a carta.
- Em **N → Missões paralelas → [A última entrega](docs/QA-farol.md)**, marque o Poste da Vigília. Use **E** junto à luz âmbar no acostamento oeste. Após concluir um contrato ou caçada, libere o bunker com **G** na entrada. Pegue a bobina no armário e monte o farol na mesa central. A central de escuta passa a localizar suprimentos no fim do caso.
- A pé, use **T** perto do sedã parado para abrir o porta-malas. Os dois grupos compartilham 12 espaços para rações, kits médicos e peças. Selecione **Levar maleta e marcar no GPS** para começar [Ecos no acostamento](docs/QA-resgate.md). Na Curva dos Pinheiros, examine as duas pulseiras com **E**. Consulte as pistas em **N → Missões paralelas**.
- No sedã, use **C** duas vezes a partir de OFF para ouvir a **Rota 17 · 98,3 FM**. As teclas **[** e **]** e as setas do painel trocam de música. O rádio toca as quatro faixas da pasta `Radio/` em sequência e volta à primeira.
- Sintonize **107,9 FM**, pare o carro e pressione **E** para começar [A passageira da 17](docs/QA-fm.md). Siga o GPS até o Motel Alvorada e depois ao Posto Pinheiro. Confira a escolha em **N → Missões paralelas**.
- Use **N** para consultar a história principal ou acompanhar um dos casos paralelos. As pastas douradas nos interiores podem ser examinadas com **E**, **X** ou clique.
- Em **N → Missões paralelas → O trem das 2h17**, escolha **Seguir o trem no GPS**. Procure Lia na Estação da Serra e Bento no Arquivo da Mina. Mesmo fora do plantão, as anotações ficam nos balcões. [Guia de Raven Falls e capturas](docs/QA-raven-falls.md).
- Em **N → Missões paralelas → A voz sob os trilhos**, marque a **Galeria do Eco** no GPS. Entre com **G**, use **E** junto ao vagonete e ao painel e compare as fitas no fundo da sala. A descoberta conta em **Sangue na Mina**, mesmo se você investigar antes do capítulo 5.
- Em **N → Missões paralelas → [O negativo da colina](docs/QA-foto-iris.md)**, siga até o Foto Íris, em Silent Creek. Entre com **G**, aproxime-se do tripé pelo tapete e use **E**. Escolha o enquadramento com **1, 2 ou 3**, ajuste o foco com **← →** ou a roda do mouse e fotografe com **E**. No álbum, vire as chapas para conferir a assinatura. A investigação também aparece na história principal do capítulo 6.
- Para mirar a pé ao ar livre, segure o **botão direito** ou **Z** e mova o mouse. Solte para liberar o cursor. Se o navegador encerrar a captura com **Z** pressionado, solte a tecla e pressione de novo. Se o navegador bloquear a captura, arraste o mouse. O analógico direito também controla os dois eixos. **Page Up** e **Page Down** inclinam a câmera, **Home** volta ao horizonte. Cada eixo pode ser invertido nas configurações.
- No capítulo 4, abra **N → História principal → O nome no sino → Seguir a investigação no GPS**. Procure o caderno na Fazenda Holloway. Use **G** nas portas e **E** nas pistas. [Guia e capturas de Silent Creek](docs/QA-silent-creek.md).
- Em [A última transmissão](docs/QA-radio.md), procure Mara Voss no acostamento oeste. Pressione **V** e escolha **Investigar a transmissão**. Use **G** nas portas e **E** para interagir com a mesa da Rádio Aurora e conversar com Helena na Casa Leal.
- Pressione **O** para abrir os retratos, **1** para Jim, **2** para Sam ou **3** para Bob. Jim e Sam começam juntos. Bob atua sozinho. Troque de grupo ao ar livre, com todos fora do carro e em segurança. O menu **Equipe** permite reunir o trio, reagrupar um parceiro ou trazer o sedã vazio ao acostamento quando ficar longe.
- Em **N → Missões paralelas → [Sinal de retorno](docs/QA-equipes.md)**, marque o telefone leste. Grave o sinal com a dupla, troque para Bob e use **E** no telefone oeste. Compare as notas pelo ouvido ou consulte a transcrição. Reúna os três no telefone para descobrir uma pista de Sangue na Mina.
- Converse com moradores na rua e escolha o destino que quer marcar no GPS. Há efeitos sonoros ao caminhar, dirigir, investigar e interagir. Para ouvir falas, habilite **Configurações → Ler falas por voz local em português**. A leitura depende das vozes instaladas no dispositivo.
- **M** abre o GPS com o norte para cima. No Posto Pinheiro, estacione e pressione **E** para escolher o abastecimento. Use **F** para sair do carro. No motel, use **G** para entrar e abra **Hospedagem** ou **L** para pagar a diária e acordar às 06h30.
- O **Guia de campo** no menu inicial reúne controles e dicas. A expansão anterior de Raven Falls foi integrada pelo [PR #5](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/5).

## V2.0 em desenvolvimento

**CP17B — Sam e Bob:** roupas e acessórios com cantos arredondados, detalhes de rosto e cotovelos móveis. Corrida, mira, recarga e agachamento têm flexão própria dos antebraços. Mantêm os modelos procedurais e materiais existentes, enquanto modelos individuais de maior fidelidade permanecem planejados.

Acompanhe o [roteiro QA01–16](ROADMAP_V2.md), a [auditoria com capturas](AUDITORIA_V2.md) e os [testes da base de Raven Falls](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/5/checks).

Na campanha, **Y** abre a roda de equipamentos quando o caçador está a pé e fora de combate. Selecione inspeção, EMF, lanterna ou inventário. Segure **K** para reduzir a altura e andar devagar. Use vírgula e ponto para girar a câmera ou arraste o mouse. Na área de treino, Q e E também giram. O perfil Ultra é opcional.

**Interações em Blackwood** — Aproxime-se e pressione **E** ou **X** ou clique no botão destacado para pegar uma pista, entrar ou sair, resgatar uma vítima ou interagir com o carro. O detector EMF exige selecionar a ferramenta. Os atalhos G, I, B e F continuam disponíveis.

Na Cabana da Trilha, aproxime-se da frente da cômoda. Use **E** para abrir a gaveta e **E** novamente para examinar a [fotografia](docs/visual/v2-gaveta.webp). Selecione **Ver verso** e pressione **Esc** para voltar. A anotação indica onde buscar o recibo. Só a coleta registra a pista.

No Motel Alvorada, siga à esquerda da recepção até a pia. **E**, **X** ou o botão da torneira revela um número no espelho e orienta a busca pela chave. Use o mesmo comando nas cozinhas da cabana e da Fazenda Holloway. Na clareira e na mina, aproxime-se do sobrevivente até aparecer **Resgatar vítima**. [Capturas, comandos e limites da revisão](docs/QA05-06.md).

**CP16.5 • Apresentação da campanha** integra o menu do RV01 com os bairros, a temporada e o trânsito. Use **Continuar história** ou **Nova campanha**. O título do capítulo recolhe a missão. **Esc** abre a pausa e os controles. [Captura e testes](docs/CP16-imersao.md)

**CP16.4 • Trânsito** adiciona colisões na rodovia, filas e verificação da porta de saída. [Como testar](docs/CP16-transito.md)

**CP16.3 • Vida nas ruas** traz trânsito na Rodovia 17 e moradores nos bairros, no motel e no posto. [Como testar e medições](docs/CP16-vida.md)


**CP16 • Bairros** liga três novas áreas à Rodovia 17. Escolha Mercado dos Cedros, Pousada do Lago ou Garagem do Trilho no GPS (**M**). Use **G** na porta e **L** para abrir os serviços. [Mapa de serviços e testes](docs/CP16-bairros.md)

**CP16 • Texturas** reúne oito superfícies em um [atlas WebP compartilhado](docs/CP16.md#atlas-de-superfícies). A campanha reutiliza o arquivo no exterior e nos interiores.

**CP16 / V0.15** adiciona a investigação noturna **Frequência perdida**, neblina ligada aos níveis de detalhe, iluminação dos postes e novos detalhes no carro, nos caçadores e nas três cidades. Consulte o caso em **N** e pare perto das torres para sintonizar com **H**. [Guia e medições](docs/CP16.md)

**CP15 / V0.14** traz O despertar. Abra **Temporada** com **N**, marque o destino no GPS e procure o boletim a pé na entrada do Motel Alvorada. Use **N** para confirmar relatos e escolhas, **B** para vestígios e caçadas. [Guia e validação](docs/CP15.md)

**RV01 / visual-overhaul** adiciona menu inicial, campanhas independentes, pausa, HUD em tela inteira, minimapa ligado ao GPS e configurações persistentes. Use **Continuar** para abrir o save ativo, **Carregar campanha** para escolher outro e **Esc** para pausar na cena. [Validação do RV01](docs/RV01.md) · [Roadmap visual](docs/ROADMAP_VISUAL.md)

**CP14 / V0.13** acrescenta facções, reputação e a rede de caçadores. Use **V** para ver o patrocínio disponível, conversar com um contato próximo e enviar um caçador recrutado para uma operação. [Detalhes do CP14](docs/CP14.md)

**CP13 / V0.12** acrescenta o Bunker dos Caçadores e a aquisição da cabana, garagem e fazenda. Conclua o primeiro caso e vá ao bunker em Blackwood para desbloqueá-lo. Pressione **U** para gerenciar propriedades. Dentro de um imóvel adquirido, transfira suprimentos, instale melhorias e grave uma cópia de segurança. [Detalhes do CP13](docs/CP13.md)

**CP12 / V0.11** introduz horário e clima na campanha. Chuva e tempestade reduzem a resposta da direção e da frenagem, e a equipe segue mais junta quando a visibilidade cai. Vampiros e Wendigo rastreiam melhor à noite. Use **H** no evento de estrada sinalizado. Nos abrigos, abra **Serviços** para aguardar até o próximo amanhecer ou entardecer. [Detalhes do CP12](docs/CP12.md)

**CP11 / V0.10** conecta Blackwood a Silent Creek e Raven Falls pela Rodovia 17. Abra **M** ou **GPS regional**, selecione um destino e, se quiser, priorize os desvios de terra. Use **G** nas portas sinalizadas. Silent Creek tem comércio e descanso no Bar do Riacho. Em Raven Falls, a oficina oferece combustível e reparo, e o Refúgio dos Mineiros oferece descanso. [Detalhes do CP11](docs/CP11.md)

**CP10 / V0.9** adiciona progressão individual a Jim, Sam e Bob. Use **P** ou **Evolução** para acompanhar XP, habilidades, domínio por espécie e perks. Pistas novas, viagens de contrato, pontos do GPS e ações úteis em caçadas fazem avançar o caçador que as realiza. Use a bancada do motel ou do posto para fabricar suprimentos e melhorar armas. Estacione no pátio do Posto Pinheiro para melhorar a aderência.

**CP09 / V0.8** abre os serviços de Blackwood. Use **L** ou **Serviços** para ver a carteira, os suprimentos e a condição do carro. Compre e venda dentro do **Posto Pinheiro**, abasteça e repare no pátio de acesso e descanse dentro do **Motel Alvorada**. Se o tanque secar, solicite combustível de emergência perto do carro parado. Os contratos de Blackwood continuam em **Diário e bestiário → Contratos**.

**O Quarto 12** começa com a investigação do motel e exige confirmar o diagnóstico no diário. O diário salva as pistas, a hipótese e o diagnóstico desse caso neste navegador. Abra **Treino de combate** para enfrentar dois ecos fictícios perto da partida. A rodovia liga o Motel Alvorada, o Posto Pinheiro e a Cabana da Trilha. Os companheiros seguem o caçador ativo, embarcam em assentos livres e atravessam as portas quando alcançam o acesso. Use o menu **Equipe** para ordenar que todos ou um companheiro sigam, aguardem, reagrupem ou embarquem. A área de treino dos checkpoints anteriores segue em `?modo=treino`.

| Ação | Teclado e mouse | Gamepad padrão |
|---|---|---|
| Mover | WASD ou setas | Analógico esquerdo ou direcional |
| Correr a pé | Shift | Clique no analógico esquerdo |
| Acelerar, frear e engatar ré | W/S ou setas para cima/baixo | Analógico esquerdo |
| Esterçar | A/D ou setas para esquerda/direita | Analógico esquerdo |
| Entrar ou sair | F junto ao carro ou botão da interface | Botão inferior |
| Girar câmera | Q/E ou arrastar na cena | Analógico direito |
| Usar portas | G perto da porta ou botão da interface | Botão esquerdo |
| Trocar caçador | 1, 2 ou 3 na cena, O para retratos ou seletor Caçador | Seletor na interface |
| Socorrer | R perto do caçador caído ou botão Socorrer | Botão na interface |
| Mirar e disparar no treino | Botão direito ou Z para mirar, clique esquerdo ou Espaço para disparar com mira | Gatilho esquerdo / direito |
| Recarregar ou trocar arma no treino | T para recarregar, 4 ou 5 para escolher a arma | Botão superior / botão de ombro esquerdo |
| Esquivar ou usar golpe corpo a corpo | Espaço sem mira / C | Botão direito / botão de ombro direito |
| Investigar uma pista | I na cena ou botão Investigar, ao alcance | Botão na interface |
| Registrar vestígios, iniciar caçada e usar contramedida | B perto do marcador ou botão contextual | Botão na interface |
| Abrir a rede ou falar com um contato | V na cena ou botão da interface | Botão na interface |
| Abrir as propriedades | U na cena ou botão Propriedades | Botão na interface |
| Responder a um evento próximo | H na cena ou botão do evento | Botão na interface |
| Abrir o GPS regional | M na cena ou botão GPS regional | Botão na interface |
| Abrir a evolução | P na cena ou botão Evolução | Botão na interface |
| Abrir os serviços | L na cena ou botão Serviços | Botão na interface |
| Abrir o diário | J na cena ou botão Diário e bestiário | Botão na interface |
| Pausar | Esc na cena ou botão | Botão na interface |

A cena técnica original pode ser aberta pelo link **Cena técnica** no menu inicial ou por `?modo=cp00`. Use `?jogar=1` para abrir diretamente o progresso ativo. O primeiro caçador a embarcar assume a direção. Use o seletor para controlar o motorista e seguir os três pontos do GPS em Blackwood. Saia com o carro parado. Se o motorista sair, um passageiro pode assumir pelo botão da interface. O **Treino de resgate** fica no menu Equipe, perto do ponto de partida. A recuperação devolve 35 PV, preservados ao trocar de caçador. Consulte o [relatório do CP10](docs/CP10.md).

## Desenvolvimento

Requer Node.js 24 e um navegador com WebGL2.

```sh
npm ci
npm run dev
```

Em outro terminal, valide a instalação e o build:

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run preview` serve `dist/` na raiz. O E2E inicia um preview em `/sobrenatural/` para validar o subcaminho e os arquivos estáticos. `npm run perf:report` mede três repetições por modo, incluindo a cena técnica, o treino a pé, o treino veicular e a rota de Blackwood, a caminhada da equipe, o treino de combate, a coleta de pistas e o encontro da praça. Os modos CP11 e CP12 medem a viagem até Raven Falls, e o CP12 começa em uma tempestade noturna. O modo CP13 mede o interior do bunker. O modo CP14 mede a cena ao redor de Mara. Veja os [resultados do CP14](docs/CP14.md).

## GitHub Pages

O [relatório de comparação e integração](docs/COMPARACAO-PAGES.md) registra as revisões, as capturas e a verificação dos arquivos servidos pelo Pages.

O Pages publica apenas a raiz da `main` por **Deploy from a branch**. O fluxo do projeto testa a versão e confere os arquivos, sem enviar um segundo deploy. Edite o HTML em `src/game.html`. Antes do PR, rode `npm run pages:prepare` e inclua as alterações geradas em `index.html`, `assets/`, `third-party-notices.txt` e `pages-integrity.json`, inclusive remoções. Veja a [verificação de publicação](docs/QA-fm.md).

## Documentos e fonte de verdade

| Arquivo | Responsabilidade |
|---|---|
| [GDD](docs/GDD.md) | Conceito, 45 seções originais e compromissos de gameplay |
| [TDD](docs/TDD.md) | Arquitetura, contratos de dados, runtime, persistência |
| [ROADMAP](docs/ROADMAP.md) | Sequência canônica de checkpoints e critérios de saída |
| [AGENTS](AGENTS.md) | Regras de trabalho dos agentes |
| [ART_BIBLE](docs/ART_BIBLE.md) | Identidade visual, interface e direção sonora |
| [WORLD_DESIGN](docs/WORLD_DESIGN.md) | Layout, cidades, rodovias e streaming |
| [BESTIARY](docs/BESTIARY.md) | Criaturas e lógica de caça |
| [STORY](docs/STORY.md) | Campanha, personagens, decisões |
| [BALANCE](docs/BALANCE.md) | Economia, XP, combate e direção |
| [PERFORMANCE](docs/PERFORMANCE.md) | Orçamentos, otimização, medição |
| [ASSETS](docs/ASSETS.md) | Pipeline de modelos, texturas, animações, licenças |
| [TESTING](docs/TESTING.md) | Testes e aprovação |
| [CHANGELOG](CHANGELOG.md) | Histórico verificável |
| README.md | Entrada e instruções |

GDD define o que fazer; documentos especializados definem como e valores de referência. O ROADMAP detalha a ordem do GDD sem substituir seu escopo. Em conflito material, registrar a divergência e propor decisão antes de alterar compromisso de gameplay. Orçamentos não são resultados de benchmark.

O CP16 segue em validação de acessibilidade e desempenho no hardware alvo.
