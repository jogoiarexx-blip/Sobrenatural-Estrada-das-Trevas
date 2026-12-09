# ASSETS — Pipeline e catálogo de recursos

Estado: regras propostas; nenhum modelo, textura ou áudio incluído. Seguir ART_BIBLE e PERFORMANCE.

## Inventário e organização

`public/assets/{shared,characters,monsters,vehicles,weapons,world,ui,audio}/` contém somente recursos de runtime. Fontes de alta resolução ficam fora do build (armazenamento de produção separado). Usar nomes minúsculos com hífen, IDs estáveis, caminhos relativos e variantes por sufixo (`car-classic-lod0.glb`). Manifesto por setor e catálogo global.

Cada registro contém id, categoria, caminho, hash SHA-256, licença, autor/origem, versão, tamanho transferido, dependências, triângulos por LOD, slots de material, resolução/formato, rig, animações, colisão, estado de validação. Não cadastrar duas cópias idênticas por hash; revisar equivalência visual antes de gerar variantes.

## Pipeline de importação

1. Verificar autorização/licença e fonte; registrar créditos. Não usar modelos extraídos de obras comerciais sem direitos.
2. Procurar recursos equivalentes no catálogo. Reutilizar módulos, materiais e rig quando possível.
3. Normalizar escala em metros, eixo vertical Y na exportação glTF, pivô coerente e transforms; corrigir normais, UV, pesos e faces degeneradas.
4. Criar LODs e colisão separada; validar silhueta e animação. Reduzir materiais, não fundir meshes de interação.
5. Otimizar índices, quantizar quando aceitável, comparar Meshopt/Draco e KTX2/WebP em amostra. Manter fonte recuperável.
6. Validar GLB, paths, tamanho, aparência em luz diurna/noturna, animações e ausência de texturas externas inesperadas.
7. Atualizar manifesto, testar carregamento via GitHub Pages, medir custo e registrar antes/depois.

## Orçamento inicial por asset (ajustável por cena)

| Categoria | LOD0 triângulos | Textura | Observação |
|---|---:|---|---|
| Protagonista | 18–35 mil | 1–2K compartilhada quando viável | 1 rig, 2–4 materiais |
| NPC comum | 5–12 mil | 512–1K | variantes de roupa e rosto |
| Monstro comum | 10–25 mil | 1K | silhueta distinta |
| Chefe | 25–50 mil | 1–2K | uso isolado e medido |
| Carro do jogador | 25–45 mil | 1–2K | rodas, portas, interior separados |
| Tráfego | 5–15 mil | 512–1K | interiores simplificados |
| Fachada modular | 0,5–3 mil | trim sheet 1K | instanciável |
| Prop pequeno | 100–2 mil | atlas 512–1K | colisão simples |
| Árvore | 0,5–3 mil | atlas 1K | impostor distante |

Não somar esses máximos indiscriminadamente: orçamento de cena em PERFORMANCE prevalece. Texturas lineares para normal/ORM, sRGB para baseColor/emissive. Pad de atlas e mips; não comprimir normal map agressivamente sem teste. Reaproveitar tintas, vidro, asfalto, tijolos, madeira, metal, concreto e vegetação em todas as cidades; aplicar tint/decal controlados para variedade.

## Personagens e animações

Jim, Sam e Bob compartilham esqueleto humanoide compatível, com proporções e silhuetas próprias. Exportar pose de referência e clips: idle (sem T-pose), walk, run, sprint, crouch, aim, fire, reload, melee, dodge, interact, inspect, enter/exit vehicle, seated, hit, downed, revive, death. Usar máscaras por região do corpo quando suportado, crossfade, IK simples opcional; movimento controlado pelo gameplay salvo decisões explícitas de root motion. Eventos de recarga/ataque sincronizados no tick, não dependentes de FPS visual. Monstros não humanoides usam rigs próprios e animações específicas.

## Áudio e UI

Áudio original/licenciado, compressão de streams longos e efeitos curtos conforme suporte testado; mono para fontes 3D quando adequado, estéreo para música. Normalizar volume, limitar clipping e loops sem estalo. Ícones SVG próprios ou licenciados, fontes com licença e subconjuntos. Não embutir mídias gigantes no bundle JS. Manter lista de créditos e alternativas para assets ausentes; placeholder não equivale a arte final.
