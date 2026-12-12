# Roadmap visual

O trabalho parte do CP14 / V0.13, commit `05208538c1ad2eaedbcf9e74a2be89075a41aead`. A linha visual evolui na branch `visual-overhaul` com os marcos narrativos regidos pelo [ROADMAP](ROADMAP.md). Usar [ART_BIBLE](ART_BIBLE.md), [ASSETS](ASSETS.md), [PERFORMANCE](PERFORMANCE.md) e [TESTING](TESTING.md) para aprovar cada etapa. A referência é realismo estilizado, com arte original e identidade de terror rodoviário.

O [CP16.5](CP16-imersao.md) integra a interface RV01 à campanha do CP16.4. Os itens de cenário e modelos ainda estão em desenvolvimento.

## RV01 — Interface profissional e experiência do jogador

- Transformar o jogo em uma experiência de tela inteira.
- Remover a aparência de página HTML.
- Eliminar espaços vazios ao redor da cena.
- Criar menu inicial cinematográfico.
- Criar opções Novo Jogo, Continuar, Configurações e Créditos.
- Criar menu de pausa integrado.
- Criar HUD profissional e minimalista.
- Criar barras de vida e resistência.
- Criar indicadores dos três caçadores.
- Criar minimapa funcional integrado ao GPS.
- Criar bússola e marcadores de objetivos.
- Criar indicadores de munição e equipamento.
- Criar interações contextuais próximas ao jogador.
- Criar interface de direção com velocímetro e combustível.
- Reformular diário, bestiário, inventário, propriedades, serviços e evolução.
- Criar telas de carregamento.
- Criar transições suaves.
- Criar configurações gráficas, sonoras e de controles.
- Adicionar opção de tela cheia.
- Ocultar ferramentas de desenvolvimento durante a campanha.
- Manter os modos técnicos disponíveis separadamente.
- Garantir que a interface não bloqueie os controles ou a câmera.

## RV02 — Reconstrução dos personagens

- Reconstruir visualmente Jim, Sam e Bob.
- Utilizar proporções humanas naturais.
- Criar rostos, cabelos, mãos, roupas, calçados e acessórios detalhados.
- Diferenciar as silhuetas dos personagens.
- Utilizar modelos GLB otimizados e esqueletos humanoides compartilhados.
- Implementar animações naturais de caminhada, corrida, combate, mira, recarga, investigação, interação e entrada nos veículos.
- Implementar transições suaves entre animações.
- Corrigir personagens flutuando, deslizando ou atravessando objetos.
- Melhorar a câmera em terceira pessoa.
- Implementar colisão de câmera.
- Implementar LOD para personagens e NPCs.

## RV03 — Reconstrução dos veículos

- Reconstruir o carro principal com geometria detalhada.
- Criar carroceria, vidros, rodas, pneus, retrovisores e interior.
- Criar portas, capô e porta-malas funcionais quando compatíveis com a jogabilidade.
- Melhorar materiais metálicos e pintura.
- Implementar faróis, lanternas, luzes de freio e ré.
- Melhorar suspensão e movimentação visual das rodas.
- Melhorar entrada e saída dos personagens.
- Melhorar posicionamento dos passageiros.
- Melhorar câmera de direção.
- Preservar física, colisões, combustível, danos e sistemas existentes.

## RV04 — Motor gráfico e iluminação

- Auditar a configuração atual do renderizador.
- Implementar materiais PBR.
- Melhorar sombras e iluminação ambiental.
- Implementar iluminação coerente com o horário.
- Melhorar céu, nascer e pôr do sol.
- Implementar neblina atmosférica.
- Melhorar chuva, tempestades e superfícies molhadas.
- Implementar correção de cores.
- Implementar exposição e tone mapping adequados.
- Melhorar lanternas e faróis.
- Avaliar ambient occlusion, bloom e reflexos conforme custo-benefício.
- Criar níveis gráficos escaláveis.
- Evitar efeitos excessivos que prejudiquem visibilidade e desempenho.

