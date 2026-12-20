# CP17A — Interface por toque e abertura

Base: a498721. A auditoria encontrou sobreposição entre objetivo e equipe em paisagem e entre botões de toque e barra de ferramentas em retrato. Os botões de exploração e combate ocupavam quatro linhas. Jim podia aparecer temporariamente com os braços abertos na primeira apresentação do modelo.

## Correções

- Explorar, Combate e Apoio separam as ações. A mudança automática ao iniciar/encerrar combate solta ações mantidas. As três abas permitem escolher o grupo manualmente; a movimentação pelo analógico permanece independente.
- No carro ficam seis ações: interação, embarque/desembarque, câmera, missão, rádio e evento.
- A barra de ferramentas recebe faixa própria no rodapé. O painel de equipe usa espaço reservado em paisagem e pode rolar quando outros indicadores são exibidos. O título da missão abre a história por toque; a apresentação de desktop é preservada.
- Os atalhos principais da temporada são apresentados com nomes dos botões em dispositivos de toque. Outras telas e missões ainda têm indicações de teclado por revisar.
- A malha da arma começa invisível antes de vincular Jim. Isso impede a captura da pose de referência como pose anterior de uma transição ao guardar a arma.

## Validação

- Typecheck e lint sem erros; 232 testes unitários e de integração em 48 arquivos.
- Build reproduzível e 46 arquivos conferidos localmente. O pacote sem manifesto passa de 29.178.539 para 29.181.980 bytes, acréscimo de 3.441 bytes (0,012%). Modelos, texturas e áudio permanecem iguais.
- Testes Playwright em Chromium/SwiftShader abrangem recuperação de abertura, modelo, mira multitoque, direção, menu, equipamento e campanha. O cenário de layout compara os retângulos de objetivo, equipe, analógico, ações e barra em 320×640, 390×844, 740×360 e 844×390.
- Inspeção visual em 390×844 e 740×360. Sem medição de FPS nesta etapa. Dispositivos reais e outros navegadores ainda precisam de validação de toque.

Não há alterações de simulação, economia ou dados de salvamento.
