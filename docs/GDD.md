# SOBRENATURAL: ESTRADAS DAS TREVAS

## Estrada da Serra e Ramal da Vigília

A estrada asfaltada a leste da Rodovia 17 conecta a Vila do Pinhal, a Vila das Águas e a Fundição Velha. Cada bairro liga duas saídas da cidade e oferece combustível e reparo. A Ponte Alta atravessa o rio entre Silent Creek e Raven Falls. O marco de visita é compartilhado pelas duas entradas de cada cidade. O bunker passa para a mata depois do posto de Blackwood. O caminho de terra até o pátio preserva o acesso por compra ou conclusão de caso. Veja o [percurso](QA-serra.md).

**Game Design Document — V2.0**

*Toda cidade guarda um segredo. Toda estrada leva a uma nova caçada.*

Documento de planejamento: valores, atributos e metas são propostas de design, não funcionalidades já implementadas ou resultados de testes.

## 1. Informações gerais

- Gênero: ação, RPG, investigação, terror e mundo semiaberto.
- Perspectiva: terceira pessoa.
- Protagonistas: Jim, Sam e Bob.
- Ambientação: cidades fictícias dos Estados Unidos.
- Plataforma: PC e navegador; motor Three.js e TypeScript; publicação no GitHub Pages.
- Single-player com companheiros controlados por IA; cooperativo para até três jogadores em expansão futura.
- Compatibilidade com teclado, mouse e controles; identidade narrativa e personagens originais.

## 2. História

Jim, Sam e Bob integram um pequeno grupo de caçadores que percorre o país investigando acontecimentos sobrenaturais. Uma sequência de desaparecimentos revela uma organização secreta que pretende romper os selos responsáveis por separar o mundo humano do sobrenatural.

Enquanto enfrentam criaturas, os três descobrem que seus passados estão conectados aos acontecimentos. A campanha será dividida em temporadas, com casos independentes que gradualmente revelam uma história maior.

## 3. Personagens jogáveis

### Jim — O combatente

Na versão jogável, Jim veste jaqueta verde-oliva, camiseta escura e botas. O personagem alterna entre repouso, caminhada, corrida, agachamento e combate. Dentro do carro, a pose depende do assento. [Guia de verificação](QA-jim.md).

Especialista em armas de fogo, direção, perseguições e combate direto. Impulsivo, corajoso, sarcástico e protetor.

- Recarga de emergência; concentração durante confrontos; recuperação de derrapagens; resistência durante combates; técnicas avançadas de combate.

### Sam — O investigador

Especialista em ocultismo, investigação, pesquisa e identificação de criaturas. Inteligente, observador e estratégico.

- Análise avançada de evidências; identificação de fraquezas; detecção de manifestações; rituais avançados; resistência a ilusões sobrenaturais.

### Bob — O veterano

Especialista em fabricação, mecânica, sobrevivência e conhecimento de monstros. Experiente, prático e desconfiado.

- Fabricação econômica; reparos avançados; criação de armadilhas; conhecimento de criaturas antigas; melhor aproveitamento de recursos encontrados.

| Aptidão inicial proposta | Jim | Sam | Bob |
|---|---:|---:|---:|
| Combate | 85 | 50 | 70 |
| Direção | 90 | 60 | 75 |
| Investigação | 45 | 95 | 80 |
| Ocultismo | 35 | 90 | 75 |
| Mecânica | 60 | 40 | 95 |
| Sobrevivência | 75 | 60 | 95 |

Todos poderão desenvolver qualquer habilidade. As aptidões indicam especializações iniciais e são ajustáveis durante o balanceamento.

## 4. Alternância entre personagens

O jogador poderá controlar qualquer um dos três protagonistas. Cada personagem possuirá nível individual, experiência, inventário, roupas, equipamentos, habilidades, histórico de missões, relacionamentos, missões pessoais e condições físicas.

O dinheiro principal será compartilhado pelo grupo, assim como veículos, propriedades e conhecimentos registrados no diário. Os companheiros não controlados serão comandados pela IA. A troca será permitida durante exploração e em momentos seguros do combate, sem abusos de invulnerabilidade.

## 5. Inteligência artificial dos companheiros

Os companheiros deverão seguir o jogador, entrar e sair dos veículos, dirigir quando solicitado, procurar pistas, investigar áreas diferentes, combater criaturas, proteger testemunhas, utilizar equipamentos adequados, buscar cobertura, socorrer feridos, alertar sobre perigos, conversar durante viagens e executar ordens táticas.

Ordens disponíveis: seguir, aguardar, investigar, dar cobertura, proteger o líder, reagrupar e retornar ao veículo. Preparação de armadilhas e demais ações permanecem no planejamento. A proteção e cobertura ativam a leitura de ataques anunciados, esquivas e dano de área nos aliados; o jogador conserva a responsabilidade pelos rituais. [CP17D](QA-cp17d.md).

Personagens incapacitados poderão ser resgatados. A derrota de toda a equipe reiniciará o último checkpoint. Exemplo de cooperação: Jim combate, Sam identifica a fraqueza da criatura e Bob prepara a armadilha.

## 6. Ciclo principal de gameplay

Encontrar acontecimentos → viajar → investigar → identificar criaturas → preparar equipamentos → rastrear → combater → receber recompensas → evoluir → descobrir novos casos.

O jogador terá liberdade para interromper a campanha e realizar atividades secundárias.

A história principal de **A Lua de Silent Creek** inclui a investigação opcional [O nome no sino](QA-silent-creek.md). A equipe pode seguir a corrente na fazenda ou ler o caderno de Adélia. A segunda rota inclui o Bar do Riacho e um carrilhão na Igreja da Colina. O depoimento de Célia ou o livro de contas dá a sequência. Confirmar a libertação de Davi exige os dois vestígios no cemitério e a solução do carrilhão. Essa saída concede até seis pontos de reputação em Silent Creek uma única vez e abre o capítulo da mina. A caçada original segue disponível até a confirmação. A libertação não concede XP de caçada nem altera o saldo.

