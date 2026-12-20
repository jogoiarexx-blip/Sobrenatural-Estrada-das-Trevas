# CP17B — Companheiros, primeira revisão visual

Esta revisão é original do projeto, sem importar modelos de personagens externos. Sam mantém sua mochila e silhueta mais alta; Bob conserva o boné, barba grisalha, bolsa lateral e proporção robusta. Foram acrescentados torso e acessórios arredondados, olhos com íris, costuras e bolsos. A malha GLB de Jim não muda; sua representação de contingência passa a compartilhar a geometria do torso arredondado.

Cada companheiro passa a ter cotovelos independentes, interpolados com base na marcha, corrida, agachamento e estado de combate. O antebraço direito leva a arma; a guarda, recarga e esquiva têm flexão própria. Sam tem amplitude extra de corrida maior que Bob. A camada de corrida é retirada antes da atualização do mixer seguinte para não acumular rotação. A pose dos passageiros permanece separada.

## Medições e validação

- Sam: 2.232 → 3.388 triângulos; Bob: 2.368 → 3.512. Contagem de todos os meshes, inclusive armas e peças ocultas. Cada um passa de 11 para 13 meshes; os componentes continuam agrupados por articulação. Nenhuma textura nova.
- Em Node 24, AMD EPYC 9V45, cinco lotes de 15.000 quadros por personagem, alternando repouso, caminhada, corrida, agachamento e marcha lenta, com atualização das matrizes: mediana de Sam 2,41 → 3,29 µs; Bob 2,40 → 2,70 µs. Medição isolada antes/depois, sem renderização, durante a implementação, sem evidência de FPS em hardware real.
- Pacote de runtime após CP17A: 29.181.980 → 29.186.364 bytes sem manifesto (+4.384 bytes).
- Typecheck, lint, 233 testes unitários e de integração (49 arquivos), build e 46 arquivos Pages conferidos. Teste específico cobre cotovelos, corrida, mira, arma, recarga, retorno ao repouso e orçamento geométrico. Capturas em Chromium de ambos jogáveis em Blackwood.
- Sem alterações no save, física, dano, velocidade ou requisitos de controle.

Ainda são modelos procedurais estilizados. A fidelidade e as animações especializadas de modelos individuais articulados equivalentes ao Jim continuam pendentes, assim como o teste em GTX 1050 e Android físico.
