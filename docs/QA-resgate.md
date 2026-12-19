# V2 · Ecos no acostamento

## Como jogar

1. Aproxime-se do sedã parado a pé, fora de combate. Pressione **T** ou clique em **Porta-malas**. Guarde ou retire uma unidade por vez. O mostrador indica o total nos 12 espaços. Os dois grupos têm acesso à mesma carga.
2. Selecione **Levar maleta e marcar no GPS**. A maleta vermelha tem espaço próprio. Feche o painel e siga para a Curva dos Pinheiros, entre o poste da Vigília e o Motel Alvorada. Em Blackwood, a Aurora em 91,7 FM também acompanha o caso.
3. Pare no acostamento, desça com **F** e procure duas figuras sinalizando com luzes. Aproxime-se a pé, use **E** e escolha **Examinar pulseira** em cada ponto. Os marcos têm nomes e cores. Consulte os registros e retome a rota em **N → Missões paralelas**.
4. Leia a impressão da direita para a esquerda e compare com as duas pulseiras. Aproxime-se da caçadora escolhida e entregue a maleta. Se a figura desaparecer, leve a maleta à outra. O diário e a Aurora registram o desfecho.

## Persistência e limites

O comando de transferência move uma unidade entre a mochila e o carro na mesma transação. O teto da mochila continua em 30 por tipo. Não há mudança em preços, dinheiro, combustível ou estoque do comerciante. A maleta não pode ser vendida. Os resultados do resgate dão +4 ou +2 de confiança em Blackwood, até 100. A recompensa não se repete.

Os campos opcionais `cargo` e `rescue` do formato 3 têm somas de verificação vinculadas à campanha. Os saves antigos começam com o compartimento disponível e vazio. Marcar a rota de novo pelo diário recupera a orientação depois de recarregar a página. Os números são determinados pela semente da campanha.

A tampa, as malas, as figuras e os marcos usam a geometria compartilhada da cena. São quatro malhas instanciadas que só aparecem com o compartimento aberto ou na área do encontro durante o caso. Os gestos são atualizados a 12 Hz. A preferência por movimento reduzido elimina o balanço do braço e abre a tampa sem transição. O diálogo pausa a partida durante as transferências.

## Validação local

- `npm run typecheck`, `npm run lint` e `npm test -- --maxWorkers=2` passaram. São 166 testes em 35 arquivos, com nove testes novos. A solução da pista foi conferida em 1.003 sementes, incluindo o limite superior de 32 bits.
- `npm run pages:prepare`, `npm run build` e `npm run pages:check` conferiram 33 arquivos. A cena passou de 907,83 para 920,81 kB, ou de 272,10 para 277,07 kB com gzip. O aviso do Vite sobre o tamanho do pacote da cena permanece. A pasta Radio continua intacta.
- `npx playwright test rescue.spec.ts smoke.spec.ts` cobre os dois desfechos, depósito, retirada, recarga, diário, trajeto de carro, GPS, rádio e os quatro testes básicos do jogo.

## Desempenho

O comando `npm run perf:report -- --grep CP03` percorre a rota com o trio a bordo, rádio desligado e semente 1050. Chromium 158 com SwiftShader em perfil baixo, tela de 1280 × 720 e buffer de 506 × 284. Medianas de três viagens por versão, com 2 s de aquecimento e 38 s de amostra cada. Na primeira implementação, os modelos já existiam ao iniciar a campanha. Na versão final, a cena só cria essas malhas ao abrir o porta-malas ou chegar perto do encontro.

| Indicador | Base 1bb251f | Primeira implementação | Sob demanda |
|---|---:|---:|---:|
| FPS mediano | 59,88 | 59,88 | 59,88 |
| Tempo p95 (ms) | 49,9 | 50,0 | 49,9 |
| Tempo p99 (ms) | 50,1 | 66,6 | 50,1 |
| FPS do 1% mais lento | 14,54 | 13,33 | 14,11 |
| Pico de chamadas de desenho | 79 | 79 | 79 |
| Memória após coleta (bytes) | 9.589.076 | 9.615.436 | 9.615.440 |
| Quadros acima de 100 ms | 2 | 1 | 1 |
| Maior intervalo entre quadros (ms) | 166,7 | 150 | 150 |

As medianas finais de p95 e p99 voltaram aos valores da base. Uma das três viagens finais ainda registrou 66,6 ms no p99. O 1% mais lento perdeu 0,43 FPS frente à base. As metas de 33,3 e 50 ms continuam pendentes neste ambiente. A amostra curta mede a condução comum, com o caso inativo. Ainda faltam medições no encontro, no protocolo longo e em GTX 1050 física.
