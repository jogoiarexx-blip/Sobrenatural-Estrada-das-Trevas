# BALANCE — Economia, progressão e combate

Valores iniciais de design, sujeitos a playtest. Moeda fictícia em dólares; internamente usar centavos inteiros. GDD contém as faixas de referência.

## Economia

Começo: $500 compartilhados, carro clássico, abrigo inicial, equipamentos básicos e acesso a caso introdutório. Recompensa de caso tem base por espécie, fator de risco (0,85–1,25), bônus de resgate/evidências de até 20% e reputação moderada. Valor contratado fica congelado ao aceitar; falha não paga integralmente. Transação atômica com settlementId, evitando duplicação via reload. Casos sem dinheiro podem oferecer hospedagem, informação ou equipamento, sinalizados antes de aceitar.

| Contrato | Faixa-base | Exemplo de custo | Lucro exemplo |
|---|---:|---:|---:|
| Investigação | $100–300 | $45 | $155 sobre $200 |
| Fantasma | $200–500 | $90 | $260 sobre $350 |
| Vampiro | $400–900 | $175 | $475 sobre $650 |
| Lobisomem | $500–1.200 | $400 | $800 sobre $1.200 |
| Demônio | $800–2.000 | $400 | $1.000 sobre $1.400 |
| Ninho | $1.500–4.000 | $700 | $1.800 sobre $2.500 |
| Lendário | $5.000–15.000 | $2.000 | $8.000 sobre $10.000 |

Custos: combustível $35–70 por abastecimento, motel $35–90, alimentação $10–30, sal fictício $10, água ritual $15, lanterna $25, kit médico $45, munição comum $20/pacote, especial $80/pacote, EMF $180, pistola $350, escopeta $650, computador $850, rifle $1.200, artefato raro $1.500+, carro usado $4.500+. Quantidades por pacote parametrizadas (inicial: comum 30, especial 10). Comprar não exige dinheiro real. Estoque regional renova por dia de jogo; preços limitados a 0,8–1,25× base, desconto de reputação até 15%. Vender itens por 40–65% do preço-base, impedir arbitragem infinita. Não vender item indispensável sem alternativa acessível.

Propriedades: cabana $8.000, garagem $15.000, bunker $25.000, fazenda $60.000. Bunker também desbloqueia pela história; custo representa aquisição/instalação, acesso básico narrativo não bloqueado por falta de dinheiro. Melhorias custam $500–5.000; operações de equipes têm custo e risco, rendimento limitado por tempo de jogo, sem renda offline obrigatória. Sinuca em bar opcional com prêmio fictício limitado; sem apostas de dinheiro real. Sem microtransações necessárias.

Se saldo zerar: contrato introdutório repetível com variação, abrigo gratuito, suprimentos mínimos e recuperação/guincho de emergência. Combustível deve incentivar paradas, não bloquear campanha; autonomia inicial alvo de 35–50 km de jogo por tanque (ajustar à escala do mapa). Desgaste por evento relevante, sem deterioração excessiva. Objetivo: maioria dos casos bem resolvidos tem margem de 55–75%; falhas têm custo moderado.

## Níveis, habilidades e reputação

Níveis individuais 1–100. XP para próximo nível = arredondar(100 + 35 × (nível − 1)^1,25). Ganho exemplo: pista nova 10–25, resolução simples 100–180, média 200–350, elite 500–800; chefe narrativo 1.000+. Ativo recebe 100% XP de caso; aliados participantes recebem 75% e habilidades por ações realmente executadas. Evitar farm de mesma pista, tiro em parede ou dirigir em círculos sem deslocamento útil: cooldown, diversidade de ações, cap por encontro. Não punir repetição legítima de contratos diferentes. Um ponto de perk por nível; custo 1–3, pré-requisitos claros; permitir redistribuir em abrigo com custo moderado.

Habilidades 0–100: direção, pistolas, escopetas, rifles, corpo a corpo, resistência, investigação, ocultismo, mecânica, furtividade, fabricação, sobrevivência, caçada. Aptidões 85/95 etc. do GDD são afinidades, não habilidades já dominadas: iniciar cada habilidade entre 5 e 25 conforme afinidade; ganho de XP ×(0,8 + aptidão/200). Para próximo ponto de habilidade: 20 + 3 × skill XP. Marcos 25, 50, 75, 100 desbloqueiam perks. Todos podem dominar tudo; Jim tem afinidade em combate/direção, Sam em investigação/ocultismo, Bob em mecânica/sobrevivência. Reputação regional −100 a +100, ajustada por resgates, danos públicos e escolhas; reputação não substitui XP.

## Efeito concreto da evolução

| Habilidade | Benefício máximo de referência |
|---|---|
| Direção | +15% recuperação de estabilidade, +10% controle em curva; sem alterar física arbitrariamente |
| Armas | até +20% precisão efetiva, −25% tempo de recarga, −20% dispersão/recuo |
| Corpo a corpo | +25% eficiência de stamina, +20% dano |
| Resistência | +30% stamina e recuperação |
| Investigação | −30% tempo de análise e hipóteses melhores |
| Ocultismo | −25% tempo de ritual, proteção ampliada |
| Mecânica/fabricação | −20% custo de recursos, reparo mais eficiente |
| Domínio de espécie | até +35% eficiência de dano apropriado e desbloqueio de contramedidas |

Domínio individual por espécie e lore compartilhado (BESTIARY). Nível/XP não altera automaticamente HP de todos os inimigos. Ameaças de elite aparecem em habitats/contratos próprios. Inimigos iniciais devem ficar perceptivelmente fáceis. Perks não podem eliminar requisitos de resgate, banimento ou investigação narrativa.

## Modelo de combate de referência

Dano = base × multiplicador de melhoria (1–1,5) × perk de arma (1–1,2) × domínio (1–1,35) × vulnerabilidade (0–2, conforme espécie) × ponto fraco (1–1,5); limitar multiplicadores em casos críticos. Armadura/escudos fictícios reduzem valor final; mínimo zero. HP base: caçador 100, vampiro comum 240, lobisomem 320, Wendigo 380; fantasma/demônio têm estados de contenção e finalização além de HP. Pistola base 20, escopeta 60 por disparo efetivo, rifle 45; cadência, dispersão, recarga e distância afetam DPS. Valores puramente de gameplay. Tier comum/profissional/raro/sobrenatural/lendário aumenta eficiência e opções, não obriga abandonar arma antiga. Upgrades têm custos crescentes e limite por categoria.

Teste-alvo vampiro equivalente: novato ~120 s, experiente ~75 s, especialista ~40 s, veterano ~15 s, incluindo janelas de ataque e regeneração. Não é benchmark nem garantia; medir playtest com condições equivalentes e ajustar HP, contraequipamento e janelas. A progressão deve resultar de preparo e domínio, não só números.

## Veículos e dificuldade

Atributos: aceleração, velocidade, frenagem, aderência, resistência, tanque e porta-malas. Melhoria por tier: +5–12% por componente, teto definido por veículo, custo $150–2.000. Skill de direção melhora estabilidade e assistência, não multiplica velocidade máxima. Dificuldade fácil/padrão/difícil modifica pressão e recursos, não apaga pistas ou torna caso impossível. Dificuldade gráfica independente da de gameplay. Testar 10 sessões iniciais, verificar tempo para primeira arma, lucro médio, progressão por hora, falhas e ausência de bloqueios. Registrar dados reais quando jogo existir.
