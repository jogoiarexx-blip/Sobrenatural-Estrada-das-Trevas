# Cinematic Road Menu 2.0 · Rodovia 17

## Caminhos de entrada

- [Abrir o menu](https://jogoiarexx-blip.github.io/Sobrenatural-Estrada-das-Trevas/). Setas e Enter selecionam opções. No controle, use o direcional ou analógico esquerdo e os botões de confirmar e voltar. O botão **Guia de campo** também responde a **G**.
- **Continuar história** usa a sessão suspensa ou o último ponto de retorno do perfil. **Nova campanha** cria um perfil separado. **Carregar campanha** mantém acesso à campanha original.
- **Diário do caçador** apresenta o objetivo, as evidências registradas e o contrato aceito. **Bestiário** mostra espécies investigadas. **Extras** abre o guia, troca a música ou leva ao treino e à cena técnica. **Créditos** conserva o acesso às licenças.
- **Configurações** permite escolher perfil baixo, médio, alto ou ultra. O limite de 24, 30 ou 60 FPS vale só para o menu. Menu estático e movimento reduzido mantêm o plano parado. A preferência de movimento do sistema também é respeitada.
- O botão de reprodução libera o som nos navegadores que bloqueiam a reprodução automática. A mesma fila da rádio toca as quatro faixas da pasta `Radio/`. Navegadores sem AAC podem recorrer à faixa instrumental. A interface ajusta o volume geral em Configurações.
- [Iniciar diretamente em Blackwood](https://jogoiarexx-blip.github.io/Sobrenatural-Estrada-das-Trevas/?jogar=1) preserva o atalho anterior. Use a raiz do site para entrar no menu e retomar a viagem pelo cartão do perfil.

## O que observar

A abertura é renderizada em WebGL2. A estrada, as luzes e os veículos do menu não fazem parte da simulação da campanha. Os 11 trechos reutilizáveis compartilham uma pista calculada pela distância. O filme alterna entre 12 planos. A câmera do acostamento usa uma passagem em câmera lenta. Os planos altos são substituídos por acompanhamento traseiro antes de um túnel.

Jim e Sam viajam juntos. Bob aparece sozinho, a partir do episódio 3, numa variante vinho com bagageiro. Os dois sedãs compartilham a base geométrica do projeto. A vista do retrovisor usa um enquadramento invertido. Os espelhos na direção livre continuam decorativos. Os reflexos, a iluminação no asfalto e a sombra de contato são aproximações de baixo custo. Os encontros ambientais da abertura não revelam o resultado dos casos.

A temporada desbloqueia a fazenda e o cemitério no episódio 4 e os cenários industriais, Raven Falls e a mina no episódio 5. Uma campanha nova usa a seção inicial. O cartão do perfil antigo só exibe os dados disponíveis. Duração e data do ponto de retorno são registradas a partir desta versão. A gravação complementar ocorre em um ponto externo válido. Uma retomada entre sessões deixa o carro parado. A cidade e os objetivos da campanha não são derivados da estrada do menu.

## Verificações reproduzíveis

| Comando | Cobertura |
|---|---|
| `npm run typecheck`, `npm run lint`, `npm test -- --maxWorkers=2` | Código, continuidade da estrada, câmeras, marcos de história, validação de posição, filtro de instâncias e testes anteriores |
| `npm run pages:prepare`, `npm run build`, `npm run pages:check` | Pacote estático e integridade dos recursos |
| `npx playwright test road-menu.spec.ts visual-shell.spec.ts cabin.spec.ts` | Menu, rádio, perfis, controle simulado, cinco resoluções, aba oculta, equipe, cabine e retomada |
| `npm run perf:report -- road.spec.ts --repeat-each=1` | 30 minutos contínuos, semente 1050, episódio 5, observação de heap após coleta e contadores gráficos |
| `npm run perf:report -- fixture.spec.ts --grep CP03` | Viagem do trio em câmera externa, três amostras de 38 segundos após dois segundos de aquecimento |
| `QA_CABIN_VIEW=1 npm run perf:report -- fixture.spec.ts --grep CP03` | Mesmo percurso na câmera do motorista |

## Resultados locais e limites

A verificação local passou com 191 testes de lógica e integração, dez cenários de navegador em duas rodadas e 38 arquivos de publicação. Foram corrigidos o nome acessível da opção ativa, a duração do efeito de trovão e o tempo de espera da troca de perfil entre carregamentos. Os testes de retorno exigem o saldo original após a troca de perfil e a mesma posição do veículo após recarregar o menu.

O módulo exclusivo da sequência tem 18,58 kB (8,93 kB com gzip). O pacote agora separa a abertura, a leitura do diário, a campanha e o código gráfico compartilhado. O maior arquivo compartilhado tem 621,13 kB (160,44 kB com gzip). Permanece o aviso de tamanho do Vite.

O ambiente de medição usa Chromium 158 com SwiftShader, janela de 1280 × 720 e perfil baixo. Nos primeiros quatro minutos de observação o contador registrou os 12 enquadramentos, os 15 ambientes e os dois motoristas. Os resultados finais do ensaio prolongado, a comparação com a base a70c7d5 e as verificações do GitHub ficam na [revisão da abertura](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pulls?q=is%3Apr+head%3Av2-cinematic-road). O ensaio observa o heap JavaScript e os recursos do renderizador. Não mede VRAM física ou todas as alocações do navegador. A meta de uma GTX 1050 precisa de validação no hardware.
