# Correções da auditoria

Base de implementação: `038ac142754ac0440cb6062ad579d157fdd8f6f0`, na expansão da Estrada da Serra. Preserva mapa, missões, salvamentos, personagens e recursos visuais da expansão.

## Comportamento entregue

- Abertura com falha de textura ou WebGL2 apresenta recuperação. Tentar novamente mantém o perfil selecionado; voltar ao menu permite escolher a campanha. Cada tentativa possui ciclo de vida próprio.
- A montagem dos setores cede entre prédios e lotes. Apenas setores completos entram na cena e na consulta de prontidão. Cancelar uma montagem libera os lotes parciais. A proteção de movimento em regiões ainda indisponíveis permanece ativa.
- O cache guarda até quatro setores fora da janela, respeitando 16 MiB estimados. Restauração precede a expulsão. Descarte de cena inclui o cache, sem liberar recursos compartilhados antes de seus usuários.
- Toque: movimento, olhar por arraste, interação, carro, portas, equipamentos, seleção, investigação, resgate e combate. Botões contínuos exigem manter o dedo. Entrada de menu, perda de foco e cancelamento interrompem ações. O painel do veículo é reposicionado para não ficar sob os botões.

## Validação

Validação local em Debian 13, Node 24.24.0 e Chromium headless com SwiftShader:

- `npm run typecheck` e `npm run lint`: aprovados.
- `npm test`: 224 testes aprovados em 48 arquivos.
- `npm run pages:prepare`: build e pacote público conferidos, com 45 arquivos.
- `CP00_CHROMIUM_PATH=/tmp/chromium npm run test:e2e -- smoke.spec.ts recovery.spec.ts touch.spec.ts highlands.spec.ts`: 12 cenários aprovados. O executável foi preparado somente no ambiente de teste e não faz parte do jogo ou das dependências do projeto.
- Regressão final: `CP00_CHROMIUM_PATH=/tmp/chromium npm run test:e2e -- recovery.spec.ts touch.spec.ts visual-shell.spec.ts exploration.spec.ts vehicle.spec.ts team.spec.ts jim.spec.ts graphics.spec.ts properties.spec.ts`: 30 cenários aprovados em 2,9 minutos, incluindo preservação de saldo após falha e nova tentativa, troca de perfis, toque em retrato e paisagem e limite de layout em 320 px.
- `crew-signals.spec.ts`: três cenários aprovados na execução isolada.

O teste de equivalência compara as matrizes, cores e contagens de todos os lotes em quatro setores entre a construção síncrona e a incremental. Há testes de cancelamento, reutilização e expulsão por memória, além dos cenários de recuperação e multitoque no navegador. Os resultados locais acima não representam aprovação da suíte completa.

Uma execução ampla local foi interrompida para isolar uma falha em `crew-signals`. Os três cenários desse arquivo passaram na reexecução isolada; a causa da intermitência não foi confirmada. Não houve alteração nas regras de áudio ou equipe para contornar o teste. No fechamento da validação local em 19/12/2026, o envio ao GitHub estava bloqueado pela revisão automática e ainda não havia CI ou deploy das correções. Em 20/12/2026, o usuário autorizou explicitamente aplicar as correções na main. A integração e suas verificações ficam no [PR 26](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/26).

## Comparação na rota regional

19/12/2026. CPU AMD EPYC 9V45, Debian 13, Node 24.24.0, Chromium 158.0.8127.0, ANGLE/SwiftShader. Perfil baixo, janela 1280 × 720, buffer final 506 × 284 em todas as sessões. Semente 1050, trio, GPS para Raven Falls, Rodovia 17, com parada ao final. Três sessões independentes por versão, cada uma com 30 s de aquecimento e 120 s de coleta. A medição percorre Blackwood, Silent Creek e Raven Falls, incluindo as mudanças de setor em movimento.

Comando em cada checkout: `CP00_CHROMIUM_PATH=/tmp/chromium npm run perf:report -- --grep 'relatório CP11'`. A referência é o código da expansão em `038ac142754ac0440cb6062ad579d157fdd8f6f0`, com o mesmo ajuste do roteiro para usar semente fixa e registrar o cache. A versão final usa o limite de quatro setores.

As métricas abaixo são medianas das três sessões; os intervalos acima de 100 ms são a soma. FPS médio é o número de quadros dividido por 120 s. O 1% low é o inverso da média dos 1% intervalos mais lentos. Heap medido por CDP após coleta de lixo; não inclui toda a memória da GPU ou do processo.

| Métrica | Referência | Correção final |
| --- | ---: | ---: |
| Quadros nas três sessões | 6048, 6300, 6049 | 5993, 6018, 6117 |
| FPS médio | 50,41 | 50,15 |
| Frame p95 | 33,4 ms | 33,4 ms |
| Frame p99 | 50,0 ms | 50,0 ms |
| 1% low | 16,62 FPS | 16,90 FPS |
| Intervalos acima de 100 ms | 6 | 4 |
| Heap após coleta | 12.690.044 bytes | 13.375.064 bytes |
| Máximo de setores ativos | 9 | 9 |
| Máximo de setores em cache | 0 | 4 |
| Máximo de bytes estimados em cache | 0 | 2.528.032 |
| Lacunas de streaming | 0 em todas | 0 em todas |
| Visita às três cidades e chegada ao GPS | 3/3 | 3/3 |

Os seis cenários de medição passaram. O heap cresceu 5,4%, conforme esperado pelo reaproveitamento de setores. Uma amostra preliminar com seis setores atingiu cerca de 10,5% acima da referência; o limite foi reduzido para quatro antes das três medições finais. Os tempos p95/p99 permaneceram estáveis. A variação pequena de FPS e de pausas não prova ganho geral de desempenho. Ainda ocorreram intervalos acima de 100 ms: a montagem cooperativa não elimina pausas por outros motivos, incluindo upload gráfico e coleta de lixo. O perfil alvo em hardware real segue pendente.

O pacote compilado, excluindo o manifesto `pages-integrity.json` nas duas contagens, passou de 29.166.763 para 29.176.257 bytes: acréscimo de 9.494 bytes, cerca de 0,033%. Não há novas dependências no jogo, nem alteração dos modelos, texturas e áudios de runtime.

## Limites

O orçamento de 2 ms é cooperativo, entre etapas; não representa um limite absoluto para um lote ou para o upload na GPU. O teto de cache usa uma estimativa conservadora de recursos exclusivos, não uma medição de VRAM nem um teto global da aplicação. Geometrias, texturas e materiais compartilhados pertencem à cena. O navegador de teste utiliza renderização por software; GTX 1050 e Android físico ainda precisam de validação. Testes funcionais e emulação de toque não comprovam desempenho nesses dispositivos.
