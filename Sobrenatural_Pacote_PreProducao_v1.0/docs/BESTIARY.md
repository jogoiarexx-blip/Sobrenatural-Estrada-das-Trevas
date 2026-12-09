# BESTIARY — Criaturas e regras de caçada

Todas as criaturas, fraquezas, rituais e equipamentos abaixo são mecânicas fictícias de jogo. As cinco primeiras espécies formam o MVP. Não converter lendas em alegações reais.

| Espécie | Evidências (mínimo 2 corroborantes) | Comportamento | Resolução / contrajogo |
|---|---|---|---|
| Fantasma | queda de temperatura, EMF, objeto vinculado | manifesta e some | localizar vínculo, purificar; conter temporariamente |
| Vampiro | marcas, sangue, atividade noturna | caça em grupo, regenera, foge | equipamento de caça especializado e impedir regeneração |
| Lobisomem | pegadas, garras, testemunho de transformação | perseguição, transformação | munição fictícia de prata; alternativa de cura em casos específicos |
| Demônio | enxofre fictício, símbolos, voz alterada | possui NPCs, manipula | selo e ritual de banimento; salvar hospedeiro |
| Wendigo | garras, vozes imitadas, trilha na floresta | embosca e arrasta vítimas | resgate, contramedida ígnea fictícia, confronto |
| Bruxa | símbolos, artefatos, maldição | prepara ilusões e maldições | romper artefato ou negociar |
| Metamorfo | relatos incompatíveis, resíduos, duplicatas | infiltra-se entre moradores | confirmar identidade e prata fictícia |
| Espectro | frio, fadiga inexplicável | drena energia | arma ritualizada, proteção |
| Djinn | relatos oníricos, distorções | cria ilusões | artefato de ancoragem, libertar vítimas |
| Revenant | retornos, vínculo, rastros | revive após derrota | romper vínculo |
| Ceifador corrompido | distorção vital, relógios parados | manipula energia | ritual de banimento |
| Doppelgänger | duplicatas, memória inconsistente | imita aliados | prova de identidade sobrenatural |
| Gárgula | marcas de pedra, atividade noturna | imóvel de dia | runas de ruptura |
| Leviatã | resíduos anômalos, identidades múltiplas | infiltração coordenada | fraqueza revelada na campanha |
| Poltergeist | objetos movidos, EMF | arremessa objetos | âncora de manifestação |
| Banshee | gravação, relatos, vibrações | ataques sonoros | proteção fictícia e interrupção |
| Cão infernal | rastros, distorção, marca | persegue e flanqueia | revelar presença e conter |
| Cavaleiro infernal | runas, vestígios, presença | elite defensiva | quebrar proteção e selar |
| Entidade ancestral | clima anômalo, selos, relatos regionais | influencia cidades | investigação multi-região, ritual |
| Criatura lendária | conjunto exclusivo de pistas | padrão de chefe único | resolução específica do contrato |

## Modelo de IA

Estados: dormente, patrulha, caça, suspeita, alerta, ataque, fuga, recuperação, resolução. Percepção por visão/som/área, memória curta do último avistamento, cooldown de ataque e telegraph legível. Cada espécie sobrescreve transições: fantasma não usa perseguição terrestre genérica; vampiro recua e procura ninho; metamorfo mantém disfarce fora de perigo; Wendigo alterna emboscada e fuga. Evitar conhecimento onisciente da posição do jogador. Se agente travar, recalcular rota e usar recuperação segura. Morto/resolvido não volta sem mecânica explícita de espécie.

## Geração de casos

Definições de espécie têm tags de habitat, horários, pool de evidências, condições de finalização, resistências, recompensas e âncoras. Caso escolhe pelo menos dois canais independentes de pista e uma pista alternativa. Pistas enganosas não tornam a solução impossível. Não criar vítima essencial inacessível; assegurar recursos mínimos no mapa. Caso de possessão diferencia derrotar a entidade de ferir hospedeiro. Registrar consequências e pagamento único.

## Progressão por espécie

Conhecimento 0–100 compartilhado como lore registrado; domínio prático individual por experiência relevante. Desbloqueios em 25/50/75/100: melhor hipótese, previsão de ataque, acesso a contraequipamento, especialização. Conhecimento não substitui condição de finalização. Variantes comum, rara, elite, alfa e lendária; habitats e dificuldade próprios, sem escala automática global com nível do jogador. Valores em BALANCE.

## Chefes e encontros

Wendigo Branco (floresta, resgate + emboscadas), Rei dos Vampiros (ninho, reforços limitados), Bruxa de New Salem (ilusões e artefatos), Cavaleiro do Abismo (proteção em fases), Leviatã Primordial (infiltração e descoberta), Senhor dos Selos (campanha, ações coordenadas). Cada chefe precisa de sinais, janelas de reação, checkpoint, condição de derrota, recompensa única e alternativa se companheiro incapacitado. Não exigir três humanos para campanha solo.
