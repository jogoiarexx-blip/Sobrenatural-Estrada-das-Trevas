# Estrada · sedã de 1967 e painel

## Como conferir no jogo

1. Abra a campanha em Blackwood. Aproxime-se do sedã preto e pressione **F**. A equipe pode viajar junta ou aguardar fora do carro. Vírgula e ponto giram a câmera.
2. Use **W** para acelerar e **S** para frear. Mantendo **S** após a parada, o carro engata a ré. A velocidade é sempre positiva no visor. A letra em destaque distingue parada, avanço e ré.
3. Confira a manobra do GPS acima da escala de 0 a 120 km/h. A marca de 120 é o fim da escala. A máxima de fábrica continua em 54 km/h. O ponteiro acompanha a velocidade da simulação sem arredondamento para km/h inteiros. Quem prefere movimento reduzido vê a posição sem a transição de ponteiro.
4. Estacione no pátio do Posto Pinheiro e pressione **E**. Confira a autonomia antes e depois de abastecer. Abaixo de 20%, o painel indica a reserva e sugere procurar o posto com **M**. Com o tanque vazio, use **L** ao lado do carro parado ou dentro dele para pedir socorro.
5. Saia com **F**. A equipe, o objetivo e o minimapa permanecem na tela. O painel do veículo desaparece.

## Regras da campanha

| Medida | Antes | Agora |
| --- | ---: | ---: |
| Unidades por metro | 1.000 | 800 |
| Autonomia do tanque cheio | 1.800 m | 2.250 m |
| Autonomia de ¼ de tanque | 450 m | 562,5 m |
| Socorro com o tanque vazio | 300 m | 375 m |
| Reserva recolhida na estrada | até 180 m | até 225 m |
| Reposição fracionada após 180 m | $4,50 | $3,60 |

A autonomia cresce 25% porque a mesma quantidade de combustível passa a custear uma distância 1/0,8 vezes maior. Um tanque continua com 1.800.000 unidades. Abastecer pelo serviço completo ainda custa $45. O preço fracionado usa a quantidade efetivamente adicionada. O HUD mostra metros inteiros.

A campanha continua no esquema 3 e conserva o saldo de combustível dos jogos existentes. O cálculo parte da distância real percorrida em ambos os sentidos. A fração de distância ainda não cobrada é carregada entre as gravações durante a viagem. A perda de condição por distância e por impactos segue independente do combustível.

## Modelo e renderização

A carroceria original toma como referência o Impala de quatro portas de 1967. Painéis indexados formam capô, teto, caixas de roda, frisos, grade e para-choques. A pintura calcula o brilho do céu sem uma segunda câmera. Vidros, luzes, freios e rodas completam cinco chamadas de desenho no modelo próximo, além dos ocupantes. As rodas compartilham uma geometria e giram conforme o deslocamento. Apenas o eixo dianteiro esterça.

Os níveis simplificados entram a 20 e 60 m, com histerese de 12%. Os bancos e o volume de colisão existente foram mantidos. O descarte libera as novas malhas, materiais e instâncias. O modelo é gerado no código do projeto, sem logotipos, downloads de modelos ou novas dependências.

## Verificação

- `npm run typecheck`, `npm run lint`, `npm test -- --maxWorkers=2` e `npm run build` validaram o código, com 151 testes em 32 arquivos. O Vite ainda avisa sobre o tamanho do módulo de cena.
- `npx playwright test vehicle.spec.ts economy.spec.ts visual-shell.spec.ts smoke.spec.ts` passou em 17 cenários no Chromium. Há testes de ponteiro a 54 km/h, marcha à ré, parada, abastecimento, carteira vazia, recuperação de WebGL e troca de motorista. A suíte completa inclui a viagem regional e o Foto Íris.
- Em uma parada após cerca de 204,19 m, os saldos antes e depois da mudança foram 1.595.812 e 1.636.650 unidades. O gasto caiu de 204.188 para 163.350 unidades com a mesma distância.

### Primeira comparação curta na rodovia

Chromium 158, SwiftShader por CPU em AMD EPYC 9V74, perfil baixo, janela 1280 × 720, buffer dinâmico 506 × 284. Jim em modo solo, campanha nova, destino marcado pelo diário. Três passagens por versão, com cerca de 1,5 s de espera e 20 m de aceleração antes do trecho entre z = −12 e −175 m. A tabela mostra as medianas das três passagens e os contadores no fim do trecho.

| Versão | FPS mediano | p95 | p99 | Chamadas | Triângulos |
| --- | ---: | ---: | ---: | ---: | ---: |
| Foto Íris (2735874) | 30 | 50,1 ms | 66,7 ms | 66 | 22.228 |
| Sedã e painel | 30 | 83,3 ms | 100 ms | 64 | 25.852 |

As amostras curtas apontaram variação nos quadros lentos, com as duas versões acima da meta no renderizador por software. A medição inicial não intercala as versões nem fixa a semente das campanhas. A comparação controlada e os resultados da integração ficam registrados no [PR 6](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/pull/6). O teste no hardware alvo GTX 1050 permanece pendente.

### Comparação controlada e correção do painel

Repeti o trajeto com a semente 1050, a mesma configuração de vídeo e os mesmos comandos. Após marcar o primeiro destino do diário e aguardar 2,2 s, o carro acelera até z = −12 m. A amostra segue até z = −285 m. A ordem das versões foi A, B, B, A, A, B. Os números abaixo são medianas de três passagens. A coluna de 1% usa o inverso da duração média do centésimo mais lento dos quadros. O heap foi medido após a coleta de lixo pelo DevTools.

| Comparação | p50 | p95 | p99 | 1% em FPS | Heap JS |
| --- | ---: | ---: | ---: | ---: | ---: |
| A · Foto Íris antes do ajuste | 33,3 ms | 50,1 ms | 66,7 ms | 13,8 | 9,27 MB |
| B · Primeiro painel (eac4f73) | 33,3 ms | 83,4 ms | 100 ms | 9,7 | 9,47 MB |
| A · Foto Íris repetido | 33,3 ms | 50,1 ms | 66,7 ms | 13,1 | 9,26 MB |
| B · Painel com contornos | 16,7 ms | 50,0 ms | 66,7 ms | 14,5 | 9,48 MB |

A investigação separou carroceria, rodas, mostrador e elementos de interface. A retirada das sombras desfocadas reduziu o custo de repintura. O painel final usa contornos, regiões separadas para as leituras que mudam e uma escala circular em SVG no minimapa. O carro mantém os mesmos detalhes. No segundo par, nenhuma das seis passagens teve quadro acima de 100 ms. O p95 voltou ao patamar inicial. O heap retido aumentou cerca de 2,4%. A mediana não é uma garantia de taxa de quadros, em especial com renderização por CPU. Estas amostras curtas não substituem os ensaios de 120 s por rota.
