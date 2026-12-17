# Raven Falls · Poço Nove

## Onde começar

Conclua [Abaixo da linha](QA-abaixo-da-linha.md). Em **N → Missões paralelas**, use **Seguir o Poço Nove no GPS**. Entre na Galeria do Eco com **G**, passe por qualquer lado da grade e siga os trilhos até a passagem transversal do fundo. No centro, procure a plataforma com listras amarelas e uma luz verde.

## Percurso

1. Acione **Descer ao Poço Nove** com **E**, **X** ou pelo botão na tela. A equipe presente na galeria desce junto. O elevador permite voltar antes de terminar.
2. Procure Lara à esquerda e Davi à direita. Liberte os dois em qualquer ordem. Os capacetes e os losangos amarelos identificam os sobreviventes. Na água, o passo normal cai para 68% e correr fica indisponível. Para correr, use as laterais.
3. Avance até as duas correntes depois dos resgates. O Afogado ataca a posição marcada no início do aviso. Desvie dos ataques espontâneos. Só os golpes provocados pelo barulho de uma corrente soltam a âncora.
4. Chegue perto de uma corrente e use **E**. Assim que aparecer o círculo vermelho, saia dele. O painel confirma quando você está fora. O primeiro golpe provocado leva três segundos e o segundo leva dois. Cada acerto no caçador tira até 18 PV e deixa pelo menos 1 PV. Se errar, aguarde a recuperação e tente de novo.
5. Depois que a água baixar, volte à plataforma e escolha **Evacuar os mineiros**. Confira em **N** que Lara e Davi chegaram à superfície. A água e o chefe permanecem ausentes nas visitas seguintes.

## Verificação

- `npm run typecheck`, `npm run lint`, `npm test -- --maxWorkers=2`, `npm run pages:prepare`, `npm run build` e `npm run pages:check`.
- `npx playwright test depths.spec.ts shaft.spec.ts` verifica os dois caminhos da galeria e a continuação com a energia ligada. O roteiro do poço usa um perfil de teste com a dupla na porta da galeria, semente 1050. Inclui troca de caçador, subida parcial, retorno, um golpe recebido, duas esquivas e recarga após a evacuação.
- `tests/integration/shaft.test.ts` exercita as quatro combinações de resgate e correntes, adulteração do salvamento, dano, marcas de impacto e liberação dos lotes. A geometria e os sons são gerados no próprio jogo.
- Para comparar com c045837, use Jim e Sam com a mesma semente, perfil baixo em 1280 × 720 e a câmera voltada para a mesa de escuta no salão da galeria. Espere 30 segundos e registre 120 segundos por execução. Os resultados dessa rota não representam a luta no piso inferior. GTX 1050 e celular físico ainda precisam de validação.

## Lotes do piso inundado

Na fase das duas correntes, durante a marcação do golpe, a malha fixa tem 2.580 triângulos e 118.680 bytes de vértices e índices. O lote animado usa 257 das 268 instâncias reservadas. Suas matrizes e cores ocupam 20.368 bytes. O plano de água reserva mais 76 bytes. São 139.124 bytes próprios desses três lotes. A conta exclui texturas, caixa compartilhada, caçadores e alocações do navegador. O teste de integração verifica capacidade, descarte e o teto de 256 KiB.
