# Silent Creek · O negativo da colina

Na gravação da Galeria do Eco, o sino toca duas vezes. Mas Elias garante que tirou o badalo há onze anos. Em Silent Creek, uma câmera de fole ainda aponta para a janela do estúdio onde ele costumava revelar as fotos da paróquia.

## Como investigar

1. Abra **N → Missões paralelas → O negativo da colina → Seguir para o Foto Íris no GPS**. O caso também aparece em **História principal** durante a investigação de **Vozes Emprestadas**. Quem já identificou a fita da mina ouve a versão de Bob em texto. O estúdio fica a oeste da rodovia, entre a Fazenda Holloway e o Bar do Riacho.
2. Procure o toldo listrado e entre pela porta da frente com **G**. Caminhe pelo tapete até a parte de trás do tripé. Use **E**, **X** ou o botão de ação.
3. Escolha uma cena com **1**, **2**, **3** ou pelos botões. Use as setas no controle de foco, a roda do mouse ou arraste o seletor. Quando aparecer **Em foco**, fotografe com **E**, **X** ou clique. **Esc** sai do visor. O foco tem indicação textual e funciona sem som.
4. Abra o **Álbum do Foto Íris** no cartão da missão. Use **Virar a chapa** para conferir o outro lado de cada registro. O contador considera apenas os dois vestígios da igreja. A terceira foto é opcional. Termine o álbum antes da entrega se quiser guardar as três.
5. Com as duas pistas, o GPS indica a Igreja da Colina. Se estiver acompanhando outro caso, marque este no diário. Entre com **G** e vá até o livro dourado à direita do altar. Leia as opções antes de confirmar. É possível voltar ao livro ou sair sem entregar.
6. Encontre Inês Vale perto do Bar do Riacho e converse com **V**. Ela comenta as chapas e quem ficou com elas. A resposta depende do registro salvo. Para concluir o capítulo 6, ainda é preciso voltar ao pátio e proteger o hospedeiro.

## Regras e persistência

- A janela e o campanário correspondem aos dois vestígios do pátio. As rotas podem ser combinadas. Investigar antes do capítulo 6 não avança a história. O retrato tem uma explicação comum e fica disponível no álbum de quem o fotografou.
- A paróquia concede até quatro pontos de reputação em Silent Creek. A outra opção concede até quatro pontos com a Sociedade do Véu. A entrega é única, com limite de 100. A escolha sobre o mapa dos selos, as demais relações, o dinheiro e a experiência continuam independentes. O desfecho é lembrado no diário e no epílogo. Ashfield é uma pista narrativa para uma futura região.
- A campanha usa os campos opcionais `negatives` e `negativesHash` no esquema 3. Cada exposição e a entrega passam pela transação da campanha e atualizam a cópia de recuperação. Campanhas anteriores continuam válidas. Após recarregar, selecione o caso no diário para retomar o GPS.
- O visor usa a cena 3D e a câmera já existentes. As imagens latentes ocupam o fim do lote de luzes. O álbum reconstrói cópias frontais de 240 × 240 a partir das mesmas peças ao abrir. O save guarda somente as descobertas e a escolha. Não há captura da câmera do dispositivo, envio de imagens, novas texturas nem dependências adicionais.

## Como reproduzir

Com Node 24, dependências do projeto e Chromium do Playwright instalados, execute na raiz do repositório.

```sh
npm run typecheck
npm run lint
npm test -- --maxWorkers=2
npm run build
QA_IRIS=../iris-capturas npx playwright test iris.spec.ts smoke.spec.ts camera-axes.spec.ts moon.spec.ts season.spec.ts
QA_IRIS_DELIVERY=veil npx playwright test iris.spec.ts
QA_INTERIOR_PERF=1 npx playwright test raven.spec.ts
```

