# V2 · A última entrega

## Como jogar

1. Abra **N → Missões paralelas → A última entrega** e selecione **Seguir a entrega no GPS**. Estacione antes do poste âmbar no acostamento oeste, entre a entrada do bunker e a Curva dos Pinheiros. Aproxime-se a pé e use **E** para retirar a lente.
2. Se ainda não tiver o bunker, conclua um contrato ou uma caçada. A lente fica guardada. Use **G** na entrada do bunker e escolha **Desbloquear pelo primeiro caso**. Feche o painel e use **G** outra vez para entrar.
3. Pegue a bobina de cobre no armário à esquerda. Siga a faixa no chão até a mesa central e pressione **E**. A mesa de rádio já faz parte do bunker. A melhoria de bancada em Propriedades continua atendendo aos projetos de Evolução.
4. Na tela de calibração, alinhe o traço contínuo com o pontilhado. Use as setas em cada controle ou arraste os cursores. Também é possível conferir os números de pulsos e ganho. Ao alinhar as duas medidas, selecione **Montar farol**.
5. Saia pela porta, volte ao poste e acenda o farol. Siga as pegadas luminosas a noroeste até a mala. Leia a carta e transmita a fita para a central.

Em **N → Missões paralelas**, volte à ficha do caso ou consulte a mesa do bunker com **E**. A central permite marcar as reservas de combustível do Mirante do Vale e o kit médico da Subida da Serra. Os horários seguem o relógio do jogo. O kit só emite sinal entre 20h e 5h30. Aproxime-se pelo acostamento leste, pare e use a interação do evento. Reservas já recolhidas aparecem como tal.

## Regras e persistência

A equipe compartilha as peças exclusivas da história. Não é preciso comprar material, ampliar a mochila ou ter uma vaga livre no sedã. O avanço é salvo na mesma transação da experiência de fabricação ou investigação, com os limites normais de nível. Não há cobrança ou alteração do preço dos produtos.

A etapa opcional `watch` do formato 3 tem soma de verificação vinculada à campanha. Saves antigos começam sem a lente. A partir da bobina, a leitura exige o bunker no registro de propriedades. A semente mantém a solução do painel e a posição da mala após a recarga. O GPS pode ser reativado no diário.

O poste tem colisão própria. A rota de carro termina no acostamento e a trilha é percorrida a pé. As pegadas aparecem de uma vez quando o movimento reduzido está ativo. O poste compartilha os lotes de estruturas e lâmpadas do setor. A mala e as pegadas usam uma única malha instanciada que só é criada na etapa da trilha, perto do encontro, e liberada ao encerrar o caso. A mesa e os arquivos usam os lotes de geometria e luz da sala, carregados ao entrar.

## Verificação local

- `npm run typecheck`, `npm run lint` e `npm test -- --maxWorkers=2` passaram. Os 171 testes em 36 arquivos incluem as duas rotas da mala, calibração inválida, bloqueio de etapas, migração, integridade das gravações, colisões e proteção contra repetição dos bônus.
- `npm run pages:prepare`, `npm run build` e `npm run pages:check` conferiram os 33 arquivos do site. O arquivo da cena passou de 920,81 para 934,10 kB, ou de 277,07 para 282,06 kB com gzip. O aviso do Vite sobre o tamanho da cena permanece.
- `npx playwright test watchlight.spec.ts smoke.spec.ts` passou nos seis cenários. A campanha 1050 cobriu o caso completo com ajuste por teclado, recarga e rota para combustível. A 1051 verificou a central no bunker à noite, combustível indisponível após a coleta e GPS para o kit. As capturas em 1280 × 720 foram conferidas durante o percurso.
- Durante o desenvolvimento, o teste de colisões detectou que a rota passava sobre a base sólida do poste. A parada foi movida para o acostamento mantendo a colisão e as verificações originais.

## Rota de referência

`npm run perf:report -- --grep CP03` em Chromium 158 com SwiftShader, perfil baixo, tela 1280 × 720 e buffer 506 × 284. Trio no sedã, semente 1050 e rádio desligado. Três viagens por versão, 2 s de aquecimento e 38 s de amostra cada. Os resultados são medianas das viagens.

Na primeira comparação, o poste independente acrescentou uma chamada de desenho e o p99 chegou a 66,7 ms. O poste passou a compartilhar os lotes do setor. Depois das três viagens da versão final, repetimos o teste em mais três pares alternando a versão anterior e a nova.

| Indicador | Base eda12ee | Com poste separado | Versão final | Base alternada | Final alternada |
|---|---:|---:|---:|---:|---:|
| FPS mediano | 59,88 | 59,88 | 59,88 | 59,88 | 59,88 |
| Tempo p95 (ms) | 49,9 | 50,0 | 50,0 | 49,9 | 50,0 |
| Tempo p99 (ms) | 50,1 | 66,7 | 66,6 | 50,1 | 50,1 |
| FPS do 1% mais lento | 15,72 | 12,47 | 12,47 | 14,32 | 14,11 |
| Pico de chamadas de desenho | 79 | 80 | 79 | 79 | 79 |
| Memória após coleta (bytes) | 9.656.880 | 9.738.936 | 9.656.188 | 9.604.560 | 9.723.760 |
| Quadros acima de 100 ms | 1 | 2 | 1 | 1 | 1 |
| Maior intervalo (ms) | 133,4 | 150,0 | 150,1 | 166,6 | 150,1 |

Nas seis viagens por versão, o p99 mediano passou de 50,1 para 58,35 ms e o desempenho do 1% mais lento passou de 14,66 para 13,18 FPS. A carga de desenho voltou à base, mas ainda há variação nos quadros lentos. As metas de p95 e p99 continuam pendentes no renderizador por software. O percurso mede condução com o caso inativo. Ainda falta medir o interior, o encontro e o protocolo longo em uma GTX 1050 física.
