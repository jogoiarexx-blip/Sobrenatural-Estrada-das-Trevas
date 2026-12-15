# WORLD DESIGN — Cidades, rodovias e interiores

Escopo: dez cidades fictícias. Layouts e dimensões são propostas. Priorizar três cidades no primeiro lançamento; demais por expansão. Coordenadas locais em metros, mapa macro em quilômetros; distâncias comprimidas para diversão. Sem reproduzir cidade real ou mapa de outro jogo.

## Regiões e expansão

| Cidade | Distritos/locais-chave | Ameaça típica | Tamanho jogável inicial proposto |
|---|---|---|---|
| Blackwood | centro, motel, posto, floresta, cabana, delegacia | Wendigo/fantasma | 0,8×0,8 km + bosque |
| Silent Creek | fazendas, igreja, cemitério, casas, bar, Foto Íris | fantasma/lobisomem | 0,7×0,7 km + rural |
| Raven Falls | mineração, vila, ponte, túneis, oficina | vampiro/revenant | 0,8×0,7 km + mina |
| Ashfield | praça, templo, hospital | demônio | expansão |
| Hollow Lake | lago, marina, chalés | espectro/entidade aquática | expansão |
| Red Valley | deserto, posto remoto, motel | lendas rodoviárias | expansão |
| New Salem | bairro histórico, biblioteca, mansões | bruxa | expansão |
| Ironwood | fábricas, ferrovia, galpões | vampiro | expansão |
| Deadwood | ruínas, ruas interditadas, bunker | poltergeist | expansão |
| Grayhaven | centro, subúrbios, esgoto, hospitais | metamorfo/Leviatã | expansão |

## Rede de rodovias

Núcleo inicial: Blackwood ↔ Silent Creek (3 km), Blackwood ↔ Raven Falls (4 km), Silent Creek ↔ Raven Falls (5 km). Caminhos alternativos de terra de 1–2 km, atalhos desbloqueáveis, sinalização e marcos. Expansão: Raven Falls liga Ashfield e Ironwood; Silent Creek liga Hollow Lake e New Salem; Blackwood liga Red Valley via desvio; Deadwood liga Ironwood; Grayhaven conecta Ashfield e New Salem. Viagens iniciais de 2–5 minutos, não preencher distâncias com vazio. Usar estrada curva, relevo, pontes, acostamento, postos e áreas de descanso. GPS usa grafo de vias e recalcula rota, respeitando bloqueios. Viagem rápida opcional depois de visitar destino e em segurança, sem invalidar casos.

## Blackwood — vertical slice

Centro com duas avenidas e 4–6 ruas conectadas; ruas secundárias em loop, praça, estacionamento. Motel e posto na saída da rodovia; oficina e comércio próximos; delegacia e biblioteca no centro. Floresta separada por trilha e riacho; cabana abandonada com duas entradas; esconderijo do Wendigo em gruta. Garantir percurso a pé, carro, ida/volta e resgate. No CP03 entregar pelo menos motel, posto e cabana com interior funcional; outros abrem por checkpoint. Casas decorativas claramente não interativas, sem falsa promessa de entrada.

## Regras de interiores e navegação

Âncoras para entradas, portas, NPCs, evidências e combates. Cada interior jogável tem acesso e saída válidos, iluminação navegável, colisão e navegação dos companheiros; não prender o jogador ao fechar missão. Interior carregado sob demanda; transição mascarada por porta curta, sem teleportar aliados arbitrariamente. A IA usa grafo de ruas e navmesh/grade local; veículos usam faixas, cruzamentos e nós de estacionamento. Travessia de setores preserva assentos e objetivos.

## Simulação de cidade

Cada cidade armazena medo, segurança, reputação, atividade sobrenatural e estoques. Rotinas de NPC por faixa horária: casa, trabalho, comércio, descanso. Preservar NPCs essenciais a missões; se indisponíveis, oferecer depoimento alternativo. Horários de lojas afixados; fornecedor de emergência e abrigo inicial evitam bloqueio econômico. Trânsito leve e pedestres densos apenas perto do jogador. Polícia reage a ações públicas; evitar sistema policial gigante antes do loop principal.

## Streaming

Setores de 128 m, identificadores estáveis e vizinhança pré-calculada. Render próximo, HLOD distante, simulação abstrata fora do raio. Prefetch baseado em velocidade e próximo trecho do GPS. Colisão crítica priorizada. Agrupar módulos estáticos e instâncias por setor/material; não fundir cidade inteira. Catálogo compartilhado de fachada, poste, telhado, calçada, asfalto, mobiliário e árvores. Não duplicar a mesma textura para cada cidade. Teste de rota e repetição em PERFORMANCE/TESTING.

## Critérios de qualidade

Cada expansão precisa de rota principal e alternativa, ao menos um hub seguro, comércio útil, três âncoras de caso, locais reconhecíveis, entradas funcionais e mapa GPS correto. Nenhum caso deve apontar para setor não carregável, local inexistente ou NPC permanentemente ausente. Validar dia/noite, travessia rápida, colisão, navegação dos três e save/reload.
