# ROADMAP — Checkpoints canônicos

O estado inicial era somente documentação. O [relatório do CP00](CP00.md) reúne as evidências da preparação. CPs são etapas de implementação, não promessa de data. Correspondência com versões do GDD abaixo; CP00 precede a V0.1. Não confundir versão 2.0 do GDD com versão do jogo.

| CP / versão | Entrega principal | Critério de saída mínimo |
|---|---|---|
| CP00 / preparação | Inventário, stack, estrutura modular, scripts, CI, manifestos | typecheck, teste inicial, build e preview; base path; changelog |
| CP01 / V0.1 | Jim, Sam, Bob, câmera, movimento, input | 3 IDs jogáveis, movimento/colisão, idle, teclado e gamepad básico |
| CP02 / V0.2a | carro, direção, passageiros | entrar/sair, assentos exclusivos, direção, colisão, câmera, GPS inicial |
| CP03 / V0.2b | Blackwood, rodovia, motel, posto, cabana | rota completa, interiores, setores e prefetch sem buracos |
| CP04 / V0.3 | troca de protagonista, IA de companheiros | seguir, ordens, embarcar, resgatar, trocar sem reset de vida |
| CP05 / V0.4 | combate, armas, animações | mira, recarga, dano, esquiva, estados, HUD funcional |
| CP06 / V0.5 | investigação, diário, bestiário | pistas, hipóteses, alternativas, registro persistente |
| CP07 / V0.6 | cinco espécies | fantasma, vampiro, lobisomem, demônio, Wendigo com resoluções distintas |
| CP08 / V0.7 | diretor dinâmico, eventos e recompensa | 1.000 seeds sem casos insolúveis nos templates testados, pagamento único, save/load |
| CP09 / V0.8 | economia, comércio, motel, oficina | compra/venda, estoque, combustível, recuperação sem dinheiro |
| CP10 / V0.9 | progressão, armas, veículos, crafting | XP por uso, domínio por espécie, perks, upgrades, persistência |
| CP11 / V0.10 | Silent Creek e Raven Falls | três cidades conectadas, GPS, rotas e interiores; reuso de assets |
| CP12 / V0.11 | clima, dia/noite, eventos rodoviários | mudanças coerentes e impacto na IA, sem bloqueio de caso |
| CP13 / V0.12 | bunker, propriedades | compra/desbloqueio, armazenamento, melhoria, recuperação de save |
| CP14 / V0.13 | facções, reputação, NPCs, rede de caçadores | relações persistentes, contratos e consequências; operação de equipe limitada |
| CP15 / V0.14 | chefes e história da temporada 1 | sete casos narrativos, escolhas, final e pós-campanha |
| CP16 / V0.15 | polimento, acessibilidade e performance | testes de regressão, orçamento medido, perfis, revisão visual |
| CP17 / V1.0 | lançamento temporada 1 | build reproduzível, campanha completa, documentação, deploy verificado |
| CP18 / V1.5 | cidades restantes, criaturas, temporadas 2–5 em etapas | cada região/temporada aprovada individualmente; sem placeholders como final |
| CP19 / V2.0 | coop até três jogadores e conteúdo adicional | spike de rede, autoridade/sincronização, reconexão e testes; aprovação independente |

O CP14 introduziu relações persistentes com facções, reputação regional, contatos e operações da rede de caçadores. Veja a [validação da V0.13](CP14.md). O [CP15](CP15.md) implementa a primeira temporada em validação. O [CP16](CP16.md) acrescenta gráficos, texturas compartilhadas, uma investigação noturna e [três bairros](CP16-bairros.md) com [vida nas ruas](CP16-vida.md) e [colisões de trânsito](CP16-transito.md). O [CP16.5](CP16-imersao.md) integra a interface RV01 à campanha. A validação de acessibilidade e hardware continua pendente.

## Revisão antes do lançamento