O caso opcional [O trem das 2h17](QA-raven-falls.md) liga a Estação da Serra ao Arquivo da Mina em Raven Falls. O jogador compara carro e horário do bilhete com as fichas dos mineiros e confere a gravação de um turno desaparecido. Lia Nunes e Bento Luz atendem em horários diferentes. Os documentos permanecem acessíveis durante as rondas e o descanso. A entrega da lista às famílias concede até seis pontos de reputação regional uma vez por campanha, com teto de 100. Identifica a folha de ponto de **Sangue na Mina** mesmo se o caso tiver sido encerrado antes do capítulo. O resgate permanece no pátio.

Em **A voz sob os trilhos**, o jogador explora a Galeria do Eco. O vagonete e o painel registram pistas em qualquer ordem. Na mesa de escuta, três fitas reproduzem sinais com transcrições equivalentes. A técnica Nara Reis trabalha de dia e o vigia Ivo Dias à noite. O livro de plantão permite continuar sem esperar por eles. A identificação da gravação vale pelo segundo vestígio do capítulo 5. As duas investigações são opcionais e o caminho original pelo pátio continua disponível.

Em [O negativo da colina](QA-foto-iris.md), a fita da mina leva Bob a desconfiar do sino de Silent Creek. O estúdio Foto Íris também pode ser descoberto pela estrada. As chapas da janela e do campanário identificam, respectivamente, o sacristão e a origem da voz no capítulo 6, **Vozes Emprestadas**. Podem ser combinadas com vestígios do pátio, em qualquer ordem. A proteção do hospedeiro permanece no pátio. A entrega na igreja é opcional e independe do destino do mapa dos selos. Confiar as chapas à paróquia ou à Sociedade do Véu rende até quatro pontos de reputação regional ou de facção, uma única vez e até o teto de 100. Inês e o epílogo recordam essa decisão.

O caso opcional **A última transmissão** começa perto de Mara Voss em Blackwood. Uma gravação da Rádio Aurora abre a conversa com Helena Leal. Preservar a intimidade da família aumenta a reputação local. Enviar uma cópia para investigação aumenta a relação com a Ordem dos Caçadores. Cada opção concede até oito pontos, limitada ao teto de 100 e disponível uma vez por campanha. O capítulo, o contrato e o saldo permanecem independentes. As falas são textuais e a gravação fica disponível para leitura no diário.

Na V2, a temporada mantém sete capítulos. As missões paralelas O hóspede sem nome e A rota das lanternas têm objetivos próprios em interiores e não ocupam os contratos. O boletim da missão Ruído na Estrada também pode ser lido na recepção. Jim e Sam começam juntos e conduzem os capítulos 1, 2, 4 e 6. Bob trabalha sozinho nos capítulos 3 e 5. Os três precisam se apresentar juntos para o encontro final de A Última Trilha. O diário identifica a formação de cada capítulo. Os contratos independentes continuam disponíveis para qualquer grupo.

Ao trocar de frente, o jogador retoma a posição do outro grupo. A equipe fora de cena conserva a saúde e deixa de ocupar o espaço jogável. Os personagens compartilham o diário e um sedã. Jim protege o parceiro no primeiro impacto de cada caçada quando está perto. Sam indica a direção de vestígios nos locais de caça. Os moradores oferecem informações e podem marcar a próxima parada no GPS.

Em [Sinal de retorno](QA-equipes.md), Jim e Sam gravam o chamado de um telefone sem linha. Bob decifra a sequência em outro ponto. A conclusão requer os três presentes e libera a identificação da voz da mina no capítulo 5, também disponível pela galeria. Bob volta à investigação solo após o reencontro. É possível concluir o caso lendo as transcrições. As pistas da missão permanecem no perfil e as posições dos grupos valem durante a sessão.

## 7. Mundo semiaberto

Cidades conectadas por rodovias, estradas rurais e caminhos alternativos.

| Cidade | Característica |
|---|---|
| Blackwood | Florestas e desaparecimentos |
| Silent Creek | Fazendas e fantasmas |
| Raven Falls | Minas e túneis subterrâneos |
| Ashfield | Cultos e demônios |
| Hollow Lake | Criaturas aquáticas |
| Red Valley | Desertos e lendas urbanas |
| New Salem | Bruxaria |
| Ironwood | Indústrias e vampiros |
| Deadwood | Cidade abandonada |
| Grayhaven | Centro urbano e conspirações |

As cidades possuirão bairros, estabelecimentos, habitantes, interiores, áreas rurais e pontos de interesse. Na Praça do Turno, os habitantes retomam suas rondas sem saltar de posição após uma obstrução. Criaturas em perseguição comum contornam obstáculos estáticos e animam as passadas conforme o deslocamento; as investidas anunciadas mantêm seu trajeto. [CP17E](QA-cp17e.md). Pedestres se afastam de criaturas visíveis e do sedã em movimento; os moradores da praça se encolhem mantendo as interações. [CP17F](QA-cp17f.md).

## 8. Locais exploráveis

Motéis e hotéis, bares e restaurantes, postos de combustível, hospitais e delegacias, igrejas e cemitérios, escolas e bibliotecas, lojas de armas, lojas ocultistas, oficinas, fazendas, mansões, florestas, cavernas, minas, fábricas abandonadas, esgotos, casas assombradas, bunkers secretos e dimensões sobrenaturais.

