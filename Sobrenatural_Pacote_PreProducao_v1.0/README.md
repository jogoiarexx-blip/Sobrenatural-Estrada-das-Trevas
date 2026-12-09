# Sobrenatural: Estradas das Trevas

> Toda cidade guarda um segredo. Toda estrada leva a uma nova caçada.

Pacote de pré-produção 1.0 — 09/12/2026. RPG de ação, investigação e terror em terceira pessoa, com Jim, Sam e Bob, cidades interligadas e casos dinâmicos. Projeto original para PC/navegador, planejado em Three.js + TypeScript + Vite, com publicação estática no GitHub Pages.

**Estado real:** documentação criada; código, modelos, testes de execução, build, desempenho e publicação ainda não realizados neste pacote. Valores e metas são propostas ajustáveis. Não há jogo executável aqui.

## Começar

1. Extraia este ZIP na raiz do repositório (revise conflitos; não sobrescreva trabalho existente às cegas).
2. Abra `AGENTS.md` e os documentos na ordem abaixo no Codex/Claude.
3. Execute CP00 de [ROADMAP](docs/ROADMAP.md): inventário, arquitetura, configuração, testes iniciais e build. Se já existir código, adapte a arquitetura sem apagar sistemas existentes.
4. Implemente um checkpoint por vez; registre evidências, alterações e pendências em `CHANGELOG.md`.
5. Após a criação do projeto Node no CP00, use `npm ci`, `npm run dev`, `npm run typecheck`, `npm test`, `npm run build` e `npm run preview` (scripts devem ser definidos no CP00). Não suponha que esses comandos funcionam antes disso.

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

## Prompt inicial para o agente

Leia AGENTS.md e todos os documentos de docs/. Faça inventário do repositório e execute somente CP00 do ROADMAP. Preserve o que existir. Crie a arquitetura modular, scripts, testes e build para GitHub Pages. Registre resultados reais, não invente testes nem FPS. Não avance silenciosamente para outro checkpoint. Se houver acesso autorizado, integre na main somente após os critérios de aprovação; confirme commit, CI e deploy separadamente. Se não houver acesso, entregue diff e instruções reproduzíveis.
