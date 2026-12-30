# CP17U — Vegetação, câmera e fachadas

Base d8b9f2c. Em Blackwood o setor inicial passa a usar a mesma troca por árvore dos demais setores. O lote detalhado e o simplificado usam os mesmos limites e uma faixa de transição de 43 a 49 m. A fila de setores, as geometrias, materiais, texturas e colisões permanecem os mesmos. O detalhe de árvores distantes no setor inicial pode mudar em relação ao agrupamento anterior.

O filtro também recebe lotes pequenos de vegetação. Uma única face de prédio opaco no próprio setor é escolhida pela área e distância. O prédio precisa estar à frente do plano próximo. As bordas são recuadas em 8 cm e o teste compara os extremos de profundidade da caixa inteira contra os quatro limites projetados. Tronco e copa são independentes. Uma copa acima do telhado permanece visível. Sem câmera ou sem fachada elegível o filtro extra fica inativo. Não cobre oclusão por terreno, outras árvores ou prédios de setores vizinhos. Não interfere em agentes, objetivos ou trânsito.

## Comparação local de geometria

Em Node 24 e Three.js do projeto, setor 0 com a distribuição regional original, câmera perspectiva de 58°, 16:9, planos 0,2 e 480 m. Posições x=0, y=2, z=8, −28 e −52 m, com 8 direções a cada 45° a partir de −Z. Após atualizar o setor e os LODs foram contados apenas lotes de copas visíveis, com instâncias e esfera no frustum. Valores somados nos 24 enquadramentos.

| Copas do setor inicial | CP17T | CP17U |
|---|---:|---:|
| Lotes elegíveis para desenho | 66 | 44 |
| Instâncias nesses lotes | 1.522 | 925 |
| Triângulos correspondentes | 34.068 | 32.624 |

A comparação mede o efeito combinado da troca de detalhe e filtragem. Não mede FPS, chamadas totais da GPU ou o ganho isolado da oclusão. A escolha da fachada e o teste de caixas têm custo de CPU. O CI roda as amostras CP14 e CP12 em software. A medição em GTX 1050 e o protocolo longo de 3 repetições seguem pendentes.

Passaram localmente a checagem de tipos, lint, 295 testes em 62 arquivos, build e conferência dos 45 arquivos do Pages. O teste de continuidade percorre a faixa de troca nos dois sentidos e verifica uma copa por árvore sem recorte de câmera. Os testes de oclusão incluem bordas, telhado, aproximação e mudança de lado.