Na revisão [QA05 e QA06](QA05-06.md), o vapor no espelho do Motel Alvorada indica a ligação com o quarto 12. O jogador ainda precisa investigar a chave ou obter a duplicata. Abrir a torneira é opcional e não altera XP, saldo ou o número de pistas.

Na Prisão do Desfiladeiro, [A última carta](QA-cp17p.md) complementa O nome apagado. Uma inscrição na cela leva ao arquivo e a uma conversa com Inês Vale em Silent Creek. O jogador pode concluir a investigação depois de devolver a placa. A recompensa do cemitério permanece única.

## 9. Diretor dinâmico de acontecimentos

O sistema gerará casos utilizando combinações coerentes de criaturas, localizações, vítimas, testemunhas, evidências, recompensas, horários, clima, dificuldade, objetivos e consequências.

Cada missão deverá possuir uma solução válida e evidências suficientes. Casos ignorados poderão evoluir de manifestações estranhas para desaparecimentos, ataques recorrentes, criaturas estabelecidas e crises regionais, provocando fechamento de estabelecimentos e aumento do medo. Outros caçadores poderão resolver casos.

## 10. Tipos de missões

- Assassinatos misteriosos, desaparecimentos, caçadas, exorcismos fictícios e resgate de sobreviventes.
- Destruição de ninhos, proteção de moradores, escolta e investigação de cultos.
- Recuperação de artefatos, purificação de casas e perseguição de criaturas.
- Chefes, missões pessoais, contratos lendários e eventos aleatórios nas rodovias.

Missões descobertas por jornais, rádio, computadores, mensagens, testemunhas e exploração.

## 11. Sistema de investigação

O jogador deverá identificar criaturas através de evidências. Ferramentas: detector EMF, lanterna, câmera, gravador, termômetro, computador portátil, diário, kit de análise e detector sobrenatural.

Pistas como pegadas, marcas de garras, alterações de temperatura, símbolos, gravações, objetos amaldiçoados e depoimentos serão registradas em um quadro de investigação. Pistas falsas, testemunhas pouco confiáveis e criaturas disfarçadas poderão dificultar a identificação. Não será obrigatório coletar todas as pistas, mas uma investigação incompleta aumentará o risco.

No Foto Íris, o jogador alterna entre três enquadramentos fixos e ajusta a distância de foco. A imagem latente e uma indicação por escrito confirmam o ponto de nitidez. O retrato do manequim explica um falso indício. O álbum conserva cada descoberta e permite ver o negativo invertido. Este primeiro uso da câmera fica restrito ao tripé do estúdio.

### V2 · A voz da praça

Na Praça do Turno, as canecas que Bia guarda para dois mineiros indicam quem ainda está em perigo. Ao concluir a evacuação do Poço Nove, o jogador reencontra Lara e Davi em horários diferentes. A circulação muda durante as tempestades. Os dois balcões externos oferecem registros permanentes para quem chegou fora do expediente.

A leitura anotada por Lara e a correção de Davi permitem responder ao operador no receptor da praça. Silas aparece à noite e encerra a última chamada ao saber que os dois voltaram. Uma tentativa errada produz estática e permite nova sintonia. A recompensa é narrativa e persiste no perfil. [Percurso e horários](QA-praca-do-turno.md).

### V2 · Poço Nove

A energia restaurada em **Abaixo da linha** desperta o guincho da mina. No nível inferior, Lara e Davi pedem socorro em passarelas opostas. Os capacetes marcam as posições. A água reduz a velocidade e impede correr pelo centro. Cada sobrevivente libertado orienta o caçador e segue até o elevador.

Depois dos dois resgates, o Afogado lança ondas na direção do caçador. Para quebrar uma corrente é preciso bater no metal e escapar do círculo antes do impacto. A segunda fase encurta o aviso. A última corrente libera a drenagem. A missão termina ao subir com os mineiros. A recompensa é o acesso permanente ao poço seco. É possível recuar sem perder o progresso.

O resgate aceita a formação atual da equipe e preserva os casos do capítulo 5. [Roteiro de jogo](QA-poco-nove.md).

### V2 · Abaixo da linha

Os mineiros desligaram as bombas quando ouviram algo correndo pelos trilhos. A equipe pode restabelecer a energia da Galeria do Eco em uma missão paralela disponível também no capítulo 5. A mesa de escuta permanece acessível sem enfrentar as criaturas.

O jogador escolhe o primeiro ramal. O âmbar exige controlar a direção e a altura da luz. No azul, correr denuncia a posição e agachar permite mudar de direção sem produzir outra pista. Há avisos visuais e sonoros antes do golpe. As duas passagens transversais permitem recuar e trocar de lado. As criaturas só perseguem o caçador ativo dentro do próprio ramal. Um ataque sempre deixa ao menos 1 PV.

Cada painel acrescenta uma anotação em **N**. Os dois liberam a chave geral no verso da grade. A recompensa é permanente no perfil da campanha. A iluminação volta ao normal, as criaturas desaparecem e os trilhos ficam livres para exploração. [Percurso e controles](QA-abaixo-da-linha.md).

### V2 · O último apito

O detector EMF da equipe acompanha a pista do motel e localiza três manifestações ao ar livre em Raven Falls. A intensidade também é indicada pelo ritmo dos bipes. Na estação e no arquivo, a luz de um capacete conduz a dois sinais. As contagens dependem da semente da campanha. O jogador pode registrá-las em qualquer ordem, por áudio ou texto. Na galeria, a aparição de Elias pede que a equipe devolva o chamado pelo caminho de volta. Uma resposta incorreta conserva as duas gravações e traz uma pista sobre a ordem.

