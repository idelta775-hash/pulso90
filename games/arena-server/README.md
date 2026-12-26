# Arena Server v0.1 (LAB)

Servidor de partidas gratuitas de damas com autoridade de regras, sem dependencias NPM externas. Executar no Master a partir do repositorio:

```powershell
node games/arena-server/server.cjs
```

Abrir http://127.0.0.1:8787/ em duas janelas/abas independentes (sem copiar uma aba ja autenticada). Criar sala em uma e usar o codigo de convite na outra. O servidor escuta somente 127.0.0.1, nao um endereco de LAN ou publico. O convite identifica uma vaga, nao uma pessoa. A vaga fica na sessionStorage da janela e expira com a sala. Nao use nomes reais no LAB.

- Partidas em memoria; reiniciar servidor remove salas. Capacidade 100, expiracao 2h sem jogada aceita/entrada, limpeza em operacoes.
- Token aleatorio por vaga, hash no servidor, convite de uso unico. Nenhuma carteira ou sistema financeiro.
- Revision = jogadas aceitas. Comandos identicos sao idempotentes, comandos conflitantes ou fora de turno sao rejeitados. Replay terminal e compativel com Tournament Core, mas ainda nao conectado automaticamente a uma tabela online.
- Polling local, sem WebSocket de aplicacao. Servidor valida cada caminho pelo motor Checkers. Limite de 512 jogadas sem resultado se nao houver encerramento legal.
- Teste: node --test games/arena-server/server.test.cjs. Browser smoke: BROWSER_PATH para Chromium headless-shell e node games/arena-server/browser-smoke.cjs.
- Nao abrir firewall, fazer proxy, publicar ou usar em producao. Ainda faltam autenticacao de contas, TLS, armazenamento persistente, auditoria, controle de abuso, teste de carga e controles de integridade competitiva.
