# Tournament Core v0.1 - validacao LAB

- Data: 2026-12-26; ambiente Master WIN-UBD7JFJUIRU; branch games-studio-research-20261226.
- Baseline confirmado: 63c379b1dbd23e0203648e2cc3abb45234207cf3; 70/70 testes existentes.
- Codigo original sem novas dependencias: games/tournament-core/core.js, app.js, index.html, core.test.cjs, browser-smoke.cjs.
- Escopo: torneio gratuito round-robin, 2-12 participantes, 1 jogo por par, folga quando impar, equilibrio de cores (diferenca ate 1), 3/1/0 pontos por vitoria/empate/derrota, desempate por vitorias e posicoes compartilhadas em caso de igualdade.
- Primeiro adaptador: Damas Arena (ruleset checkers-lab-v1). Reutiliza o motor real e reexecuta cada caminho a partir da abertura, rejeitando movimentos ilegais, resultados incompletos, jogadas apos encerramento e duplicatas conflitantes. Nao aceita vencedor informado pelo cliente como fonte da pontuacao. Registro idempotente de replay identico. Limite LAB: 512 jogadas por replay.
- UI: cadastro de nomes ficticios, confrontos, tabela, dois humanos no mesmo dispositivo ou torneio explicitamente simulado CPU x CPU, visualizacao dos replays por lance, persistencia local de torneio concluido/parcial (somente partidas finalizadas). Modos nao se misturam dentro do torneio.
- Na simulacao a profundidade da CPU alterna 1-3 pelo ID do participante. Nao e benchmark, resultado humano ou prova de habilidade competitiva.
- Snapshot versionado: nomes, modalidade, ruleset e replays; resultados e pontuacao recalculados na restauracao. In-memory states imutaveis. O armazenamento e local e editavel pelo proprio usuario: replay valido comprova apenas consistencia de regras, nao identidade, autoria, data, imparcialidade ou ausencia de fraude. Sem servidor autoritativo nem assinatura.
- Futuro: adapters para sinuca/outros jogos apos especificacao de replay e testes; formato de eliminacao e Swiss, autenticacao, persistencia no servidor e controles de integridade. Sem dinheiro real.

## Comandos
- node --check games/tournament-core/core.js
- node --check games/tournament-core/app.js
- node --test games/tournament-core/core.test.cjs games/checkers-arena/engine.test.cjs games/pool-arena/engine.test.cjs
- BROWSER_PATH: Chromium headless-shell 157.0.8103.78, VIEWPORT_WIDTH=1000 e 390; node games/tournament-core/browser-smoke.cjs . Servidor temporario localhost. Browser smoke: criacao, jogada local, nenhuma pontuacao prematura, cancelamento, reset explicito, simulacao completa, pontuacao, replay para frente/tras, persistencia e recarga. Largura real conferida; nao houve teste em celular fisico.

## Resultado final
- 93/93 testes aprovados: 23 do Tournament Core, 26 de damas e 44 de sinuca. O caso de capacidade restaurou todos os 66 replays legais de um torneio de 12 jogadores e manteve a classificacao. Casos negativos incluem replay ilegal/incompleto, tentativa de inserir vencedor, repeticao conflitante, snapshot invalido e ruleset desconhecido.
- Browser smoke aprovado em 1000px e 390px; exit 0 em ambos apos os ajustes finais. Tres links do lobby verificados no sistema de arquivos.
- Gate: aprovado para uso demonstrativo no LAB, nao para producao ou competicao online. Sem alteracao em main, pagamentos ou catalogo de apostas.
