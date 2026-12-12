# Comparação visual e integração do GitHub Pages

## Origem dos builds

| Versão | Revisão | Evidência |
|---|---|---|
| GitHub Pages antes da integração | CP14 • `05208538c1ad2eaedbcf9e74a2be89075a41aead` | Os 19 arquivos servidos coincidiram por SHA-256 com o build recompilado dessa revisão. |
| Branch usada na comparação | CP16.3 • `edafe96c36ef1c225d2b919858f5123b68b84403` | Build recompilado de `origin/cp16-vida`. |
| Candidato | CP16.5 • `0b62626eff533e60bfe25f4f6d2e682c7bc1b648` e alterações de publicação deste relatório | A revisão CP16.5 contém as branches de temporada, gráficos, atlas, bairros, vida nas ruas, trânsito e RV01. |
| ChatGPT Site | Revisão não identificada | A página exigiu autenticação. A comparação visual abaixo representa os commits indicados, e o conteúdo do domínio privado ficou fora da medição. |

A causa confirmada do atraso do Pages é o código publicado. O artefato do CP14 estava íntegro. O Vite usa base relativa para servir o jogo sob o subdiretório do repositório, com Three.js 0.187.0 e Vite 8.4.2 fixados pelo lockfile.

## Divergências observadas no código

| Área | CP14 no Pages | Candidato CP16.5 |
|---|---|---|
| Modelos, materiais e texturas | Geometria procedural inicial e textura de piso | Geometria com silhuetas e roupas mais detalhadas, rodas e acessórios revisados, atlas compartilhado WebP e filtros por perfil |
| Luz, sombra e reflexos | Luz hemisférica e direcional, clima e cores do ciclo | Céu com relevo e sol em shader, postes e sombras de contato com mapa radial reutilizado, pintura detalhada |
| Cenário | Acessos e centros originais das três cidades | Pinheiros em camadas, cercas, volumes nas coberturas, janelas adicionais, bairros com comércio, pousada, garagem e movimento nas vias |
| Atmosfera | Clima e neblina do CP14 | Horizonte e neblina ajustados por hora, clima e perfil, com descarte visual alinhado à distância de visibilidade |
| Pós-processamento | Renderização direta | Renderização direta com atmosfera em shader e sobreposições do HUD. O código auditado não contém compositor cinematográfico, bloom ou reflexos em espaço de tela. |
| Resolução e interface | Cena embutida na página, limitada em altura | Cena ocupa a janela. No baixo, a resolução interna é adaptativa. HUD em resolução nativa, minimapa/GPS, objetivos, menu, pausa e perfis de campanha do RV01. |

Foram mantidos os sistemas da linha de integração remota, incluindo o CP15 de `cp15-temporada`, o mundo aberto, investigação, caçadas, economia, progressão, facções, clima, campanha independente, tráfego e salvamentos. A revisão local paralela `c23bee3` continua registrada na branch local `cp15`.

## Capturas comparáveis

Todas partem de Blackwood, posição inicial (0, 8), seed 1050, câmera inicial, baixo, viewport 1280 × 720, Chromium 158 e SwiftShader. O buffer começou em 676 × 380. Na captura noturna, a escala adaptativa deixou o candidato em 622 × 350. A câmera, a iluminação e a apresentação mudam pelo código de cada versão. Na comparação noturna, os três builds estavam sob chuva e o relógio registrou 21h24, 21h24 e 21h25. O atlas do CP16 carregou nos dois builds correspondentes. Nenhum desses seis carregamentos registrou resposta HTTP de erro ou exceção da página.

- [Fim de tarde em Blackwood](visual/pages-comparacao-dia.webp)
- [Noite chuvosa em Blackwood](visual/pages-comparacao-noite.webp)

| Cena | CP14 | CP16.3 | CP16.5 |
|---|---:|---:|---:|
| Fim de tarde, chamadas / triângulos | 99 / 6.840 | 74 / 14.196 | 79 / 17.588 |
| Noite, chamadas / triângulos | 98 / 6.838 | 68 / 14.134 | 70 / 17.394 |

Esses contadores correspondem ao quadro amostrado na captura. Não são um benchmark de FPS nem uma validação de GTX 1050.

