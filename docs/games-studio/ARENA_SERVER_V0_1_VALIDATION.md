# Arena Server v0.1 - validacao LAB

- Data: 2026-12-26. Master WIN-UBD7JFJUIRU. Branch games-studio-research-20261226.
- Baseline confirmado: 041abec85ff923dcc530de8ed32d8e1cd8973d13; 93/93 testes.
- Novo modulo original: games/arena-server/ (match-store.cjs, server.cjs, client.js, index.html, room.css, server.test.cjs, browser-smoke.cjs, README.md). Sem dependencia NPM adicional, sem credenciais completas registradas em logs.
- Servidor HTTP Node 24, apenas 127.0.0.1; paginas e API locais com controle de Host e Origin, JSON limitado, CSP, cache no-store. 100 salas em memoria, expiracao 2h sem entrada ou jogada aceita. Convite aleatorio descartado apos entrada e identificadores de vaga aleatorios; servidor guarda hashes dos tokens. Nenhuma conta real.
- Servidor mantem tabuleiro, turno, revision e jogadas; cliente envia caminho, revision esperada e ID do comando. Habilita jogadas somente para a vaga correta, rejeita invalidas, revision obsoleta e envio de campos de resultado; repetiçao identica retorna o mesmo ack sem nova jogada. Limite de 512 jogadas LAB: se nao terminal, nao emite resultado.
- Dois clientes por sala. Polling local, restauracao da vaga por sessionStorage apos recarga, reenvio de comando pendente em caso de falha. O resultado terminal pode ser reexecutado pelo Tournament Core; nao ha vinculacao automatica a torneio online.
- UI local original em games/arena-server/index.html; acesso no Games Studio (requer servidor local iniciado).

## Testes executados
- node --check games/arena-server/match-store.cjs; node --check games/arena-server/server.cjs; node --check games/arena-server/client.js; node --check games/arena-server/browser-smoke.cjs
- node --test games/arena-server/server.test.cjs games/tournament-core/core.test.cjs games/checkers-arena/engine.test.cjs games/pool-arena/engine.test.cjs: 115/115, 22 novos + 93 existentes.
- Casos negativos: partida sem adversario, codigo de convite usado, tokens ausentes/incorretos, turno incorreto, movimento ilegal, comando stale/conflitante, resultado cliente, corpo invalido, expiracao e capacidade, concorrencia entre comandos. Duas simulacoes terminais (store e HTTP) com replay aceito pelo Tournament Core.
- Browser smoke Chromium headless-shell 157.0.8103.78: duas abas independentes por CDP local temporario, viewports reais 1000 e 390px, criacao/entrada, destinos legais, duas jogadas em turnos opostos, sincronizacao, recarga da vaga, tabuleiros iguais, ausencia de overflow e excecoes JS nao tratadas. Exit 0. Sem celular fisico ou rede externa testada.
- Operacao local: iniciado com ARENA_PORT=8787 no Master. /health retornou {"ok":true,"mode":"local-lab"}, pagina HTTP 200; listener verificado em 127.0.0.1:8787, processo Node 24764 no momento da medicao. Nao foi instalado como servico/autostart; pode parar ao reiniciar ou encerrar o processo.

## Gate e pendencias
Aprovado para demonstracao gratuita local. Sem publicacao, sem firewall/proxy, sem pagamentos, apostas ou premios. Sem garantia de identidade/autoria ou anti-cheat completo. Nao produzido para internet: faltam contas/autenticacao, HTTPS, armazenamento persistente, reconexao apos reinicio, rate limiting/auditoria de producao e testes de carga. A reserva de vaga perdida nao pode ser recuperada; convite expirado ou usado nao funciona. Teste de reenvio e concorrencia foi no servidor, sem simulacao de falha de rede real no navegador. Sem alteracao em main.