A chapa de Elias identifica a folha de ponto em Sangue na Mina, mesmo se encontrada antes do capítulo. A gravação e o resgate continuam necessários. Consulte [a rota de investigação](QA-ultimo-apito.md).

### V2 · Câmera de campo

Na área da caçada, o jogador a pé pode enquadrar o rastro principal ainda desconhecido entre 1 e 8 metros, desde que o caminho esteja livre. A lente aponta para o vestígio. Ajustar o foco revela uma imagem latente que varia conforme a espécie. O jogador compara a chapa e a descrição com duas leituras. Uma conclusão incorreta dá uma dica e permite nova tentativa. O acerto registra a mesma pista que a coleta presencial e pode deixar uma miniatura no diário.

A foto de campo serve nas quatro caçadas fixas com rastros e em contratos das cinco espécies. O Quarto 12, os capítulos da temporada e o tripé do Foto Íris conservam as próprias regras. O jogador ainda precisa cruzar o achado com outra fonte para identificar a ameaça. [Guia e verificação](QA-camera-de-campo.md).

### V2 · Rastros e instintos

Nas caçadas fixas, na temporada e nos contratos de Blackwood, o registro de campo mostra o nome e o símbolo da pista. Cada tipo de vestígio tem uma assinatura sonora e uma descrição escrita. A leitura das duas fontes permite antecipar um comportamento no encontro. A fonte alternativa dos contratos traz uma observação própria. Ela substitui a confirmação, mas o rastro principal continua necessário.

O diário recompõe os registros da caçada, do contrato vigente e da etapa ativa a partir do progresso gravado. O Quarto 12 mantém sua investigação específica. O bestiário permite ouvir os sinais das cinco espécies implementadas.

## 12. Bestiário

| Criatura | Mecânica principal |
|---|---|
| Fantasma | Objeto vinculado e purificação |
| Vampiro | Ninhos e regeneração |
| Lobisomem | Transformação e vulnerabilidade à prata |
| Demônio | Possessão e selos sobrenaturais |
| Wendigo | Perseguição e imitação de vozes |
| Bruxa | Maldições e artefatos |
| Metamorfo | Disfarces e infiltração |
| Espectro | Drenagem de energia |
| Djinn | Ilusões |
| Revenant | Retorno após a derrota |
| Ceifador corrompido | Manipulação de energia vital |
| Doppelgänger | Imitação de personagens |
| Gárgula | Atividade noturna |
| Leviatã | Infiltração humana |
| Poltergeist | Manipulação de objetos |
| Banshee | Ataques sobrenaturais sonoros |
| Cão infernal | Rastreamento e perseguição |
| Cavaleiro infernal | Combate de elite |
| Entidade ancestral | Manipulação regional |
| Criatura lendária | Mecânicas exclusivas |

Variantes comuns, raras, de elite, alfas e lendárias. Algumas criaturas serão eliminadas; outras poderão ser banidas, aprisionadas ou libertadas de maldições.

## 13. Inteligência artificial dos monstros

As criaturas poderão caçar habitantes, fugir, esconder-se, defender territórios, regenerar, preparar emboscadas, disfarçar-se, migrar entre regiões, reagir ao horário, reconhecer equipamentos perigosos, perseguir veículos e interferir nas investigações. Cada espécie possuirá comportamento próprio, evitando inimigos genéricos que apenas correm em direção ao jogador.

### V2 · Comportamentos em campo

O fantasma reaparece perto da chave e deixa uma marca de gelo antes de voltar. Os vampiros se revezam na perseguição e na guarda do ninho. O lobisomem transformado anuncia a trajetória da corrida e perde o equilíbrio se errar. A maldição do demônio fica onde surgiu, mesmo que o caçador se mova. O Wendigo imita uma voz no lado oposto à aproximação e alterna a passagem pelos flancos. O [guia de campo](QA-rastros.md) detalha os sinais, o efeito da luz e as formas de interromper cada comportamento.

## 14. Combate e movimentação

Movimentação em terceira pessoa, corrida, caminhada, agachamento, furtividade, esquivas, combate corpo a corpo, mira sobre o ombro, recarga, troca rápida de armas, cobertura, interação com objetos, finalizações cinematográficas opcionais, pontos fracos, resistências sobrenaturais e dano localizado simplificado.

Armas comuns poderão ser pouco eficientes contra determinadas criaturas. O equipamento adequado deverá produzir uma diferença perceptível no combate.

## 15. Arsenal

Pistolas, revólveres, escopetas, rifles, facões, adagas, bestas, armas ritualísticas, equipamentos de contenção, munições especiais, artefatos de proteção e armadilhas sobrenaturais.

Categorias: comum, profissional, rara, sobrenatural e lendária. Armas poderão ser compradas, encontradas, fabricadas ou recebidas como recompensas.

## 16. Melhorias das armas

Dano, precisão, velocidade de recarga, controle de recuo, capacidade de munição, durabilidade, acessórios, encantamentos e eficiência contra espécies específicas. A aparência poderá mudar conforme as melhorias. Armas antigas continuarão úteis quando aprimoradas.

## 17. Progressão RPG

Cada protagonista terá nível de 1 a 100. As habilidades evoluirão individualmente de 0 a 100 através de atividades relevantes.

| Habilidade | Evolução |
|---|---|
| Direção | Dirigir |
| Pistolas | Utilizar pistolas em combate |
| Escopetas | Utilizar escopetas |
| Rifles | Utilizar rifles |
| Corpo a corpo | Enfrentar criaturas |
| Resistência | Correr e combater |
| Investigação | Resolver casos |
| Ocultismo | Estudar e realizar rituais |
| Mecânica | Reparar veículos |
| Furtividade | Evitar detecção |
| Fabricação | Criar equipamentos |
| Sobrevivência | Superar situações perigosas |
| Caçada | Investigar e eliminar criaturas |

