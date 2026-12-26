# Pool Arena v0.1 ? validacao local

Data: 2026-12-26
Ambiente: Master WIN-UBD7JFJUIRU
Branch: games-studio-research-20261226
Diretorio: games/pool-arena/

## Implementacao original
- Novo jogo standalone do PULSO90, implementado em JavaScript proprio; nao e copia de arquivos-fonte do submodulo Billiard Clash.
- Mesa Canvas responsiva, 16 bolas, atrito, colisao bola-bola, tabelas e seis cacapas.
- Tacada por mira com mouse/toque, controle de forca, modo CPU, nova partida e placar local.
- Regras iniciais: atribuicao de lisas/listradas, troca de turno, falta por enca?apar branca, recuperacao da branca e condicao de vitoria/derrota da bola 8.
- Pontuacao apenas local. Sem carteira, saldo, aposta, taxa de entrada, deposito ou premio.

## Regras e fonte normativa
- Referencia oficial: World Pool-Billiard Association, Rules of Play, effective 2025-09-15: https://wpapool.com/wp-content/uploads/2025/09/2025.09.15-WPA-Rules.pdf
- Motor de arbitragem agora avalia abertura legal (bola enca?apada ou quatro bolas objetivas tocando tabela), mesa aberta, escolha de grupo somente por bola chamada e enca?apada, primeira bola correta, tabela ap?s contato, tacada de seguranca, falta e bola na mao, chamada de bola/ca?apa, perda por bola 8 antecipada/ca?apa errada/falta/bola 8 fora da mesa e reposicao da bola 8 na abertura.
- A UI coleta bola e ca?apa chamadas e registra primeira colisao, bolas enca?apadas e contatos com tabelas.
- A interface apresenta opcoes de reabertura/aceitacao ao jogador quando a decisao e dele; a CPU escolhe uma alternativa deterministica. Na bola 8 enca?apada na abertura, o jogador pode recolocar e continuar ou refazer a abertura.
- Nao representa certificacao WPA: regras de arbitragens fisicas, chamada visual obvia, bolas fora, toque acidental, double-hit, push shot, interferencia e situacoes de arbitro ainda nao sao simuladas.

## Evolucao de fisica, CPU e efeitos
- Controles de efeito lateral e retrocesso/avanco foram adicionados a interface; valores normalizados e limitados a [-1,1].
- Efeito lateral produz curvatura leve e altera componente tangencial no contato com a tabela. Efeito longitudinal altera a resposta da branca apos colisao com bola objetiva e decai progressivamente.
- Modelo de spin e aproximado, sem calibracao experimental de pano, taco, coeficientes de atrito ou comparacao com captura de movimento. Nao alegar realismo fisico profissional.

## Evolucao de fisica e CPU
- Integracao de movimento com subpassos de no maximo 1/120 s para reduzir tunneling e dependencia do frame rate.
- Telemetria de tabela passa a contar somente contatos posteriores ao primeiro contato entre branca e bola objetiva.
- CPU usa busca geometrica de ghost-ball: calcula ponto de contato, trajetoria ate a ca?apa, obstrucoes, angulo de corte e custo de distancia; seleciona a melhor tacada direta encontrada e usa saida de seguranca quando nao encontra linha clara.
- Referencias tecnicas consultadas: Pooltool (separacao entre evolucao e resolucao de colisoes), projeto Billiards Physics Simulator (spin/atrito/cushion) e literatura de simulacao de colisao. Nenhuma dependencia nova foi adicionada.

## Testes automatizados
Comando: node --check games/pool-arena/engine.js; node --check games/pool-arena/pool.js; node --test games/pool-arena/engine.test.cjs
Resultado: 44 testes aprovados, 0 falhas. Cobertura: rack, IDs, tacada, bolas em movimento, atrito, colisao, cacapas, tabela, troca de turno, grupos, bola 8 e recuperacao da branca, arbitragem de tacada chamada, falta, abertura, bola 8 e telemetria de primeiro contato/tabela, subpassos de fisica, busca geometrica de tacadas, filtro de grupo, efeitos laterais/longitudinais, resposta em tabela e 80 simulacoes aleatorias.

## Teste de navegador
- Servidor local Python HTTP em 127.0.0.1:8765.
- Puppeteer headless: rota Pool Arena retornou HTTP 200; Canvas carregou e desenhou; partida iniciou; mensagem da CPU foi observada; CPU concluiu sua vez e devolveu o turno ao jogador; botao Nova Partida restaurou o estado inicial.
- Teste de quebra fraca: o motor detectou abertura ilegal, mostrou opcoes, a CPU escolheu uma alternativa, executou a tacada seguinte e uma falta pos-contato devolveu a vez ao jogador com bola na mao; zero erros JavaScript.
- Requisicoes da rota Pool Arena: sem falhas; erros JavaScript: zero.
- Link de entrada no lobby /games/ e chamada na home confirmados por navegador.
- Emulacao mobile 390x844: viewport real 390px, canvas responsivo 316x158, sem erros JavaScript.

## Limitacoes conhecidas
- A abertura e o rack seguem a disposicao basica WPA, mas ainda nao ha sorteio imparcial da ordem das bolas nem simulacao fisica de bola na mao para o break.
- Ainda nao sao simulados: bolas impulsionadas para fora da mesa (a mesa atual rebate nas bordas), bola tocada acidentalmente, double-hit, push shot, interferencia, falta de pe no chao, jogada fora de turno em cliente concorrente e julgamentos do arbitro.
- A interface autoescolhe reposicao da bola 8 na abertura e nao apresenta todas as opcoes de re-rack/aceitacao da mesa para o jogador.
- CPU usa avaliacao geometrica deterministica, mas ainda nao calcula efeitos, spin, tabelas intencionais, combinacoes, safety avancada nem estrategia multi-tacada; nao e adversario competitivo certificado.
- Nao existe multiplayer, servidor autoritativo, ranking, torneio, replay assinado, anti-cheat, login ou persistencia online.
- Fisica ainda precisa de testes de estabilidade numerica, simulacao de longa duracao e validacao com jogadores.
- O lobby /games/ legado tenta consultar endpoint RGS configurado no runtime-config.json; o DNS desse endpoint falhou durante um teste de navegacao do lobby. A rota independente Pool Arena nao depende dele. Runtime config foi preservado, sem alteracao.
- O candidato upstream billiard-clash continua sem aprovacao de seguranca: 2 vulnerabilidades moderadas em dependencias de producao e 3 criticas no conjunto de desenvolvimento apos correcao compativel.

## Resultado
LAB funcional v0.1: aprovado para demonstracao local de jogabilidade basica. Nao aprovado para producao, multiplayer, competicao por dinheiro ou premiacao. Proximo gate: regras completas e testes adversariais; depois, servidor autoritativo e multiplayer.
