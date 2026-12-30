# CP17V — Cidades mais vivas

Base 54269b8. Para observar as novidades, caminhe de dia perto do mercado, da pousada ou da garagem e acompanhe a mudança de clima. As três cidades compartilham os mesmos recursos.

- Moradores comuns usam mochila, boné, cachecol ou faixa na roupa. Cabelo, paleta e tempo de pausa variam por perfil. Chuva e tempestade aceleram o passo em 16% e trocam o acessório por um guarda-chuva quando vistos de perto. Em fuga, eles o recolhem. Trabalhadores e personagens da praça mantêm seus horários, equipamentos e identificação.
- Trânsito e estacionamento alternam três perfis de cabine e teto. Mantêm dimensões da base, freios, colisões, faixa e quantidade de veículos. São variações visuais, sem novos veículos dirigíveis.
- Casas recebem variações de caixilhos, venezianas, divisão de vidros e intensidade das janelas. A seleção por coordenadas permanece estável quando o setor é reconstruído. Sem novas texturas, fontes de luz, materiais, dependências ou mudanças de save.

## Verificação

Linux e Node 24.24.0. Passaram typecheck, lint, 298 testes em 62 arquivos, build e verificação dos 45 arquivos do Pages. Os testes de regressão incluem a recuperação após fuga, ritmo na chuva, perfis de teto, capacidade do lote e detalhe distante. Uma diferença de arredondamento ao inverter o passo foi corrigida preservando a posição anterior para variações de X inferiores a 1e-10 m.

Comparação local em Node entre CP17U e CP17V, com a simulação da rua por 900 passos de 1/30 s, foco em (26, −170), período diurno, setores disponíveis, sem bloqueios ou recorte por câmera. O pico de peças ativas passou de 82 para 86 no tempo seco e de 82 para 90 na chuva. A reserva continua em 528 instâncias e o conjunto de moradores e veículos usa um único lote nos dois casos. Este ensaio mede a geometria da rua. Para tempos de quadro consultar os relatórios CP12 e CP14 do CI em software. GTX 1050 física e revisão visual manual permanecem pendentes.