Pontos de habilidade desbloquearão vantagens permanentes. Atividades repetitivas sem desafio não deverão gerar experiência ilimitada. Especializações em combate, sobrevivência, investigação e ocultismo poderão ser combinadas livremente.

## 18. Domínio sobre criaturas

Cada espécie terá uma progressão de conhecimento própria. Investigar e enfrentar vampiros, por exemplo, aumentará a especialização contra vampiros.

Benefícios: identificação mais rápida, descoberta de pontos fracos, maior eficiência no combate, redução de efeitos negativos, acesso a equipamentos especializados e antecipação de ataques.

Uma criatura comum que inicialmente demora dois minutos para ser derrotada poderá ser vencida em poucos segundos por um veterano bem equipado. Os inimigos das regiões iniciais não aumentarão automaticamente de nível com o jogador; chefes e criaturas lendárias continuarão desafiadores.

## 19. Economia

Na V2 o carro da equipe é um sedã preto de quatro portas, inspirado no desenho dos sedãs americanos de 1967. A câmera inicial acompanha o carro por trás. O painel horizontal tem escala de 0 a 120 km/h, ponteiro, leitura digital, marcha, combustível, condição mecânica e autonomia. As instruções do GPS aparecem acima do instrumento.

A [cabine](QA-cabine.md) tem quatro lugares. **Y** alterna entre a vista externa e a do assento atual. É possível olhar para os lados, inclinar a vista e voltar ao centro com **Home**. Ao trocar de caçador com o veículo parado, a câmera acompanha o novo ocupante. Ao sair, volta à exploração a pé. Quem dirige move as mãos com o volante. Os passageiros apoiam os braços sobre as pernas. O painel interno mostra velocidade, combustível e sintonia do rádio.

Na escala do mapa, um tanque cheio rende 2.250 m. O sedã gasta 800 unidades por metro, 20% menos que as 1.000 anteriores. A capacidade e o desgaste mecânico permanecem iguais. Abaixo de 20% surge um aviso de reserva. Com o tanque vazio, **L** dá acesso ao socorro gratuito junto ao carro parado. O serviço completo mantém o preço fixo de $45. A opção fracionada adiciona até um quarto do tanque e cobra pela fração efetiva. A diária de $45 no motel ou na pousada restaura a vida de quem estiver no interior e avança até as próximas 06h30. A espera gratuita e o descanso imediato permanecem disponíveis.

Moeda fictícia baseada no dólar. O grupo começará com $500, um carro e equipamentos básicos. Fontes de renda: contratos de caçada, investigações, resgates, venda de artefatos, trabalhos para outros caçadores, missões secundárias, atividades em estabelecimentos e operações da organização de caçadores.

| Atividade | Recompensa proposta |
|---|---:|
| Investigação simples | $100–300 |
| Fantasma | $200–500 |
| Vampiro | $400–900 |
| Lobisomem | $500–1.200 |
| Demônio | $800–2.000 |
| Ninho de criaturas | $1.500–4.000 |
| Entidade lendária | $5.000–15.000 |

Valores variáveis conforme dificuldade, reputação, risco e condições regionais. Algumas missões oferecerão apenas equipamentos, informações ou benefícios.

## 20. Despesas e comércio

| Produto ou serviço | Preço inicial |
|---|---:|
| Combustível por abastecimento | $35–70 |
| Motel | $35–90 |
| Alimentação | $10–30 |
| Lanterna | $25 |
| Kit médico | $45 |
| Munição comum | $20 |
| Munição especial | $80 |
| Detector EMF | $180 |
| Pistola | $350 |
| Escopeta | $650 |
| Computador portátil | $850 |
| Rifle | $1.200 |
| Artefato raro | $1.500+ |
| Veículo usado | $4.500+ |

Comerciantes terão estoques, horários e preços dinâmicos. A reputação poderá gerar descontos. A economia não poderá impedir o jogador de continuar: sempre existirão formas de conseguir equipamentos básicos e dinheiro. Combustível e manutenção não devem tornar as viagens cansativas.

## 21. Veículos e direção

O grupo começará com um muscle car clássico preto. Outros veículos: caminhonetes, motocicletas, SUVs, sedãs, esportivos e furgões.

Funcionalidades: direção livre, combustível, danos, faróis, buzina, GPS, rádio, porta-malas funcional, passageiros, câmera interna e externa, garagens, compra e venda, customização.

A habilidade de direção influenciará controle, estabilidade e recuperação de derrapagens.

### V2 · Porta-malas do sedã

A pé, em segurança e perto do sedã parado, o jogador abre o compartimento com T ou pelo botão na tela. A câmera mostra a tampa abrindo e a maleta vermelha sai do compartimento ao iniciar [Ecos no acostamento](QA-resgate.md).

### V2 · A passageira da 17

O [rádio do sedã](QA-fm.md) liga a direção aos eventos de estrada da seção 29 e ao áudio da seção 40. A Aurora (91,7) divulga notícias locais e a Rota 17 (98,3) toca as faixas da pasta Radio em ordem alfabética dos arquivos, com repetição da lista, comandos de faixa e indicação de artista e título. A faixa original *Faróis na neblina* toca quando nenhum arquivo pode ser reproduzido. Uma voz em 107,9 pede carona. Ao parar perto do Motel Alvorada, o motorista encontra Lídia com uma mala vermelha. No Posto Pinheiro, a transmissão pública mobiliza outras famílias e muda os boletins da Aurora. Se o motorista escolher o canal privado, só a irmã responde. O diário guarda uma única decisão por campanha. O encontro é opcional e depende da sintonia escolhida.

## 22. Melhorias dos veículos

