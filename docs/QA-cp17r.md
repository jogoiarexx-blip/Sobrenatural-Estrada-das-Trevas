# CP17R — Recuperação e diagnóstico de quadros

Base CP17Q: `71b7f97`. Não altera mapa, materiais, texturas, distância de renderização, combate, economia, saves ou qualidade dos perfis.

- A mensagem de falha e os botões de nova tentativa/retorno ficam no mesmo layout responsivo, sem sobreposição, com foco na tentativa. No modo técnico a mensagem e os botões continuam no fluxo da página.
- A tentativa cancelada não remove o estado de carregamento de uma tentativa mais recente. Perda de WebGL2 durante a inicialização não produz estado de cena pronta; a recuperação automática do contexto em uma cena já iniciada permanece.
- O parâmetro `diagnostico=1` ativa um coletor apenas local (sem rede ou persistência). Para a campanha: `?jogar=1&diagnostico=1`. O JSON fica em `#metrics[data-frame-diagnostics]` e o relatório de performance o captura com `CP17R_DIAGNOSTICS=1`.
- Cada intervalo de RAF acima de 50 ms é correlacionado ao quadro anterior, com seis tempos de CPU observados: simulação, apresentação/câmera, atmosfera e trânsito, streaming, submissão de renderização e atualização das métricas. O restante do intervalo não é tempo de GPU: inclui espera do navegador e eventos não instrumentados. A amostra contém contadores cumulativos e no máximo 24 ocorrências recentes; pausa, perda de foco e descontinuidade não ligam amostras. Sem o parâmetro, nenhum histórico/cronômetro por etapa é criado.
- O workflow de validação inclui relatório técnico curto CP00. Em execução manual, roda também três amostras CP12 (30 s de aquecimento, 120 s de amostragem) com condições e seed do fixture. O software rendering não representa a GTX 1050: a execução não impõe aprovação por FPS.

## Verificação

- Ambiente local Linux, Node 24.24.0, dependências instaladas da revisão base: `npm run typecheck`, `npm run lint` e `npm test`: 288 testes em 60 arquivos, todos passaram (285 na base).
- `npm run pages:prepare` e `npm run pages:check`: build e integridade de 45 arquivos aprovados.
- Testes E2E adicionados: falha WebGL em 1280×720, 320×568 e 568×320; coleta opcional, atraso controlado e pausa. O executável Chromium não está instalado neste ambiente local; validação em navegador e CI dependem da execução remota.
- Benchmark gráfico antes/depois não medido nesta sessão, pois falta navegador com WebGL2. Não se declara ganho de FPS ou redução das travadas. GTX 1050 física permanece pendente. O modo diagnóstico fica desligado por padrão; a versão instrumentada pode ter overhead e os relatórios amostram contadores a cada 250 ms.

## Como executar

```sh
CP17R_DIAGNOSTICS=1 npm run perf:report -- --grep 'relatório CP12 ' --repeat-each=3
```

Comparar com a CP17Q na mesma máquina, versão de navegador, seed, perfil e condições, usando o relatório normal (sem instrumentação) para medir regressões e o modo diagnóstico para investigar as causas. O resultado publicado do CI deve ser conferido antes de integrar à main.