O teste do Foto Íris carrega uma campanha determinística no capítulo 6 com a fita da mina identificada. A equipe parte de Blackwood, muda para Solo, dirige, entra no estúdio e tenta fotografar fora de foco. O teste registra o retrato e a janela, sai do visor, retorna ao tripé e fotografa o campanário. Em seguida, ele verifica o GPS, o carregamento de cada planta ao entrar, a confirmação na igreja e a recuperação do álbum e dos vestígios após recarregar. A variável `QA_IRIS` é opcional e indica a pasta de capturas. O caminho padrão entrega as chapas à paróquia. Com `QA_IRIS_DELIVERY=veil`, o teste escolhe Inês e verifica a outra lembrança no diário.

Na validação local, a verificação de tipos, o lint, os 148 testes unitários e de integração e a build de produção passaram. O script de integridade verificou os 29 arquivos da build por SHA-256 em servidor local sob o subcaminho do Pages. O módulo de cena minificado passou de 858,58 para 873,80 kB e de 252,24 para 258,38 kB com gzip. O Vite mantém o alerta de módulo acima de 500 kB.

Em execuções locais de Chromium, passaram os 12 cenários selecionados de câmera, temporada, carregamento, Foto Íris e carrilhão de Silent Creek. Também passaram a entrega alternativa a Inês e o teste de contraste do relato de Bob. O último verifica no navegador se a cor aplicada ao texto sobre papel claro alcança pelo menos 4,5 para 1. As verificações foram feitas ao longo da implementação. A suíte completa do repositório roda no GitHub Actions.

## Recursos e limites da medição

A comparação usa a base [ba9464d](https://github.com/jogoiarexx-blip/Sobrenatural-Estrada-das-Trevas/commit/ba9464d). A planta do Foto Íris tem 602 bytes. A ativação das imagens altera a contagem visível de instâncias e mantém os dois lotes de cenário. Os testes verificam o descarte de recursos locais sem liberar o atlas e a geometria compartilhados.

| Dados locais de geometria e instâncias | Base | Com Foto Íris |
|---|---:|---:|
| Pico dos vetores de instâncias dos setores ativos | 280.144 B | 281.664 B |
| Vetores dos setores ativos em frente ao estúdio | 215.664 B | 217.184 B |
| Geometria e instâncias do interior da igreja | 11.020 B | 12.084 B |
| Geometria e instâncias do estúdio | Sem interior | 111.204 B |

Medição em Node, com três repetições de dez travessias alternadas da Rodovia 17 por revisão. Cada percurso usou 101 posições de z = −220 a −1520 m ou no sentido inverso, dez atualizações por posição, antecipação de ±16 m/s e os setores e sementes de `region.json`. A medição final da rua usou z = −885,5 m. A soma considera as matrizes e cores de instâncias alocadas, inclusive as ocultas. Nos interiores inclui também os atributos e índices de malhas locais. As medições excluem texturas, recursos compartilhados, HUD e memória do driver. Não medem o uso total de VRAM.

### Controle no Arquivo da Mina

Uma passagem de referência por versão em Chromium 158.0.8127.0, SwiftShader e AMD EPYC 9V74 virtualizado. Seed 1050, Jim solo, perfil Médio, movimento reduzido, janela de 800 × 450 e renderização de 720 × 405. A soma de quadros usa 120 s após 30 s de aquecimento. FPS mediano é 1.000 dividido pela mediana do intervalo entre quadros em ms. O indicador de 1% baixo é 1.000 dividido pelo p99 dos intervalos.

| Revisão | Posição final (x, z) | Quadros | FPS mediano | p95 | p99 | 1% baixo | Intervalos acima de 100 ms |
|---|---|---:|---:|---:|---:|---:|---:|
| ba9464d | 0,13 e −1,27 | 7.176 | 59,9 | 16,8 ms | 16,8 ms | 59,5 | 0 |
| Foto Íris | −0,11 e −1,03 | 7.198 | 59,9 | 16,7 ms | 16,8 ms | 59,5 | 0 |

O arquivo manteve 13 chamadas e 5.636 triângulos. Essa amostra compara o mesmo ponto de uma região já jogável e tem a tolerância de caminhada do teste. Foi feita antes do ajuste final no livro e da visualização das cópias no álbum. A taxa não representa a cidade inteira nem o desempenho do visor. Faltam as três repetições de tempo de quadro por rota, comparação de cache frio e quente e validação na GTX 1050.