Motor, transmissão, freios, suspensão, pneus, tanque, resistência, faróis, porta-malas, proteção sobrenatural, pintura, rodas e interior. Cada veículo terá atributos de velocidade, aceleração, dirigibilidade, resistência e capacidade de armazenamento.

## 23. Propriedades

| Propriedade | Preço inicial |
|---|---:|
| Cabana | $8.000 |
| Garagem | $15.000 |
| Bunker | $25.000 |
| Fazenda operacional | $60.000 |

Propriedades poderão ser utilizadas como bases, depósitos e locais de descanso. Motéis permitem recuperação, pesquisa, troca de roupas, fabricação, armazenamento temporário e planejamento de viagens.

## 24. Bunker dos caçadores

Base principal do grupo. Instalações: garagem, arsenal, biblioteca, laboratório, oficina, enfermaria, quartos, sala de treinamento, central de investigações, depósito de artefatos, quadro de troféus e central de comunicação. Cada instalação poderá receber melhorias.

### V2 · Central de escuta

O bunker recebe um armário de componentes, arquivos de fitas, um painel de recados e uma mesa de rádio. O caso [A última entrega](QA-farol.md) ativa a central. Ela consulta os sinais das reservas da estrada na mesa ou pelo diário. Se o combustível ou o kit já tiver sido retirado nessa campanha, o registro informa a coleta. O kit transmite só à noite.

## 25. Fabricação e inventário

Coletar, comprar e reaproveitar recursos para fabricar equipamentos de investigação, armadilhas, itens de proteção, munições fictícias especiais, kits médicos, peças de veículos, artefatos e melhorias de equipamentos. Inventários individuais serão complementados pelo armazenamento compartilhado do veículo e das propriedades.

Na V2, o porta-malas compartilha 12 unidades de carga entre a dupla e Bob. Guardar uma ração, kit médico ou conjunto de peças retira uma unidade da mochila. É preciso retirar o item antes de usá-lo ou vendê-lo. A maleta de Vera tem lugar próprio e continua disponível com a carga cheia.

A montagem do farol de vigília combina uma lente âmbar da estrada com uma bobina guardada no bunker. A mesa de rádio possui um osciloscópio com ajuste de pulsos e ganho. Os dois controles aceitam teclado ou ponteiro e a referência também aparece em números. As peças são exclusivas do caso e a oficina comercial mantém seus projetos e preços.

## 26. Habitantes e reputação

NPCs possuirão rotinas simplificadas de trabalho, lazer e descanso. Cada cidade terá indicadores de segurança, medo, atividade sobrenatural, confiança nos protagonistas, presença policial e situação econômica. Decisões do jogador influenciarão esses indicadores. A polícia reagirá a agressões, invasões e utilização indevida de armas em público.

## 27. Facções

Ordem dos Caçadores, Sociedade do Véu, Culto do Último Selo, Conselho das Bruxas, Clãs de Vampiros, Guardiões Ancestrais e Mercadores de Artefatos. Cada facção possuirá interesses, missões, líderes, aliados e inimigos. O jogador poderá negociar, cooperar ou entrar em conflito com determinadas organizações.

## 28. Organização de caçadores

Na progressão avançada, será possível recrutar outros caçadores e funcionários e enviar equipes para investigar cidades, coletar informações e resolver contratos. Operações terão custos, riscos e recompensas. O jogador poderá participar pessoalmente de operações importantes.

### V2 · O pacto das cartas

Em [O pacto das cartas](QA-pacto.md), um contato de confiança examina o lacre no malote leste enquanto a equipe procura o carimbo a oeste. A combinação das pistas identifica a única carta autêntica. O parceiro fica reservado para o caso até a entrega. A equipe pode convidá-lo para a rede depois, desde que tenha relação não negativa com a facção dele. Jim e Sam continuam juntos e Bob pode retomar o caso sozinho.

A carta pode revelar uma passagem em Blackwood, proteger as testemunhas em Silent Creek ou identificar os mineiros de Raven Falls. A cidade e a facção escolhidas recebem até 12 pontos cada. A rival perde até seis. A rede exibe as variações e a probabilidade da próxima operação antes da confirmação. A Aurora intercala a notícia com os demais boletins locais. O desfecho é permanente nessa campanha e independente dos contratos patrocinados.

## 29. Eventos aleatórios

Carona fantasma, veículo abandonado, rádio possuído, criatura atravessando a estrada, posto misterioso, caçador ferido, acidente inexplicável, desaparecimento de moradores, estrada sobrenatural, perseguição noturna, ataque durante hospedagem e tempestade sobrenatural. Nem todo evento será necessariamente relacionado a monstros.

### V2 · Ecos no acostamento

A chamada de uma caçadora ferida leva a equipe até a Curva dos Pinheiros, entre o poste da Vigília e o motel. Duas figuras idênticas pedem a mesma maleta. A impressão na cera e as pulseiras dos dois pontos de socorro formam uma prova de identidade. A campanha determina a numeração e o lado de Vera. A equipe pode retomar o caso pelo diário depois de trocar de grupo ou sair do jogo.

### V2 · A última entrega

Um poste apagado entre o malote e a Curva dos Pinheiros continua emitindo uma luz âmbar. A equipe recupera a lente, monta um farol no bunker e volta ao acostamento. Sob a luz verde, as pegadas do carteiro revelam a mala com uma carta de amanhã e uma fita de coordenadas. O percurso varia com a campanha e pode ser retomado em outro grupo. Montar o farol e investigar a mala treinam as habilidades dos participantes ativos.

## 30. Ciclo de dia, noite e clima

Amanhecer, dia, entardecer, noite, chuva, tempestades, neblina e neve em regiões específicas. Determinadas criaturas serão mais ativas em horários específicos. O clima afetará visibilidade, direção, rastreamento e atmosfera, sem comprometer a jogabilidade.

