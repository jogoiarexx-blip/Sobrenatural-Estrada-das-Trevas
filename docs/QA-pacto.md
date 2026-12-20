# V2 · O pacto das cartas

## Investigação

1. Abra **N → Missões paralelas → O pacto das cartas → Seguir o pacto no GPS**. O primeiro marcador leva a Mara Voss no acostamento oeste de Blackwood.
2. A pé, pressione **V** junto a Mara, Inês ou Otto. Escolha compartilhar o relato ou proteger a fonte. Selecione **Investigar com** para formar a parceria. Contatos recrutados podem ser chamados de qualquer ponto ao ar livre, a pé. Receba o relatório antes de chamar alguém já destacado em outra operação.
3. Siga o envelope luminoso na Rodovia 17, antes do poste da Vigília. Use **E** no malote oeste e copie o carimbo. Atravesse a estrada quando a pista estiver livre. Seu parceiro espera junto ao malote leste.
4. Use **E** e leia a pista sobre o lacre. Só uma carta combina o animal certo com o número do registro. Uma cópia dá uma dica e permite tentar de novo.
5. Confira a reputação e a probabilidade de sucesso exibidas para cada opção. A entrega é definitiva. Volte à rede para recrutar o parceiro e ouça a Rádio Aurora na cidade escolhida. Use **C** uma vez a partir do rádio desligado.

| Destino | Consequência | Facção beneficiada | Rival |
|---|---|---|---|
| Blackwood | A patrulha abre a trilha de fuga | Ordem dos Caçadores | Culto do Último Selo |
| Silent Creek | A identidade das testemunhas fica em sigilo | Sociedade do Véu | Mercadores de Artefatos |
| Raven Falls | As famílias recebem a lista do último turno | Guardiões Ancestrais | Culto do Último Selo |

## Regras e persistência

O caso é independente de **A última entrega**. Quem inicia uma campanha pode jogar desde a saída de Blackwood. A marca e o número vêm do parceiro e da semente da campanha. A equipe pode recuperar a rota pelo diário. O campo opcional `pact` do formato 3 tem soma de verificação vinculada à campanha. A leitura confere a confiança e a disponibilidade do parceiro. Gravações anteriores começam com o caso disponível.

A entrega aplica uma vez até +12 à cidade, +12 à facção e −6 à rival, respeitando os limites entre −100 e 100. Sem saturação, a próxima operação do contato da cidade ganha cinco pontos percentuais. Uma operação já em curso mantém a chance contratada. O recrutamento exige confiança e reputação de facção não negativa. O caso não libera o bunker, não consome dinheiro e não interfere no patrocínio vigente.

As duas caixas espectrais compartilham uma malha instanciada sem colisão. O contato usa o modelo e as animações da rede. O modelo de campo e as caixas são criados perto do trecho e liberados ao sair ou concluir o caso. A posição habitual do parceiro fica inativa até a entrega. A notícia usa legendas e a voz local opcional do aparelho.

## Verificação local

- `npm run typecheck`, `npm run lint` e `npm test -- --maxWorkers=2` passaram. Os 177 testes em 37 arquivos incluem os três destinos, 1.000 sementes para cada parceiro, exclusão de serviço duplo, limites de reputação, rejeição de etapas falsas e leitura de gravações anteriores.
- `npm run pages:prepare`, `npm run build` e `npm run pages:check` conferiram 33 arquivos. O JavaScript da cena passou de 934,10 para 942,83 kB, de 282,06 para 285,59 kB com gzip. O aviso do Vite sobre o tamanho da cena continua.
- `npx playwright test pact.spec.ts network.spec.ts smoke.spec.ts` passou em oito cenários no Chromium. A campanha 1050 cobre o percurso com Mara, tentativa errada, entrega a Raven Falls, convite e recarga. A campanha 57 cobre o chamado remoto de Inês e a recuperação da rota. Uma gravação com desfecho em Blackwood testa a alternância dos boletins. Conferimos capturas do malote, das cartas e da decisão em 1280 × 720.

## Desempenho

`npm run perf:report -- --grep CP03` em Chromium 158 com SwiftShader, perfil baixo, 1280 × 720, buffer 506 × 284, semente 1050 e trio no sedã. Três viagens por versão, com 2 s de aquecimento e 38 s de amostra. A tabela usa a mediana das viagens.

| Indicador | Base a5f3741 | Com o pacto |
|---|---:|---:|
| FPS mediano | 59,88 | 59,88 |
| Tempo p95 (ms) | 49,9 | 49,9 |
| Tempo p99 (ms) | 50,1 | 66,6 |
| FPS do 1% mais lento | 12,97 | 13,16 |
| Pico de chamadas de desenho | 79 | 79 |
| Pico de triângulos | 29.782 | 29.782 |
| Memória após coleta (bytes) | 9.661.168 | 9.656.048 |
| Quadros acima de 100 ms | 2 | 1 |
| Maior intervalo (ms) | 166,7 | 183,3 |

A rota mede condução com o caso inativo. O p99 variou de 50,1 a 66,7 ms na base e de 50,1 a 66,6 ms na expansão. A mediana do p99 piorou nessa série. A mediana do p95, o pico de desenho e o número de triângulos permaneceram estáveis. Os alvos de 33,3 ms no p95 e 50 ms no p99 continuam pendentes no renderizador por software. Este ensaio curto não mede o encontro ativo, o protocolo longo de viagens ou uma GTX 1050 física.
