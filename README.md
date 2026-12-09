# Sobrenatural: Estradas das Trevas

> Toda cidade guarda um segredo. Toda estrada leva a uma nova caçada.

RPG de ação, investigação e terror em terceira pessoa, com Jim, Sam e Bob, cidades interligadas e casos dinâmicos. Projeto original para PC e navegador.

**CP01 / V0.1** disponibiliza uma área de treino jogável com Jim, Sam e Bob. Escolha o caçador e selecione a cena 3D para controlar o movimento.

| Ação | Teclado e mouse | Gamepad padrão |
|---|---|---|
| Mover | WASD ou setas | Analógico esquerdo ou direcional |
| Correr | Shift | Clique no analógico esquerdo |
| Girar câmera | Q/E ou arrastar na cena | Analógico direito |
| Pausar | Esc na cena ou botão | Botão na interface |

A cena técnica original pode ser aberta pelo link **Cena técnica** ou por `?modo=cp00`. Consulte o [relatório do CP01](docs/CP01.md).

## Desenvolvimento

Requer Node.js 24 e um navegador com WebGL2.

```sh
npm ci
npm run dev
```

Em outro terminal, valide a instalação e o build:

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run preview` serve `dist/` na raiz. O E2E inicia um preview em `/sobrenatural/` para validar o subcaminho e os arquivos estáticos. `npm run perf:report` mede três repetições da cena técnica e três da área de treino após o build. Veja parâmetros no [relatório do CP00](docs/CP00.md) e os resultados atuais no [relatório do CP01](docs/CP01.md).

## GitHub Pages

O build usa URLs relativas e pode ser hospedado na raiz ou no subcaminho do repositório. Em **Settings → Pages**, selecione **GitHub Actions** como origem. O workflow valida pull requests e publica `dist/` a partir da `main` após os testes. O estado da execução e o endereço de publicação ficam no GitHub Actions.

## Documentos e fonte de verdade

| Arquivo | Responsabilidade |
|---|---|
| [GDD](docs/GDD.md) | Conceito, 45 seções originais e compromissos de gameplay |
| [TDD](docs/TDD.md) | Arquitetura, contratos de dados, runtime, persistência |
| [ROADMAP](docs/ROADMAP.md) | Sequência canônica de checkpoints e critérios de saída |
| [AGENTS](AGENTS.md) | Regras de trabalho dos agentes |
| [ART_BIBLE](docs/ART_BIBLE.md) | Identidade visual, interface e direção sonora |
| [WORLD_DESIGN](docs/WORLD_DESIGN.md) | Layout, cidades, rodovias e streaming |
| [BESTIARY](docs/BESTIARY.md) | Criaturas e lógica de caça |
| [STORY](docs/STORY.md) | Campanha, personagens, decisões |
| [BALANCE](docs/BALANCE.md) | Economia, XP, combate e direção |
| [PERFORMANCE](docs/PERFORMANCE.md) | Orçamentos, otimização, medição |
| [ASSETS](docs/ASSETS.md) | Pipeline de modelos, texturas, animações, licenças |
| [TESTING](docs/TESTING.md) | Testes e aprovação |
| [CHANGELOG](CHANGELOG.md) | Histórico verificável |
| README.md | Entrada e instruções |

GDD define o que fazer; documentos especializados definem como e valores de referência. O ROADMAP detalha a ordem do GDD sem substituir seu escopo. Em conflito material, registrar a divergência e propor decisão antes de alterar compromisso de gameplay. Orçamentos não são resultados de benchmark.

O próximo checkpoint é o CP02, com carro, direção e passageiros.
