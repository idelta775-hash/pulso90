# Arena Server v0.2 (LAB)

Servidor de partidas gratuitas de damas com autoridade de regras, sem dependencias NPM externas. O modo memoria continua disponivel:

```powershell
node games/arena-server/server.cjs
```

Modo persistente no Master (diretorio de dados separado do Git, existente antes de iniciar):

```powershell
$env:ARENA_PORT='8789'
$env:ARENA_DB='C:\PULSO90_GAMES_LAB_20261226\arena-data\arena-v02.sqlite'
node games/arena-server/server.cjs
```

No modo persistente abrir http://127.0.0.1:8789/ em duas janelas/abas independentes (sem copiar uma aba ja autenticada). Criar sala em uma e usar o codigo de convite na outra. O servidor escuta somente 127.0.0.1, nao um endereco de LAN ou publico. O convite identifica uma vaga, nao uma pessoa. A vaga fica na sessionStorage da janela e expira com a sala. Nao use nomes reais no LAB.

- SQLite nativo Node 24 (experimental nesta versao), WAL, sincronizacao FULL e atualizacao atomica com geracao esperada. Cada mutacao grava checkpoint antes de responder; restauracao reexecuta o diario legal e reconstroi tabuleiro, fase, resultado e comandos idempotentes. Nao confia em vencedor/placar salvo. Segunda instancia obsoleta recusa operacoes, nao e arquitetura multiwriter.
- Capacidade 100, expiracao 2h sem jogada aceita/entrada, inclusive durante parada do servidor; limpeza em operacoes. Checkpoint JSON versionado, limite 32 MiB. Partidas antigas do modo memoria nao sao migradas; nao interromper instancia ativa para promover esta versao.
- Tokens de vaga e convites sao guardados como hashes SHA-256, nao texto original. Nomes ficticios e jogadas persistem; arquivo nao criptografado nem assinado. A perda da sessionStorage elimina acesso da janela; nao existe recuperacao de conta.
- Revision = jogadas aceitas. Comandos identicos sao idempotentes, comandos conflitantes ou fora de turno sao rejeitados. Replay terminal e compativel com Tournament Core, mas ainda nao conectado automaticamente a tabela online.
- Polling local, sem WebSocket de aplicacao. Servidor valida cada caminho pelo motor Checkers. Limite de 512 jogadas sem resultado se nao houver encerramento legal.
- /health informa modo de armazenamento e recusa geracao obsoleta; nao certifica disco gravavel, backups ou producao.
- Testes: node --test games/arena-server/persistence.test.cjs games/arena-server/server.test.cjs. Browser smoke: BROWSER_PATH para Chromium headless-shell e node games/arena-server/browser-smoke.cjs; ARENA_SMOKE_PERSIST=1 para teste de interrupcao e reconexao.
- Nao abrir firewall, fazer proxy, publicar ou usar em producao. Ainda faltam backup externo e restauracao em outro disco, autenticacao de contas, TLS, auditoria, controle de abuso, teste de carga e controles de integridade competitiva. Nao copie apenas o arquivo principal SQLite enquanto servidor ativo (WAL pode conter commits).
