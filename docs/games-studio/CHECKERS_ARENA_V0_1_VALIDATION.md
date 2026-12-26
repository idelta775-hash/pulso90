# Damas Arena v0.1 - validacao LAB

- Data: 2026-12-26; Master WIN-UBD7JFJUIRU; branch games-studio-research-20261226.
- Baseline: b8298fda2b8347de23004ff65d9bda9bcb11f746, arvore limpa; Pool Arena 44/44.
- Novo codigo original, sem dependencias adicionais: games/checkers-arena/engine.js, game.js, index.html, engine.test.cjs, browser-smoke.cjs. Lobby independente: games/studio/index.html.
- Regras experimentais: tabuleiro 8x8, movimentos de peao para frente e capturas nos dois sentidos, damas de longo alcance, maior numero de capturas, pecas capturadas bloqueiam ate o fim da sequencia, promocao apenas no fim da jogada. Empate por terceira repeticao de posicao ou 80 meios-lances de damas sem captura. Nao e certificacao oficial.
- CPU: minimax deterministico alpha-beta, profundidades 1-4, avaliacao de material, centro e progresso, orcamento de 12000 nos de busca (nao limita o custo de enumeracao das cadeias). Sem benchmark contra motores especialistas.
- Interface: CPU local ou dois jogadores, selecao guiada de caminhos completos, cancelamento de selecao e reinicio cancela CPU pendente.

## Evidencias
- node --check games/checkers-arena/game.js
- node --test games/checkers-arena/engine.test.cjs games/pool-arena/engine.test.cjs: 70/70 (26 damas, 44 sinuca). Inclui imutabilidade, movimentos ilegais, capturas multiplas e maximas, bloqueio, promocao, vitoria/empate e self-play.
- Primeiro resultado de teste teve fixture ambigua de captura maxima (duas rotas de mesmo comprimento); corrigida a posicao de teste, sem mudar o motor para forcar o resultado.
- browser-smoke.cjs: Chromium headless-shell 157.0.8103.78, BROWSER_PATH para executavel local, VIEWPORT_WIDTH=1000 e 390. 11 verificacoes em cada viewport, 22 no total, exit 0. Teste confirma a largura real, ausencia de overflow, tabuleiro, selecao, cancelamento, dois turnos locais, resposta CPU e cancelamento de CPU no reset. Edge GUI nao retornou DOM no primeiro ensaio; harness passou via headless-shell.
- Para reproduzir: configurar BROWSER_PATH, executar node games/checkers-arena/browser-smoke.cjs; para 390px configurar VIEWPORT_WIDTH=390. Servidor temporario apenas em localhost.

## Gate
Aprovado para demonstracao local gratuita; sem servidor, rede multiplayer, autenticacao, ranking, persistencia, certificados, auditoria competitiva ou premio monetario. Nenhuma alteracao em producao, carteira, pagamentos, catalogo de apostas ou outros jogos. Sem dispositivo fisico mobile testado; apenas largura emulada em navegador desktop headless. Lobby independente sem chamada externa.
