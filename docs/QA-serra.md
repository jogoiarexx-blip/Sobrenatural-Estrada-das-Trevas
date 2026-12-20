# Estrada da Serra

## Viagem

Abra **M**, escolha o destino e selecione **Estrada da Serra** em **Preferência**. O mapa marca essa via em azul, os caminhos de terra em tracejado e o percurso ativo em amarelo. Saindo de Blackwood, vire a leste na Rua do Centro ou no Trevo do Pinhal. Na estrada, o GPS recalcula ao errar uma entrada. A Rodovia 17 e a estrada rural continuam disponíveis.

| Cidade | Destino no GPS | Referência |
|---|---|---|
| Blackwood | Vila do Pinhal | Casas de telhado inclinado e galpão vermelho |
| Silent Creek | Vila das Águas | Varanda de madeira e fachada verde |
| Raven Falls | Fundição Velha | Três chaminés com luzes vermelhas |

Estacione no pátio à frente das bombas. Pressione **E** para abrir os serviços de combustível e reparo. As fachadas novas são externas. A Ponte Alta liga a segunda e a terceira cidade. As entradas da serra e da rodovia dão o mesmo marco de visita de cada cidade, uma única vez.

## Bunker

Em **M**, escolha **Bunker dos Caçadores**. Siga pela Rodovia 17, passe o Posto Pinheiro e entre à esquerda no Ramal da Vigília, antes da cabana. Estacione no pátio da mata e siga a pé até a porta. Use **G** para desbloquear ou entrar. Propriedade, depósito, bancada, enfermaria e rádio usam os mesmos dados de campanha. O poste âmbar e o malote continuam perto do início para preservar a investigação. Ao retomar uma partida na porta antiga, use o GPS para chegar à nova.

## Verificação

- Rode `npm run typecheck`, `npm run lint`, `npm test -- --maxWorkers=2`, `npm run pages:prepare`, `npm run build` e `npm run pages:check`.
- Rode `npx playwright test highlands.spec.ts properties.spec.ts watchlight.spec.ts` para verificar a ponte, o GPS, os serviços e o bunker. Os testes de propriedade começam numa parada perto do ramal. A missão A última entrega cobre o percurso longo de ida e volta.
- A comparação usa Chromium com SwiftShader, 1280 × 720, perfil baixo e semente 1050. Jim e Sam estão em Silent Creek após o Poço Nove, às 20h40, em x = 21 e z = −959, com a câmera voltada para leste. Faça três medições de 120 s após 30 s de aquecimento em cada versão. O cenário parado compara o acesso à vila, sem representar o desempenho do percurso inteiro nem uma GPU física.