## 31. Terror e sanidade

Manifestações sobrenaturais poderão provocar ilusões, ruídos, visões, interferências, perda temporária de concentração e alterações na percepção do ambiente. O sistema deverá criar tensão sem retirar excessivamente o controle do jogador. Descanso, proteção e habilidades reduzirão os efeitos.

## 32. Campanha principal

- **Temporada 1 — O despertar:** apresentação de Jim, Sam e Bob; primeiros casos e símbolos misteriosos.
- **Temporada 2 — Sangue e sombras:** clãs de vampiros, metamorfos e organizações infiltradas nas cidades.
- **Temporada 3 — A ruptura:** possessões, portais e descoberta dos selos sobrenaturais.
- **Temporada 4 — A guerra oculta:** conflitos entre facções, expansão do bunker e recrutamento de caçadores.
- **Temporada 5 — O último selo:** confronto com entidades ancestrais e diferentes finais conforme as decisões.

## 33. Chefes

Chefes possuirão arenas, habilidades, fases e fraquezas próprias: O Wendigo Branco, O Rei dos Vampiros, A Bruxa de New Salem, O Cavaleiro do Abismo, O Leviatã Primordial e O Senhor dos Selos. Alguns confrontos exigirão ações coordenadas dos três protagonistas.

## 34. Escolhas e consequências

Nem toda criatura será maligna. Será possível poupar criaturas, libertar vítimas, negociar, destruir ou preservar artefatos, escolher aliados, salvar testemunhas e alterar o destino de cidades. Essas escolhas modificarão recompensas, relacionamentos e finais.

Em *Ecos no acostamento*, identificar Vera na primeira entrega rende quatro pontos de confiança em Blackwood. Entregar a maleta ao eco revela a imitação. Ainda é possível completar o resgate e ganhar dois pontos. A confiança tem teto de 100 e o bônus só ocorre uma vez. A Rádio Aurora noticia o desfecho na região.

## 35. Atividades secundárias

Sinuca, competições de tiro fictícias, corridas clandestinas dentro do jogo, coleção de veículos, busca de tesouros, exploração de locais abandonados, coleção de livros, recuperação de carros raros, caçadas lendárias, decoração das propriedades e descoberta de histórias ocultas.

## 36. HUD e interface

### V2 · [Abertura da Rodovia 17](QA-abertura.md)

Jim dirige o sedã preto e Sam segue ao lado. A partir do episódio 3, alguns planos acompanham Bob em seu próprio sedã vinho com bagageiro. Os planos duram de 10 a 20 segundos. A viagem começa entre pinheiros ao entardecer. O jogador pode consultar a campanha, o diário e o bestiário durante a abertura. Cena, clima, aparições e rádio da viagem não consomem combustível nem alteram o tempo da história.

No [Modo Viagem](QA-viagem.md), o jogador acompanha o sedã sem os botões da campanha, fixa uma das oito câmeras de acompanhamento ou mantém a montagem automática. O hodômetro indica a distância da abertura. É possível congelar a cena, mudar de câmera e salvar a foto no aparelho. A rádio continua disponível durante a pausa da imagem. A viagem não altera o perfil da campanha.

A fazenda e o cemitério entram na sequência a partir do episódio 4. Raven Falls, a fundição e os arredores da mina aparecem a partir do episódio 5. Espécies ainda não identificadas ficam fora do bestiário do menu. A configuração de movimento reduzido fixa o plano.

Ao voltar ao menu, a campanha fica suspensa. Continuar a mesma sessão preserva a posição em memória. Em nova sessão, Continuar história e Carregar campanha leem o último ponto válido ao ar livre do perfil, com o veículo parado. Salvar durante um combate ou em um interior preserva o ponto externo anterior. O estado de missões, as pistas e a economia usam os registros normais da campanha.

Minimapa, GPS, velocímetro, objetivos recolhíveis, vida dos três protagonistas, resistência, munição, dinheiro, detector sobrenatural, menu radial de equipamentos, seleção de personagem, diário, quadro de investigação, bestiário, inventário, árvore de habilidades, mapa regional e gerenciamento de propriedades. Interface profissional, discreta e adaptada à atmosfera de terror.

## 37. Controles e acessibilidade

As [opções de mira e legendas](QA-cp17q.md) ficam nas configurações da campanha. O jogador pode consultar as últimas 12 falas no menu de pausa. A velocidade da mira pode variar entre 25% e 125% da sensibilidade da câmera.

Na campanha Web, dispositivos com tela de toque recebem um controle de movimento e botões para interação, carro, portas, equipamentos, seleção de caçador, investigação, resgate e combate. Arraste o cenário para olhar. Mantenha Mira e Atirar pressionados para disparar; soltar ou abrir um painel interrompe a ação. No carro, o controle de movimento acelera, freia, dá ré e esterça. A validação em Android físico permanece pendente.

Teclado e mouse, gamepad, remapeamento de controles, sensibilidade ajustável, assistência de mira opcional, legendas, ajuste de tamanho da HUD, volume independente, redução de efeitos luminosos, configuração de dificuldade e opções para reduzir tremores de câmera.

Na versão Web, a saída da captura do cursor interrompe a mira mesmo quando a entrada e a saída ocorrem antes da primeira atualização da câmera. Uma nova pressão de Z permite retomar o controle. A recusa da captura pelo navegador mantém o controle por arraste.

## 38. Salvamento

Salvamento automático, salvamento manual em locais seguros, checkpoints, múltiplos perfis, exportação e importação de saves, recuperação de salvamento anterior e versionamento de dados. O progresso dos três personagens, cidades, propriedades, veículos, habilidades, economia e missões será persistente.

