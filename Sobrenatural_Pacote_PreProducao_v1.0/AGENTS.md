# AGENTS.md — Contrato de desenvolvimento

Aplica-se a todo o repositório, inclusive código, conteúdo, assets, documentação e CI. Ler [GDD](docs/GDD.md), [TDD](docs/TDD.md), [ROADMAP](docs/ROADMAP.md), [PERFORMANCE](docs/PERFORMANCE.md), [ASSETS](docs/ASSETS.md) e [TESTING](docs/TESTING.md) antes de modificar sistemas; consultar os demais conforme o escopo.

## Regras inegociáveis

- Preservar Jim, Sam e Bob jogáveis, alternância, IA dos companheiros, carro, investigação, casos dinâmicos, economia e evolução por uso. Não substituir um sistema completo por um placeholder ou menu decorativo.
- Não concentrar o jogo num arquivo único; separar sistemas, dados e apresentação. Alterações extensas devem ter migração, testes e justificativa.
- Não alterar nomes, história, regras econômicas ou identidade visual de forma incompatível sem registrar decisão e obter aprovação quando material.
- Não adicionar dependência pesada, serviço pago, servidor obrigatório, telemetria externa ou chave secreta no navegador sem necessidade demonstrada e autorização. O single-player deve funcionar em hospedagem estática.
- Nunca usar assets sem licença verificável; personagens, marcas, música e narrativa devem ser originais ou licenciados. Não copiar ativos de jogos/séries.
- Não afirmar que publicou, testou ou otimizou sem evidência. Não inventar resultados de FPS, CI ou acesso a GitHub.

## Política obrigatória de otimização

Antes de importar recursos, buscar equivalentes no catálogo. Reutilizar texturas, materiais, geometrias, esqueletos, animações e módulos de cenário. Priorizar atlas/trim sheets, instanciamento por setor, LOD/HLOD, culling, streaming, pools, compressão medida, IA/animação/áudio por relevância e descarte seguro de recursos. Não unir a cidade inteira em uma malha; manter granularidade espacial. KTX2/Basis, Meshopt e Draco só quando a compatibilidade e custo de decodificação justificarem. WebP reduz transferência, não implica menor VRAM. Não reduzir detalhes próximos ou remover gameplay para ganhar FPS sem aprovação. Medir antes/depois na mesma rota, seed e configuração; documentar regressões conforme PERFORMANCE e TESTING.

## Fluxo por checkpoint

1. Inspecionar branch, status, arquivos, histórico, build e testes existentes; não sobrescrever mudanças do usuário.
2. Identificar checkpoint e requisitos; listar riscos, dependências e plano curto.
3. Implementar a menor fatia funcional completa, com dados parametrizados e interfaces tipadas. Evitar mudanças cosméticas fora do escopo.
4. Rodar testes unitários, integração, build e smoke aplicáveis. Usar fixture determinística para missões e saves. Registrar comandos e resultados.
5. Medir desempenho quando modificar runtime/assets; conferir controles, HUD, acessibilidade e regressões do loop principal.
6. Atualizar GDD/documentos se houve mudança aprovada, changelog e README. Indicar o que está feito, planejado, bloqueado ou não testado.
7. Revisar diff, segredos, licenças, conflitos e tamanho do build. Não usar force push nem apagar histórico. Publicar na main apenas com autorização e critérios atendidos; respeitar proteção de branch e CI. Confirmar hash remoto e URL de deploy, se verificáveis.

## Entrega padrão

Checkpoint; funcionalidades realmente entregues; arquivos modificados; testes (comandos/saídas); benchmark com hardware e configurações ou não medido; riscos; hash/branch/estado de publicação; próximo passo. Se o agente não tiver ferramenta para executar ou publicar, declarar e entregar alterações reproduzíveis, sem simular execução.
