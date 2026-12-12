# Blackwood · A última transmissão

Caso opcional da V2, com base em [3012cca](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/commit/3012cca). Acompanhe o [PR #5](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/5).

## Como investigar

1. Abra **N → Missões paralelas → A última transmissão → Acompanhar no GPS**. Mara fica no acostamento oeste perto do início da Rodovia 17. Se ela saiu em patrulha, confira o horário de retorno em **V → Operações**. O relógio avança fora dos menus.
2. Aproxime-se a pé, pressione **V** e escolha **Investigar a transmissão**. É possível perguntar como Mara reconheceu a voz de Raul. Não é necessário recrutá-la ou aceitar um contrato.
3. Siga até a Rua do Centro, entre no estúdio com **G** e use **E** diante da mesa. Mova o seletor, use as setas ou os botões de ajuste fino. A frequência de **91,7 MHz** habilita a gravação. A pista é textual, com um sinal sonoro opcional.
4. Saia pela porta, atravesse a rodovia e entre na Casa Leal. Aproxime-se de Helena, pressione **E** e pergunte sobre as batidas. A escolha exige confirmação e pode ser revista antes de confirmar.
5. Reabra o caso em **N** para ler a gravação e o desfecho. Consulte a reputação em **V** ou volte a conversar com as testemunhas.

|Escolha|Efeito permanente|
|---|---|
|Manter a fita em família|Até +8 em Blackwood|
|Enviar uma cópia à Ordem|Até +8 com a Ordem dos Caçadores|

A equipe não paga nem recebe dinheiro por este caso. O limite de 100 pontos continua valendo. Fazer a investigação em paralelo preserva o progresso das outras missões. O registro opcional `broadcast` tem verificação de integridade no esquema 3 e integra a transação das cópias principal e anterior. Saves sem esse campo continuam válidos. O GPS pode ser remarcado pelo diário após recarregar.

## Implementação e custo

- `src/missions/broadcast.ts` valida etapas, presença, distância, lado da mesa, frequência e recompensa. A campanha e o armazenamento continuam centralizados nos módulos existentes.
- `src/core/broadcast-mode.ts` controla a interação contextual, o receptor e a confirmação. O diálogo pausa a simulação. A interface reaproveita os efeitos existentes e funciona com o áudio desligado. Não há narração gravada.
- `src/network/contact-view.ts` usa um único lote de caixas para o interlocutor mais próximo, com material próprio e geometria compartilhada. Detalhes e gestos ficam restritos aos primeiros 12 m. Contatos externos são descartados da apresentação além de 32 m ou quando o setor está ausente. A animação de caminhada permanece compartilhada pelos três caçadores.
- Os dois edifícios substituem volumes da mesma dimensão no mesmo quarteirão. As fachadas usam o atlas de placas e os lotes de detalhes do setor. As plantas entram sob demanda. Os móveis usam a malha estática ou as instâncias já adotadas para os interiores. Luzes e água ficam em lotes separados. Os volumes dos objetos e da moradora entram na colisão local.
- Não foram introduzidas dependências, modelos, mapas de textura ou mídias de terceiros. As duas plantas abaixo são dados originais do projeto, versão 1, sob `public/assets/world/blackwood/`. O tamanho gzip foi medido com `gzip -n -c`. A transferência real depende da hospedagem.

|Planta|Bytes|Bytes gzip|SHA-256|
|---|---:|---:|---|
|radio-interior.json|485|255|8e2509b1cf5e192441656d229a687813aa402fb10c6f8bc94224ba413da4cc31|
|leal-interior.json|590|301|ca3514fea23eac88c00461de2d44205d40a717d09110d631d517bc989a561e67|

## Como reproduzir

```sh
npm run typecheck
npm run lint
npm test -- --maxWorkers 1
npm run build
QA_RADIO_CAPTURES=/tmp/radio-captures npx playwright test broadcast.spec.ts --reporter=line
CP00_SAMPLE_MS=10000 CP00_WARMUP_MS=3000 npx playwright test --config playwright.perf.config.ts --grep 'CP14 ' --reporter=line
```

O teste de navegador usa a campanha 1050, os controles do jogo e o subcaminho do Vite. Com a variável de capturas definida, salva as imagens de Mara, do estúdio, do receptor, da sala e da conversa. O percurso de medição CP14 cruza a via logo ao sair do ponto inicial e segue pelo acostamento até Mara. No trajeto anterior, conforme a velocidade de execução, o caçador insistia em caminhar contra o lado de um carro parado na pista. A rota corrigida foi usada nas duas revisões da comparação.

## Validação local

Em Chromium 158 com SwiftShader, o cenário `broadcast.spec.ts` passou em 4,2 minutos. Foram verificados os pedidos individuais dos dois JSON, a mudança automática de rota, a gravação bloqueada em 91,6 e habilitada em 91,7, a saída com Esc e pelo portal, a possibilidade de voltar antes da escolha, a ausência de uma segunda entrega e a recuperação da fita, do capítulo inicial e da reputação +8 em Blackwood ao recarregar. A opção de entregar uma cópia à Ordem foi selecionada e cancelada no navegador. Seu resultado foi verificado na lógica de campanha. Não houve erro de página ou resposta HTTP de erro nesse percurso.

Em uma tentativa anterior no renderizador por software, o carro ainda estava desacelerando quando o teste atingiu o tempo limite. A travessia agora aceita uma espera maior pela mesma velocidade de parada. Ela também passa por 800 × 450 no trajeto de carro e a pé. As capturas dos interiores são de 1280 × 720. Os testes de campanha e travessia que excederam cinco segundos sob carga passaram sem alterar seus limites ao rodar a suíte em série, com 128 testes em 26 arquivos. O ajuste final da distância da câmera externa, o bloqueio dos botões durante o salvamento e as verificações adicionais de GPS e foco são posteriores a essa volta local. Os resultados da revisão final ficam no [PR #5](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/5), junto da comparação CP14.

A medição curta é exploratória. A homologação em GTX 1050 e as passagens longas de 120 segundos seguem pendentes.

## Capturas do percurso

![Mesa e monitores do estúdio](visual/v2-radio-studio.webp)

![Receptor sintonizado com a mensagem legível](visual/v2-radio-tuner.webp)

![Interação com Helena na Casa Leal](visual/v2-radio-leal.webp)

![Pergunta opcional e consequências das duas escolhas](visual/v2-radio-choice.webp)
