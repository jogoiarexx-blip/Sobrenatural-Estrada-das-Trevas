# Raven Falls Viva · A voz da praça

## Percurso

1. Abra **N → Missões paralelas → A voz da praça** e siga a **Praça do Turno** no GPS. Estacione junto à rua e aproxime-se a pé dos toldos. Café e rádio atendem por balcões externos. Use **E** ou o botão com o nome do estabelecimento. Use **Conversar** para ouvir o morador mais próximo.
2. Antes da evacuação, confira as canecas no café e converse com Bia. Depois de concluir o [Poço Nove](QA-poco-nove.md), procure o recibo de Lara no toldo vermelho e a anotação de Davi no verde. Ambos ficam disponíveis mesmo com o plantão encerrado. As pistas aparecem em **N** em qualquer ordem.
3. Entre 20h e 05h30, siga o chamado de Silas até o receptor no centro da praça. De dia, espere até 20h30 no café. À noite, o mesmo balcão permite avançar até 06h30.
4. Mova o seletor com as setas ou com os botões de 10 kHz. Use a leitura do recibo e a correção da rádio. Transmita a resposta. Se ouvir estática, ajuste e tente novamente. No fim, confira o silêncio do receptor, a mudança nas falas e o registro após recarregar.

## Onde encontrar os moradores

| Morador | Horário local | Atividade |
|---|---|---|
| Bia Ramos | 06h–21h | Serve café. Visita a feira na hora anterior e na seguinte ao expediente se o tempo permitir. |
| Otávio Vale | 16h–02h | Apresenta o programa da Farol. Entrevista moradores das 14h às 16h quando não há tempestade. |
| Lara | 06h–22h | Inspeciona a linha das 09h às 18h. Nos demais horários do turno e nas tempestades fica no café. |
| Davi | 12h–03h | Revisa os cabos até as 20h e depois ajusta o transmissor. Também vai para a rádio nas tempestades. |

## Verificação reproduzível

- Execute `npm run typecheck`, `npm run lint`, `npm test -- --maxWorkers=2`, `npm run pages:prepare`, `npm run build` e `npm run pages:check`.
- `tests/integration/frequency.test.ts` cobre a ordem das pistas, as 24 combinações de leitura e correção, os limites da noite, os percursos, a gravação e a liberação da aparição.
- `npx playwright test square.spec.ts` usa dois perfis isolados junto ao café, um antes e outro depois da evacuação. Na semente 1050, 720 kHz menos 10 kHz resulta em 710 kHz. O teste inclui uma tentativa errada, uma recarga e um diálogo em janela de 360 × 740.
- Para medir o custo da praça, use a base 7a87b77 e a versão nova em 1280 × 720 no perfil baixo. Posicione Jim e Sam em x = −19, z = −1397, câmera voltada aos balcões, semente 1050, às 20h40 após o resgate. Faça três execuções com 30 segundos de aquecimento e 120 de coleta. Compare quadros, p95, p99, chamadas de desenho, triângulos e heap. Essa cena parada não mede a viagem de carro. GTX 1050 e celular físico ainda requerem teste.

## Custo do piso

Na primeira implementação, a calçada inteira cobria uma segunda camada de asfalto. A laje e suas juntas usavam caixas com o material da fachada. Em três amostras da rota acima com Chromium 158 e SwiftShader em CPU AMD EPYC 9V45, a mediana do p95 passou de 33,4 ms na base para 49,9 ms. A versão corrigida mantém o asfalto só entre a calçada e a pista. As juntas e a laje agora usam 14 planos instanciados com a textura de grão já carregada na cena. A troca retira 140 triângulos da praça e acrescenta uma chamada de desenho. As amostras finais e a comparação de quadros estão no [PR 23](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/23).
