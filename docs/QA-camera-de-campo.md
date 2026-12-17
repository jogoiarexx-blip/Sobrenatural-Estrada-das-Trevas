# Blackwood · Câmera de campo

## Como investigar

1. Vá a pé até a borda sul da praça de Blackwood, à direita da rodovia. Procure o selo partido no caso **O Selo da Praça**. Se já coletou esse rastro, escolha outra caçada ou aceite um contrato novo.
2. Na área da caçada, pare de 1 a 8 metros do rastro principal, sem paredes ou carro no caminho. Pressione **C** ou toque em **Fotografar rastro**. A câmera enquadra o vestígio e pausa a ação.
3. Ajuste a distância em passos de 25 cm com as setas, o controle deslizante ou os botões de ajuste. A indicação escrita acompanha a nitidez. Quando aparecer **Foco nítido**, use **Enter** no controle deslizante ou toque em **Fotografar**.
4. Compare a foto e sua descrição com as duas conclusões. Uma leitura errada dá uma dica. **Esc** fecha a câmera. O acerto registra o vestígio uma vez.
5. Volte ao cenário e investigue outra fonte com **B**. Consulte **J → Caçadas** ou **J → Contratos** para ver a miniatura e a conclusão.

| Caçada | O que examinar |
|---|---|
| O Ninho da Rodovia | Perfurações na roupa e tamanhos das solas |
| Rastros de Lua | Alinhamento das pegadas antes e depois da mudança |
| O Selo da Praça | Distribuição dos fragmentos em volta do selo |
| Vozes de Blackwood | Posição dos cortes nas árvores |
| Contratos de fantasma | Diferença entre as duas bordas de gelo |

Os contratos das demais espécies também aceitam a foto. O caso fixo da espécie fica reservado durante o contrato. As missões da temporada, o tripé do estúdio e O Quarto 12 seguem os fluxos anteriores. Dentro do sedã, **C** mantém a função de rádio.

## Álbum e acessibilidade

A foto combina o cenário do jogo com um desenho original feito em código. O detalhe também aparece em texto. A imagem fica apenas neste navegador, com espaço para as quatro caçadas fixas e o último contrato fotografado por perfil. As miniaturas não acompanham o save exportado. O registro escrito continua válido mesmo sem espaço para a foto. É possível coletar o mesmo vestígio com **B** de perto.

## Verificação

- Testes unitários de foco, distância, obstáculos, posição do sedã, duplicação e cobertura das cinco espécies em mil sementes de contratos.
- Playwright em Chromium com WebGL por software. Na praça, saída sem coleta, foco por teclado e botões, correção após engano, saldo preservado, foto após recarregar e confirmação por voz. Simulação de falta de espaço para conferir a persistência da pista escrita. Em 360 × 740, verificação do contrato e separação da caçada fixa.
- Comandos locais `npm run typecheck`, `npm run lint`, `npm test -- --maxWorkers=2`, `npm run pages:prepare`, `npm run build`, `npm run pages:check` e `npx playwright test field-camera.spec.ts hunts.spec.ts combat.spec.ts`.

## Desempenho no combate da praça

Amostras curtas do CP07, semente 1050, Chromium 158 com SwiftShader em AMD EPYC 9V45. Perfil baixo, 1280 × 720, buffer 568 × 319, dois segundos de aquecimento e oito de amostra por execução. A rota usa a coleta de perto, dirige até a praça e inicia o combate. Mede o custo com a câmera guardada. A abertura da câmera foi testada separadamente pelo Playwright.

A primeira série de três execuções por versão mostrou p95 de 50,1 e 66,6 ms. Uma segunda série alternada apresentou 50,1 ms nas duas versões. A câmera agora descarta a consulta ao mundo logo no início em combate. O HUD reaproveita a verificação de disponibilidade e evita reescrever textos e atributos inalterados. A tabela mostra a comparação final com três pares alternados entre a base 997950c e o pacote ajustado.

| Mediana por versão | Base | Com câmera e HUD ajustado |
|---|---:|---:|
| FPS mediano | 29,94 | 29,94 |
| p95 em ms | 50,1 | 50,1 |
| p99 em ms | 66,7 | 83,3 |
| 1% mais lento em FPS | 13,84 | 12,00 |
| Pico de chamadas de desenho | 44 | 44 |
| Pico de triângulos | 9.814 | 9.826 |
| Heap após coleta em bytes | 10.893.276 | 11.000.520 |
| Quadros acima de 100 ms | 0 | 0 |

A média de quadros por segundo das três janelas foi de 25,58 para 25,96. Os p99 individuais foram 66,6 / 66,7 / 83,3 ms e 83,3 / 66,6 / 83,3 ms. Os quadros mais lentos pioraram na mediana e as duas versões excederam o orçamento de tempo em software. Não houve redução de qualidade. Faltam a medição longa em GTX 1050 e a validação em um celular físico.