## 39. Direção artística

Estética realista estilizada, cinematográfica e sombria. Priorizar estradas solitárias, florestas, iluminação de postes, motéis com letreiros luminosos, interiores atmosféricos, veículos detalhados, personagens 3D com animações, criaturas visualmente distintas e efeitos sobrenaturais. Evitar dependência excessiva de modelos procedurais simplificados.

## 40. Áudio

Rock original durante viagens, rádio com notícias, conversas entre protagonistas, sons específicos das criaturas, áudio espacial, trilha dinâmica de investigação e combate, sons ambientais e interferências sobrenaturais. A música reagirá ao perigo e à situação narrativa.

## 41. Arquitetura técnica

Separar o jogo em módulos independentes: Core, World, Cities, Characters, Animation, Vehicles, Combat, MonsterAI, CompanionAI, Investigation, MissionDirector, Economy, Inventory, Crafting, Progression, Factions, Audio, UI, SaveSystem e Performance. Não concentrar todo o código em um único arquivo.

## 42. Otimização

Priorizar hardware de entrada, incluindo GTX 1050.

- Carregamento de regiões por setores; streaming de modelos e texturas; carregamento de interiores sob demanda.
- LOD, frustum culling, InstancedMesh, reaproveitamento de geometrias, compartilhamento de materiais e redução de draw calls.
- Atlas de texturas, WebP, KTX2/Basis Universal quando compatível e compressão de modelos GLB.
- Object pooling, sombras adaptativas, IA simplificada em regiões distantes e configurações gráficas escaláveis.

A [CP17V](QA-cp17v.md) traz quatro estilos para os pedestres comuns, com reação à chuva e prioridade para fuga. As novas carrocerias de trânsito são visuais e preservam colisões e regras de direção.

A [CP17U](QA-cp17u.md) mantém a vegetação parcialmente visível, colisões e objetivos durante as mudanças de câmera.

A [CP17T](QA-cp17t.md) preserva a iluminação visível nas bordas da câmera, o alcance dos faróis e as regras de chuva.

A [CP17S](QA-cp17s.md) mantém a aparência e os mapas em 2K de Jim, reduzindo o armazenamento dos canais não utilizados e mantendo o caminho de fallback.

A [CP17R](QA-cp17r.md) melhora a apresentação de falhas de abertura e acrescenta diagnóstico local opcional dos intervalos de quadros, sem mudar o perfil gráfico, regras ou salvamento.

Meta: buscar 30 FPS estáveis no perfil baixo e 60 FPS quando o hardware permitir, mediante testes reais.

## 43. Roadmap

| Versão | Checkpoint |
|---|---|
| V0.1 | Arquitetura, Jim, Sam, Bob e movimentação |
| V0.2 | Primeira cidade, rodovias e veículo |
| V0.3 | Alternância de personagens e IA dos companheiros |
| V0.4 | Armas, combate e animações |
| V0.5 | Investigação e bestiário |
| V0.6 | Primeiras cinco espécies |
| V0.7 | Diretor dinâmico de missões |
| V0.8 | Economia e estabelecimentos |
| V0.9 | Progressão, fabricação e melhorias |
| V0.10 | Três cidades completas |
| V0.11 | Eventos rodoviários e clima |
| V0.12 | Bunker e propriedades |
| V0.13 | Facções e reputação |
| V0.14 | Chefes e campanha |
| V0.15 | Otimização e polimento |
| V1.0 | Primeira temporada completa |
| V1.5 | Expansão de cidades e criaturas |
| V2.0 do jogo | Cooperativo e temporadas adicionais |

## 44. Critérios de aprovação

Cada checkpoint deverá preservar funcionalidades anteriores, não introduzir erros críticos, possuir testes dos sistemas implementados, verificar IA e salvamentos, medir desempenho e consumo de memória, verificar compatibilidade com GitHub Pages, atualizar README, GDD e changelog e ser integrado à branch main somente após validação.

## 45. Objetivo final

Criar uma experiência sobrenatural dinâmica, na qual o jogador possa viver como um caçador, viajar livremente, investigar acontecimentos, enfrentar monstros, ganhar dinheiro, comprar propriedades e evoluir três protagonistas durante centenas de possíveis casos. O mundo deverá oferecer atividades relevantes mesmo após a conclusão da campanha principal.

A prioridade é uma primeira cidade funcional, os três protagonistas, o carro e uma caçada completa; depois, expandir o mundo reaproveitando sistemas, modelos e texturas, sem sacrificar qualidade ou desempenho.

---

**Integração com pré-produção 1.0:** consulte [ROADMAP](ROADMAP.md) para sequência canônica detalhada (CP00 em diante), [BALANCE](BALANCE.md) para parâmetros econômicos e XP, [TDD](TDD.md) para arquitetura e [PERFORMANCE](PERFORMANCE.md) e [ASSETS](ASSETS.md) para regras obrigatórias de otimização. [TESTING](TESTING.md) e [AGENTS](../AGENTS.md) definem a aprovação. As aptidões iniciais são afinidades, não níveis de habilidade já dominados. O GDD V2.0 permanece a base de gameplay; os complementos são propostas técnicas e de produção, sem afirmar implementação.

Na [CP17W](QA-cp17w.md), uma viajante reaparece em três trechos da Rodovia 17. A equipe reconhece a mala e a lanterna a cada encontro. O jogador pode investigar de perto ou seguir viagem sem perder progresso.

Na [CP17X](QA-cp17x.md), a Frequência 17 anuncia um carro fantasma. Manter a velocidade alta abre distância e desacelerar permite ouvir o último relato do motorista. A perseguição é opcional e não afeta contratos ou recursos.
