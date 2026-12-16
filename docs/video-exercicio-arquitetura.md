# Vídeo do exercício: arquitetura de tela

## O problema

A tela do exercício não rola: tem a altura do celular e o vídeo é a única peça flexível (ocupa o que sobra). Num vídeo
na vertical (Shorts, 9:16) o que sobra é mais largo que alto. O quadro encolhia para ~120 px de largura e ficava com
dois defeitos:

1. **Quadro minúsculo**, com dois terços da largura da tela vazios ao lado.
2. **Sem botões úteis**: o player do YouTube esconde os controles (e a tela cheia) quando o quadro é pequeno, então o
   aluno não conseguia ampliar nem pausar.

## A solução em três camadas

| Camada | O que é | Onde |
|---|---|---|
| **1. Palco** (na tela do treino) | Horizontal: largura toda, como sempre. Vertical: **palco dividido**, vídeo à esquerda na altura máxima e, à direita, o painel com última vez + sugestão, recado (ou "Como fazer") e o botão "Ampliar vídeo". | `EspacoVideo` e `PainelLateral` em `TelaExercicio.jsx` |
| **2. Cinema** (toque no quadro ou em "Ampliar") | Tela cheia do app: o maior quadro 9:16 (ou 16:9) que cabe, com **controles nossos** em botões grandes: reproduzir/pausar (tocar no vídeo também), reiniciar, velocidade (0,5×, 0,75×, 1×, câmera lenta para ver a técnica), som, barra de progresso tocável e "Abrir no YouTube". | `VideoCinema.jsx` |
| **3. Fallback** | Se nem o palco cabe (celular pequeno), vira o botão "Ver como se faz", que abre o cinema. Link que não é do YouTube abre em outra aba. | `EspacoVideo` |

### Decisões

- **Controles do YouTube desligados** (`controls=0`) no palco e no cinema. Comandos pelo próprio player do YouTube
  (`enablejsapi=1` + `postMessage`), **sem carregar script de fora**: nada muda na política de segurança do app
  (continua só `youtube-nocookie.com` como origem de frame). Comandos usados: `playVideo`, `pauseVideo`, `mute`,
  `unMute`, `seekTo`, `setPlaybackRate`; estado vem de volta pelo evento `infoDelivery`.
- **Por que não a tela cheia do YouTube**: no iPhone ela nem sempre abre dentro de um iframe, e some em quadros pequenos.
  O cinema é uma camada do próprio app (`fixed inset-0`), funciona igual em qualquer aparelho.
- **Sem som por padrão** (a academia tem barulho e o autoplay com som é bloqueado); o botão "Som" liga.
- **Palco vertical limitado a 55% da largura**: a conta do painel ao lado não depende da altura, então o layout não
  "pisca" ao mover informações do rodapé para o painel.
- **Celular curto** (altura até 690 px): folgas e botões encolhem alguns pixels para a tela continuar sem rolagem.
- Vídeos na horizontal não mudam (o usuário já aprovou).

### Ideias para depois (não feitas)

- Detectar vertical por proporção real (hoje é pelo link `/shorts/`); exigiria guardar a proporção na biblioteca.
- Cinema com gesto de deslizar para baixo para fechar e toque duplo para ±5 s.

## Caixas de texto: um padrão só (`CaixaInfo.jsx`)

Antes cada aviso tinha tamanho e quebra próprios (roteiro do método em 2–3 linhas, bracelete em 2 linhas, nomes de
exercício em 4 linhas nas abas do bloco, botão "Feito: …" em 2 linhas). Agora:

- **Uma linha, 34 px**: rótulo em negrito + texto cortado com "…". O conteúdo inteiro fica a um toque (explicação do
  método, painel de detalhes, painel do bracelete).
- **Tons**: neutro (recado, semana leve), método (âmbar, com ícone), tracejado (aviso opcional, bracelete).
- **Roteiro do método** (`guiaDoMetodo`): frases de até ~42 caracteres, já com os números (drop set: `Na última: 22 → 16,5 → 12,5 kg`).
  O passo a passo completo continua na explicação do método.
- **Meta**: `Meta 6–8 reps · Descanso 60 s · 3 na reserva`, sempre numa linha.
- **Bloco (bi-set, circuito)**: nomes nas abas com no máximo 2 linhas; o nome inteiro do exercício da vez aparece abaixo
  das abas; o botão fica `Feito: …` numa linha só.
- **Painel de detalhes**: recado e "Como executar" no mesmo estilo (cantos 12, texto 13 px).
