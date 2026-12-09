# PERFORMANCE — Manual obrigatório de otimização

Meta: preservar qualidade visual e gameplay, buscando 30 FPS estáveis em GTX 1050 e CPU modesta, 60 FPS quando possível. Estado: orçamentos de planejamento, **não benchmarks realizados**. Referências: TDD, ASSETS, TESTING.

## Orçamentos iniciais (perfil baixo, 1280×720)

| Métrica | Alvo inicial | Como verificar |
|---|---:|---|
| Frame p95 | ≤33,3 ms | amostras rAF/trace, excluir warm-up documentado |
| Frame p99 | ≤50 ms | percentil de frame time; reportar travadas |
| Draw calls por frame | preferir ≤300 | renderer.info, somar passes quando aplicável |
| Triângulos visíveis | 300–500 mil | renderer.info, registrar sombras/passes |
| VRAM estimada | ≤1,5 GB | estimativa por recursos/formato/mips, não leitura exata |
| Download inicial | ≤50 MB transferidos | waterfall cache frio até jogável |
| Heap JS | ≤400 MB quando mensurável | ferramenta de memória, ambiente registrado |
| NPCs em IA completa | 15–25 próximos | contador de agentes ativos |
| Carregamento inicial | ≤20 s em 25 Mbps, meta a validar | rede controlada, cache frio |
| Pausas no streaming | evitar >100 ms | trace em viagem rápida |

O tempo de CPU e GPU não deve ser simplesmente somado se houver paralelismo. Medir gargalo; meta de 30 FPS não é garantia. Perfis baixo/médio/alto selecionáveis; baixo preserva pistas, colisão, inimigos, legibilidade e missões.

## LOD, HLOD e culling

| Nível | Distância inicial para carro | Triângulos relativos |
|---|---|---:|
| LOD0 | 0–20 m | 100% |
| LOD1 | 20–60 m | ~50% |
| LOD2 | 60–150 m | 15–25% |
| LOD3 | >150 m | 3–10% ou impostor |

Distâncias são ponto de partida; preferir tamanho projetado na tela para prédios/vegetação, com histerese de 10–15% e teste em movimento. Veículo do jogador, aliados próximos e pistas legíveis recebem prioridade. Preservar silhueta, UV, skinning e bounds; usar colisão simplificada independente da malha visual. HLOD agrupa prédios estáticos distantes por setor/material; nunca uma cidade inteira. Frustum culling e índice espacial antes de considerar occlusion culling conservador (salas, paredes e portais); medir overhead e evitar falsos negativos. InstancedMesh por setor para árvores, postes, cercas, mobiliário, janelas e sinalização; atualizar bounds e usar variações por instância. Separar objetos interativos, transparentes e móveis quando necessário.

## Texturas e materiais

- Inventariar recursos existentes antes de criar outro; catálogo por ID/hash. Compartilhar concreto, tijolo, asfalto, madeira, metal, vidro, vegetação e trim sheets. Variação por cor, UV, decal limitado e máscaras, não duplicação de bitmaps.
- Texturas comuns 512–1024; protagonistas e objetos hero até 2048 quando justificado. Atlas com padding e mips para evitar bleeding; não misturar sRGB e dados lineares na mesma textura. Repetição de UV requer atenção em atlas; usar tileables/trim sheets quando melhor.
- KTX2/Basis para reduzir VRAM e transferência quando transcodificação suportada; testar formatos de GPU e fallback. ETC1S para cores adequadas; UASTC para normais/alta fidelidade quando necessário. WebP para download/fallback; decodificado pode consumir RGBA integral. Mipmaps para superfícies 3D; anisotropia adaptativa (2× baixo, 4× médio, até 8× alto conforme GPU).
- Compartilhar materiais e geometria; limitar variantes de shader, transparências sobrepostas, luzes com sombra e pós-processamento. Alpha test para folhagem quando adequado, medir overdraw. Pré-aquecer shaders críticos em loading controlado.
- Exemplo estimado: RGBA8 2048² = 16 MiB base, ~21,3 MiB com cadeia completa de mips; deduplicar dez cópias evita até ~192 MiB adicionais nessas condições. Compressão real depende do formato.

## Modelos e pipeline

GLB como formato de runtime. Otimizar índices, vertex cache e atributos; Meshopt ou Draco após comparação de tamanho/tempo de decode (não aplicar ambos indiscriminadamente). Quantização com inspeção visual. Reusar esqueletos compatíveis e clips; reduzir chaves redundantes sem destruir poses. Gerar LOD offline. Separar meshes por material e setor; manter pivôs de portas, rodas, porta-malas e articulações.

## Streaming, memória e CPU

Setores de 128 m; raio próximo inicial 2 setores, prefetch por velocidade e direção (ajustar em benchmark). HLOD ao redor, simulação distante por registros. Carregar interiores sob demanda e descarregar ao sair com cache curto; filas com orçamento de uploads (começar 2 ms por frame quando possível). Evitar parsing e construção maciça em um frame; dividir tarefas e usar workers para dados/decodificação quando vantajoso. Priorizar colisão e assets do caminho. Cancelar requisições obsoletas. Refcount, LRU e dispose explícito; não descartar recurso compartilhado em uso. Object pooling de partículas, projéteis visuais e efeitos; reset de estado ao retornar ao pool.

IA LOD: decisões próximas 10–15 Hz, médias 2–5 Hz, distantes 0,2–1 Hz ou simulação de eventos; física relevante segue tick fixo. Animation LOD: 30/15/5 Hz conforme distância, congelar apenas se invisível/irrelevante; manter sincronização de eventos de combate com gameplay. Audio LOD: priorizar pistas e diálogos, limitar vozes (16/24/32 conforme perfil), usar virtualização. Grade espacial para proximidade, colisões e percepção; pathfinding escalonado e cache invalidado quando navegação muda.

## Qualidade adaptativa

| Recurso | Baixo | Médio | Alto |
|---|---|---|---|
| Escala de resolução | 0,7–1,0 | 0,85–1,0 | 1,0 |
| Sombras | 1 luz, 1024 | 1 luz, 2048 | até 2, 2048 |
| Pós-processamento | mínimo | seletivo | ampliado |
| Vegetação | densidade reduzida | média | alta |
| LOD visual | agressivo moderado | padrão | distante |

Resolução dinâmica opcional, com histerese e cooldown: reduzir se p95 persistentemente acima da meta, subir só após estabilidade. HUD permanece nítida. Não alterar dificuldade, hitboxes, spawn de casos ou evidências com qualidade. Preferir reduzir sombras, partículas e decoração antes de silhuetas importantes.

## Medição obrigatória

Rotas fixas: motel/Blackwood a pé; rodovia em velocidade; floresta à noite; combate com três caçadores; interior; troca de cidade repetida. Mesma seed, build, resolução, navegador, hardware, temperatura/energia quando possível; 30 s de aquecimento + 120 s de amostras por rota, 3 repetições. Registrar mediana FPS, p95/p99 frame time, 1% low com definição, draw calls, triângulos, download, memória estimada e falhas. Testar cache frio/quente separadamente. Investigar regressão >10% p95 ou memória, ou estouro de orçamento, antes de main; exceções justificadas e aprovadas. Se não houver GTX 1050, declarar ambiente real e deixar validação alvo pendente. Ver TESTING para critérios de saída.