## Desempenho e decisão de deploy

Ensaio curto com AMD EPYC 9V74, Linux, 9,7 GiB de RAM, Chromium 158.0.8127.0 e ANGLE/SwiftShader. Perfil baixo, 1280 × 720, seed 1050, um contexto por repetição e 1 s de aquecimento para 5 s de amostra. A rodovia mede o trecho inicial com a equipe no carro. A segunda cena gira a câmera perto de Mara. A escala automática reduziu o buffer do CP16.5 para 506 × 284 na rodovia e 568 × 319 perto de Mara durante os ensaios. O 1% low é o inverso da média do 1% de quadros mais lentos.

| Build | Cena | Amostras | FPS mediano | p95 / p99 (ms) | 1% low (FPS) | Draws / triângulos (picos) | Heap retido mediano |
|---|---|---:|---:|---:|---:|---:|---:|
| CP14 | Rodovia | 3 | 59,88 | 16,7–16,8 / 16,8 | 59,52 | 89 / 8.408 | 6,79 MB |
| CP14 | Câmera perto de Mara | 3 | 59,88 | 16,8 / 16,8 | 59,52 | 93 / 6.402 | 7,01 MB |
| CP16.3 | Rodovia | 3 | 59,88 | 49,9–50 / 66,6–66,7 | 12,85–15,01 | 73 / 19.698 | 7,34 MB |
| CP16.3 | Câmera perto de Mara | 3 | 59,88 | 16,8–33,3 / 33,4–50,1 | 12,85–22,51 | 68 / 13.400 | 7,72 MB |
| CP16.5 | Rodovia | 3 | 59,88 | 50 / 50,1–66,7 | 13,33–16,36 | 79 / 22.322 | 7,73 MB |
| CP16.5 | Câmera perto de Mara | 3 | 59,88 | 50 / 66,7–66,8 | 13,32–14,99 | 73 / 16.280 | 8,08 MB |

A última amostra inicial perto de Mara no CP16.5 foi excluída porque coincidiu com a inicialização de outro ensaio. Sua repetição isolada entrou na tabela. Dois ajustes de custo foram testados fora do candidato. Pular a amostra do atlas quando o detalhe já havia desaparecido e limitar o upload do buffer de trânsito manteve o p95 de 50 ms na rodovia. Antecipar o LOD das árvores distantes manteve p95 de 50 ms nas duas cenas. Um buffer de teste ainda menor registrou p95 de 50 ms na rodovia e 49,9 ms perto de Mara. Esses experimentos ficaram fora da branch.

O perfil baixo do candidato excedeu o orçamento de p95 de 33,3 ms nesse ambiente, apesar da mediana de FPS estável. A regressão foi observada em SwiftShader. A avaliação em GTX 1050 física e a medição de VRAM estão pendentes.

O candidato fica na branch de integração. A validação visual da URL privada requer acesso autenticado ou o artefato exato da publicação. A promoção à `main` requer concluir essa comparação e avaliar a regressão medida no perfil baixo.

## Build e publicação

O workflow instala pelo lockfile, verifica tipos e lint, executa Vitest, gera `dist` e roda o Playwright em um subdiretório antes do envio do mesmo artefato ao Pages. O passo de integridade gera um manifesto SHA-256 com caminhos relativos. O job de publicação usa o hash produzido pela validação para conferir o manifesto e todos os arquivos recebidos do site. A verificação tolera uma janela curta de atualização do CDN e falha se o site servir outro build ou um arquivo diferente.

A suíte completa de navegador passou nos 46 cenários em 11,3 minutos com Chromium 158 e SwiftShader. Cobriu a travessia pelas três cidades, interiores sob demanda, atlas e seu fallback, clima, temporada, trânsito, perfis de campanha e recuperação de contexto WebGL2.

No preview estático sob subdiretório, os 24 arquivos foram conferidos por SHA-256. Um teste com o atlas alterado e outro com hash de manifesto diferente foram rejeitados. `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` (113) e `npm run build` passaram no Node.js 24.24.0. O aviso do Vite sobre o chunk de cena acima de 500 kB permanece.
