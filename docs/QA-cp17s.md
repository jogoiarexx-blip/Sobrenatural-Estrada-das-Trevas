# CP17S — Texturas e memória gráfica

Base CP17R (PR 27). Nenhum arquivo de arte, licença, textura, geometria, controle ou save foi alterado.

## Medida calculada

Jim carrega color, normal e ORM WebP de 2048 × 2048. Os três mapas têm cadeia de mipmaps. O ORM é opaco, o canal R contém 255 e o material já usava somente G (rugosidade) e B (metal). A extração mantém cada byte desses canais e a orientação original. A textura linear RG8 compartilha a leitura entre os dois fatores do shader; caso a leitura do canvas falhe, o caminho RGBA original continua funcionando. Texturas de cor e normal permanecem intactas.

| Recurso | RGBA8 anterior | CP17S |
|---|---:|---:|
| Color + normal | 44.739.240 B | 44.739.240 B |
| ORM com mips | 22.369.620 B | 11.184.810 B |
| Total estimado de Jim | 67.108.860 B | 55.924.050 B |

Redução teórica de 11.184.810 bytes (10,67 MiB; 16,67% dos três mapas); não é medição de VRAM total ou economia de download. A conversão cria um buffer de canvas temporário durante a carga e fecha o bitmap original quando a compactação é bem-sucedida. Os mapas continuam em WebP com os mesmos hashes. A leitura reutilizada diminui uma amostragem explícita no shader, mas o driver podia já otimizar o código anterior. Não se afirma ganho de FPS.

O atlas de superfícies de 512 × 256, a textura de terreno e seus materiais já são compartilhados entre setores. Nenhuma duplicação foi introduzida. Three.js inclui o transcoder Basis (57.529 B JS e 527.333 B WASM), mas não há encoder KTX2/Basis instalado neste ambiente. Uma migração de mapas de cor/normal exigiria comparação visual e de transcodificação por GPU. Não se adicionou o transcoder nem se reduziu a fidelidade dos mapas nesta etapa.

## Validação

- A execução remota anterior (52512866710) aprovou validate, performance, os shards 1–3, Edge e Firefox; no shard 4, 29 cenários passaram e o teste noturno do bunker excedeu 16 s na caminhada lateral até a porta. Chrome foi cancelado. A causa específica da falta de chegada não foi determinada pelos logs. A rota de teste mantém o percurso real e passa por um waypoint intermediário; falhas agora registram coordenadas do jogador e carro. Não há desativação de colisão ou supressão de asserções.
- Testes locais: typecheck, lint, 291 testes unitários/de integração passaram (61 arquivos). Testes novos cobrem extração exata dos canais, cálculo dos mips, shader e fallback.
- E2E valida Jim articulado com RG8, retorno do material original quando a leitura falha e erros no navegador. CI também compara dois modos da mesma rota curta CP14 (seed 1050; 3 s aquecimento, 15 s amostragem; perfil baixo, viewport 1280 × 720, renderização por software). Não confundir a amostra com o protocolo completo de hardware. Os resultados precisam ser conferidos antes do merge.
- O Chromium não está instalado no ambiente local; a prova visual e os benchmarks dependem do CI. GTX 1050 física e medição de 30 s + 120 s × 3 permanecem pendentes.

Métricas: `#metrics[data-jim-orm-format]` e `#metrics[data-jim-texture-bytes]`; o relatório de performance inclui ambas. Comparação reproduzível:

```sh
CP17S_COMPARE=fallback CP00_SAMPLE_MS=15000 CP00_WARMUP_MS=3000 npm run perf:report -- --grep 'relatório CP14 ' --repeat-each=1
CP17S_COMPARE=packed CP00_SAMPLE_MS=15000 CP00_WARMUP_MS=3000 npm run perf:report -- --grep 'relatório CP14 ' --repeat-each=1
```
