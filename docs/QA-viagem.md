# Rodovia 17 · Modo Viagem

Abra a [página inicial](https://jogoiarexx-blip.github.io/Sobrenatural-Estrada-das-Trevas/) e escolha **Modo Viagem** no rodapé assim que a cena estiver carregada. A viagem continua no mesmo trecho. A rádio permanece disponível. O local e a distância no canto superior esquerdo pertencem à abertura.

| Comando | Função |
|---|---|
| V | Entrar na viagem ou voltar ao menu |
| ← e → | Fixar uma câmera e percorrer oito vistas |
| Auto | Retomar os 12 planos automáticos ou travar uma vista de acompanhamento |
| P | Pausar ou retomar a imagem |
| F ou Salvar foto | Baixar o quadro em PNG sem interface |
| H ou toque no cenário | Ocultar ou mostrar controles |
| Esc | Voltar ao menu |

Os oito planos manuais são faróis, traseira, cabine, lateral, roda, capô, painel e retrovisor. Os outros quatro exigem espaço acima da estrada ou um ponto fixo de passagem. Em modo manual o mesmo motorista segue na direção. Volte ao automático para acompanhar a alternância da equipe conforme os episódios desbloqueados.

O controle usa esquerda e direita para alternar câmeras, cima e baixo para mover o foco, confirmar para selecionar e voltar para sair. No celular, toque nos controles sobre a cena. Com movimento reduzido ou menu estático, a imagem já fica parada e ainda é possível mudar de ângulo.

## Fotografia

As fotos usam a resolução 3D do perfil gráfico e recebem um nome com região, distância e câmera. No retrovisor, o PNG inclui a imagem espelhada completa, sem a moldura da interface. O navegador gerencia a pasta de download. A foto não altera as pistas, o perfil ou o tempo da campanha.

## Verificação

- `npm run typecheck`, `npm run lint`, `npm test -- --maxWorkers=2`, `npm run pages:prepare`, `npm run build` e `npm run pages:check`.
- `npx playwright test road-menu.spec.ts visual-shell.spec.ts` confere a navegação, os perfis e o retorno. A captura é verificada pela assinatura, tamanho e dimensões do PNG. A simulação do controle usa os quadros reais para enviar e soltar o botão.
- A comparação é específica para a abertura. O teste de 30 minutos da versão anterior permanece disponível em `tests/performance/road.spec.ts`. Os ensaios curtos deste ciclo não medem a campanha, VRAM ou uma GTX 1050. A avaliação de toque e controle foi simulada.

### Medição local contra 8112886

Chromium 158 com SwiftShader, AMD EPYC 9V74, janela de 1280 × 720, perfil baixo, quadro de 960 × 540. Três contextos novos por versão. Após 2 s de aquecimento, foram contadas as chamadas WebGL por 11,5 s na abertura e 6,5 s no Diário depois de 450 ms de acomodação. Os tempos consideram apenas quadros com desenho. A tabela mostra a mediana das três execuções.

| Métrica | Antes | Modo Viagem instalado |
|---|---:|---:|
| Abertura animada, FPS | 20,61 | 20,61 |
| Abertura animada, p95 / p99 em ms | 99,9 / 116,6 | 99,9 / 116,6 |
| Chamadas de desenho com Diário aberto | 5.798 | 0 |
| Heap após coleta com Diário aberto em bytes | 6.818.100 | 6.717.404 |

A economia ocorre durante a leitura dos painéis. O menu em movimento manteve o desempenho mediano nesta amostra. O renderizador por software ficou abaixo do alvo de 30 FPS nas duas versões.
