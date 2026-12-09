# TESTING — Plano de qualidade e aprovação

Estado: plano de testes, não testes executados. CP00 deve criar infraestrutura de testes, fixtures, scripts e CI. Sugestão: Vitest para lógica, Playwright para E2E de navegador; fixar versões no lockfile após validação. Testes visuais complementam, não substituem testes funcionais.

## Matriz de testes

| ID | Cenário | Resultado esperado |
|---|---|---|
| T01 | Novo jogo | Jim, Sam e Bob, carteira $500, carro e inventário inicial válidos |
| T02 | Alternar protagonista ferido | câmera/input transferidos; HP, posição e cooldown preservados |
| T03 | Entrar/sair do carro com três | assentos exclusivos, nenhum aliado perdido ou duplicado |
| T04 | Dirigir entre setores rapidamente | colisão e estrada contínuas, GPS correto, sem travamento |
| T05 | IA receber ordem e obstáculo | obedece/replaneja; fallback seguro; sem travar indefinidamente |
| T06 | Ataque, recarga, esquiva | dano e consumo corretos, animação sincronizada, sem munição negativa |
| T07 | Vampiro com arma adequada/inadequada | resistência e contramedida distinguíveis |
| T08 | Fantasma/possessão | finalizar por regra específica; zerar HP não resolve tudo |
| T09 | Caso gerado | grafo alcançável, pistas independentes, contramedida disponível |
| T10 | Caso concorrente | sem NPC/âncora incompatível reservados simultaneamente |
| T11 | Pista perdida/testemunha indisponível | alternativa válida, caso não bloqueado |
| T12 | Resolver e recarregar save | recompensa e XP não duplicados |
| T13 | Loja e saldo insuficiente | transação atômica, sem estoque/saldo negativo |
| T14 | Vender item e recomprar | sem arbitragem infinita; item obrigatório protegido |
| T15 | Saldo zero, carro sem combustível | recuperação acessível, campanha retomável |
| T16 | Evoluir por uso | habilidade relevante cresce, teto 100, benefícios reais |
| T17 | Farm artificial | sem XP por repetir mesma pista/ação inválida |
| T18 | Upgrades e domínio | modificadores persistentes e inimigo equivalente mais rápido |
| T19 | Bunker, propriedades, armazenamento | aquisição única, itens preservados |
| T20 | Save antigo/corrompido/quota | migração ou recuperação; mensagem clara sem perda silenciosa |
| T21 | Dia/noite e loja fechada | rotina correta, alternativas de caso e emergência |
| T22 | Perfil gráfico baixo | mesma missão, colisão, pistas e HUD legível |
| T23 | Contexto WebGL perdido / asset ausente | recuperação ou mensagem útil, sem loop infinito |
| T24 | Build em subcaminho GitHub Pages | assets carregam, sem erro MIME de TS ou 404 |
| T25 | Teclado/gamepad/acessibilidade | remapeamento, legendas, foco e navegação funcionais |
| T26 | Campanha e escolhas | flags corretas, finais alcançáveis, pós-campanha |
| T27 | Voltar à área inicial com nível alto | inimigos comuns não escalam automaticamente |
| T28 | Trocar de cidade 10 vezes | recursos liberados, sem crescimento monotônico injustificado |

## Estratégia de execução

Unitários: fórmulas de dano/XP/preço, transações, IDs, schemas, migrações, grafo e seed. Integração: missões + economia + save; assentos + IA + streaming; inventário + crafting; resolução de monstro. E2E: novo jogo, tutorial, rota, caçada e reload; controles e menus. Fuzz: 1.000 seeds por conjunto de templates relevante, validar alcançabilidade, alternativas e reservas; registrar seeds que falham e adicionar regressão. Cobertura não substitui cenários críticos; meta inicial de cobertura de branches ≥80% para regras puras críticas (economia, saves, missões, progressão).

## Performance e assets

Executar protocolo PERFORMANCE em rotas fixas, três repetições, registrar build, hardware, resolução, navegador, perfil, seed, cache e resultados. Testar GPU alvo quando disponível; software rendering não representa GTX 1050. Comparar cache frio e quente, 10 travessias e memória pós-estabilização. Inspecionar visual de LOD (popping, silhueta, textura), interiores, chuva/noite, rigs e licenças. Falha de orçamento ou regressão >10% p95/memória exige correção ou exceção documentada aprovada. Não reportar FPS estimado como medido.

## Gate de aprovação

Bloqueiam merge: crash, save perdido, caso insolúvel, recompensa duplicada, build/typecheck falho, 404 de recurso obrigatório, controle quebrado, licença ausente, regressão crítica de performance ou remoção não aprovada de função. Antes da main: revisão de diff, npm ci, typecheck, test, build, smoke de preview, testes E2E aplicáveis e evidências de performance quando pertinentes. Após publicação autorizada, verificar hash remoto, CI/deploy e página real; publicar não é sinônimo de Pages disponível. Rollback por revert de commit, preservar saves e migrações compatíveis.

## Modelo de relatório

```text
Checkpoint / commit:
Ambiente (SO, CPU, GPU, RAM, navegador, resolução):
Comando / resultado / duração:
Cenários aprovados e falhos:
Seeds / rota / configuração:
FPS mediano, p95, p99, draws, triângulos, memória estimada:
Comparação antes/depois:
Pendências e riscos:
CI / hash remoto / URL / status de deploy:
Decisão: aprovado, bloqueado ou validação parcial
```