- CP17A: abertura e interface por toque, com correção do primeiro quadro de Jim ([QA](QA-cp17a.md)).
- CP17B: primeira melhoria dos modelos procedurais e das animações de Sam e Bob ([QA](QA-cp17b.md)). A equivalência com o GLB de Jim depende de modelos autorais individuais.
- CP17C: ordens de investigação e cobertura no campo ([QA](QA-cp17c.md)).
- CP17D: esquivas, proteção do líder e reação de criaturas ao apoio ([QA](QA-cp17d.md)).
- CP17E: locomoção procedural, desvios de criaturas e continuidade das rotinas dos moradores ([QA](QA-cp17e.md)).
- CP17F: reação local a perigos, visibilidade progressiva, streaming por emenda e pré-aquecimento de shaders ([QA](QA-cp17f.md)).
- CP17I: streaming de viagens, priorização de setores, indexação de prédios e correção de concorrência na mina ([QA](QA-cp17i.md)).
- CP17H: lotes de criaturas, silhueta do sedã e cadência de animação de companheiros ([QA](QA-cp17h.md)).
- CP17G: variantes da lanterna e dos interiores, suspensão de filtragem externa e estabilidade de recursos em travessias de portais ([QA](QA-cp17g.md)).
- CP17J: atmosfera, iluminação, reflexo analítico e neblina baixa sem novos passes ([QA](QA-cp17j.md)).
- CP17K acrescenta [postos, prisão e investigação no cemitério](QA-cp17k.md), iluminação contextual e efeitos de combate.
- CP17L otimiza a renderização e verifica a equivalência dos setores em movimento ([QA](QA-cp17l.md)).

- CP17M corrige redimensionamentos redundantes e amplia o diagnóstico de travadas ([QA](QA-cp17m.md)).
- CP17N melhora combate, animação e cobertura da equipe ([QA](QA-cp17n.md)).
- CP17O integra direção progressiva, previsão de viagem e acompanhamento de tarefas longas ([QA](QA-cp17o.md)).
- CP17P amplia O nome apagado com a investigação opcional [A última carta](QA-cp17p.md).
- CP17Q amplia o acesso às falas e permite ajustar a mira ([QA](QA-cp17q.md)).

- CP17V introduz variação de pedestres, comportamento sob chuva, carrocerias e fachadas residenciais ([QA](QA-cp17v.md)).
- CP17W acrescenta encontros sobrenaturais na Rodovia 17 ([QA](QA-cp17w.md)).
- CP17X introduz a perseguição e as transmissões da [Frequência 17](QA-cp17x.md).
- CP17U reúne as copas em dois lotes no setor inicial e filtra a vegetação encoberta ([QA](QA-cp17u.md)).
- CP17T cobre abertura em paralelo e iluminação noturna com verificação de câmera e chuva ([QA](QA-cp17t.md)).
- CP17S otimiza os canais do material de Jim sem redimensionar texturas, com estimativa de memória e comparação A/B no navegador ([QA](QA-cp17s.md)).
- CP17R corrige a interface de recuperação e separa o diagnóstico de CPU por etapa; inclui relatório curto no CI e travessia longa sob demanda ([QA](QA-cp17r.md)).

- Próximo: validar sessões de dezenas de minutos e GTX 1050 física, refinar animações e efeitos de combate não pré-aquecidos.

## Primeira fatia jogável prioritária

Ao final de CP08, deve ser possível iniciar novo jogo, dirigir com a equipe, chegar a Blackwood, descobrir caso, investigar, preparar ferramentas, derrotar/resolver uma criatura, receber recompensa uma vez, salvar e retornar. CP09–10 ampliam economia e evolução. Qualidade do loop acima de quantidade de cidades. Não esperar CP16 para otimizar: PERFORMANCE aplica desde CP00.

## Dependências e riscos

- Física e assentos antes de streaming rodoviário; streaming antes de expandir mapa.
- Pistas e finalização antes de geração procedural; dados e transações antes de economia.
- Rig e animações compartilhados antes de multiplicar NPCs; orçamento por setor antes de novos bairros.
- Coop não é requisito do MVP, nem garantido por hospedagem estática; avaliar infraestrutura e segurança.
- Se bloqueado por assets, usar placeholder identificado e registrar pendência; não dar checkpoint visual como final.

## Registro obrigatório por checkpoint

Objetivo, requisitos vinculados, arquivos, critérios cumpridos/não cumpridos, comandos e resultados reais, benchmark ou não medido, risco, hash, status de CI/deploy, pendências. Testes e regras em TESTING/AGENTS. Integrar à main apenas com autorização e validação. O roadmap é atualizado com evidências, não com porcentagens arbitrárias.