## RV05 — Reconstrução das cidades e estradas

Começar por Blackwood e posteriormente aplicar o padrão visual a Silent Creek e Raven Falls.

- Reconstruir estradas com texturas de asfalto.
- Criar acostamentos, calçadas, cruzamentos e sinalização.
- Melhorar relevo e terrenos.
- Criar vegetação variada.
- Criar árvores detalhadas e otimizadas.
- Criar casas com arquitetura diversificada.
- Melhorar motel, posto de combustível, comércio e cabanas.
- Criar cercas, placas, postes, lixeiras e objetos urbanos.
- Criar estacionamentos e acessos coerentes.
- Melhorar transições entre áreas urbanas e rurais.
- Eliminar grandes espaços vazios sem propósito.
- Adicionar detalhes ambientais que contem histórias.
- Preservar rotas, colisões, pontos de missão e navegação.
- Utilizar construção modular e reutilização inteligente de assets.

## RV06 — Interiores e atmosfera de terror

- Reconstruir interiores existentes.
- Melhorar quartos de motel, bunker, posto, cabanas e demais locais investigáveis.
- Criar móveis, portas, janelas e objetos interativos.
- Criar iluminação interna realista e otimizada.
- Criar ambientes abandonados e sinais de atividade sobrenatural.
- Melhorar sombras e efeitos de lanterna.
- Adicionar sons ambientais e áudio espacial.
- Criar sensação de suspense sem depender exclusivamente de escuridão.
- Carregar interiores somente quando necessários.
- Preservar todas as pistas e interações existentes.

## RV07 — Criaturas e efeitos sobrenaturais

- Reconstruir visualmente fantasmas, vampiros, lobisomens, demônios e Wendigos.
- Criar modelos originais com silhuetas distintas.
- Criar animações específicas por espécie.
- Melhorar efeitos de aparição e desaparecimento.
- Melhorar efeitos de combate.
- Criar partículas otimizadas.
- Melhorar áudio das criaturas.
- Criar comportamentos visuais assustadores.
- Preservar regras de investigação, combate e resolução de cada espécie.

## RV08 — Auditoria geral, otimização e integração

- Auditar todos os checkpoints existentes.
- Auditar RV01 até RV07.
- Corrigir bugs e regressões.
- Revisar carregamento por setores.
- Implementar ou aprimorar pré-carregamento direcional.
- Revisar frustum culling e distance culling.
- Implementar LOD e HLOD quando necessário.
- Utilizar instanciamento de objetos repetidos.
- Reutilizar materiais, texturas e geometrias.
- Implementar cache com limites de memória.
- Revisar descarregamento seguro de recursos.
- Corrigir vazamentos de memória.
- Avaliar Web Workers quando houver benefício demonstrado.
- Testar deslocamentos em alta velocidade.
- Testar todas as cidades e interiores.
- Testar combate, investigação, economia, contratos e progressão.
- Testar saves antigos e novos.
- Executar testes reais no navegador.
- Comparar capturas de tela antes e depois.
- Registrar benchmarks reais.
- Preparar integração segura com a main, sem realizar o merge sem autorização.

## Metas e aprovação

| Perfil | Resolução | Meta proposta |
|---|---|---|
| Baixa | 720p | 60 FPS |
| Média | 1080p | 30–60 FPS |
| Alta | 1080p | 30 FPS |

O cenário de referência usa GTX 1050, 8 GB e navegador Chrome ou Edge. Para cada checkpoint, registrar capturas reais antes e depois, regressões de jogabilidade, build, hardware e métricas de quadro e memória. Priorizar GLB originais/licenciados, atlas e materiais compartilhados, LOD/HLOD, instanciamento, streaming, compressão medida, relevância de IA e animações e descarte seguro. A integração à `main` exige autorização própria.

- [RV01 — Interface, saves e experiência do jogador](RV01.md)
