# Arena OS v0.1 / Chess Arena - validacao LAB
Data: 2026-12-26. Master WIN-UBD7JFJUIRU. Branch games-studio-research-20261226.
Baseline: 4cbf43089d90b543c043bb092748bb70ded0cf4d; arvore limpa, 127/127 testes.

## Pesquisa e decisao de reaproveitamento
- chess.js: https://www.npmjs.com/package/chess.js e https://github.com/jhlywa/chess.js/ . Versao 1.4.0, BSD-2-Clause, motor de regras, nao IA de xadrez. Escolhido por runtime sem dependencias declaradas, ESM pronto, regras e licenca permissiva. Nao recriar o motor.
- chessops: https://github.com/niklasf/chessops/blob/main/README.md . GPL-3.0-ou-posterior, muitas variantes, nao escolhido nesta rodada.
- Stockfish: https://github.com/official-stockfish/Stockfish . GPLv3, candidato futuro para CPU especializada via UCI em processo separado, sujeito a analise de licenca/redistribuicao; nao baixado nem executado nesta rodada.
- Colyseus: https://docs.colyseus.io/ e https://colyseus.io/colyseus-hx/ . Framework autoritativo MIT, ja clonado no LAB vendor/colyseus (commit local f165c5e, LICENSE MIT conferida); nao substituir servidor existente sem benchmark e regressao. Nenhuma nova integracao dele nesta rodada.
- Politica continua: pesquisar referencias e reutilizar quando licenca/escopo/seguranca permitirem; fixar versao, verificar integridade, manter licenca/atribuicao, baixar em LAB separado, evitar scripts de instalacao de terceiros, testar ganho real e preservar baseline. Fonte aberta nao significa automaticamente apta a producao.

## Artefato baixado e auditado
- npm view chess.js@1.4.0; npm pack chess.js@1.4.0 --ignore-scripts; SHA-512 do tarball igual ao registro; pasta C:\PULSO90_GAMES_LAB_20261226\vendor\chess-js-1.4.0.
- Pacote 150018 bytes comprimido. ESM 107052 bytes, SHA256 76C7C34F0E2E9AB076521A5D6FE786A9CCE537BB1B6F29D32A9C9970B5B232D2; copia chess.mjs com bytes identicos. Source map e LICENSE originais preservados. .gitattributes fixa bytes sem conversao de finais de linha. Sem scripts upstream executados, sem dependencia de runtime nova alem do chess.js, sem arte/UI de jogo copiada.
- npm install --package-lock-only --ignore-scripts e npm audit --omit=dev --json em manifest isolado de chess.js@1.4.0: exit 0, 0 vulnerabilidades conhecidas pelo registro na consulta. Nao certifica seguranca e nao foi rerun da suite completa upstream.

## Implementacao original
- games/game-core/arena-core.mjs: contrato ESM para chess/checkers, regras versionadas, estado imutavel, caminho+promocao, validacao de movimentos, replay terminal e notacao. Para xadrez, reconstrucao do historico preserva repeticao; 512 plies limite LAB. Checkers reutiliza engine existente. Chess Arena usa o contrato; match-store e Tournament Core existentes ainda nao foram migrados.
- games/chess-arena: interface propria de dois jogadores locais, selecao/destinos legais, quatro promocoes, status de xeque/mate, historico SAN, persistencia local pelo replay e revalidacao. Nao possui CPU especializada, matchmaking, relogio ou torneio de xadrez. Terceira repeticao e regra de 50 lances sao empate automatico no LAB, nao certificacao FIDE. Uma partida salva por origem do navegador; abas que jogam ao mesmo tempo podem sobrescrever o save.
- games/game-core/demo-server.cjs: HTTP loopback com allowlist das rotas dos jogos gratuitos e MIME ESM, CSP, sem rotas financeiras ou acesso generico ao filesystem.

## Evidencias
- 145/145 testes: 18 do contrato/artefato/servidor de demo e 127 baseline. Perft chess.js profundidade 2 = 400, roque, en passant, 4 promocoes, xeque-mate, repeticao, ilegalidade, imutabilidade, replay terminal, hash fixado e rotas locais.
- Browser smoke Chromium headless-shell 157.0.8103.78: largura real 1000 e 390px, selecao, cancelamento, dois lances, restauracao, xeque-mate, promocoes, sem overflow ou excecoes JS. Dispositivo fisico nao testado.
- Studio iniciado em 127.0.0.1:8790, PID Node 16440 no momento da verificacao. Studio HTTP 200, link xadrez presente; Chess HTTP 200, ESM HTTP 200 MIME text/javascript. Arena Server 8789 SQLite OK e listener anterior 8787 preservado. Sem autostart.
- Nenhum tempo/custo ou economia de tokens estimados como medidos; beneficio tecnico verificavel e reutilizar motor de 107052 bytes pronto em vez de reimplementar regras.

## Gate
Aprovado demonstracao local gratuita. Sem publicacao, sem integracao monetaria ou operacao competitiva publica. Proximo: avaliar CPU especialista sob licenca, integrar contrato aos torneios e servidor, migrar outros jogos somente apos testes. Nao houve alteracao em main, pagamentos, runtime de apostas, ou bancos existentes.
