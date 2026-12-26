# PULSO90 Games Studio (LAB)

Este diretório é a entrada documental do laboratório de jogos originais. O conteúdo nesta branch não é servido pelo site e não habilita premiações, entradas ou pagamentos.

## Módulos previstos
- Pool Arena: sinuca 8-ball original, baseada em estudo de física e regras WPA; partida DEMO contra CPU primeiro.
- Chess Arena: xadrez com partidas grátis, rating e torneios; não ativar taxas de inscrição.
- Domino Arena: motor local de regras e informação oculta; manter a implementação original do Delta Game Master como baseline.
- Tournament Core: matchmaking, temporadas, torneios Swiss/eliminação, replays, anti-cheat e classificação.

## Referências vendorizadas
- `vendor/billiard-clash`: submódulo MIT fixado no commit 858d611d843cb56af42c8be585f402f5ce42724a. 51 testes e build local aprovados; segurança ainda reprovada para produção por 2 vulnerabilidades moderadas em dependências de produção e 3 críticas em dependências de desenvolvimento.
- Outros projetos clonados e avaliados estão no laboratório isolado do Master; ver `../../docs/games-studio/OPEN_SOURCE_GAME_ASSETS_REVIEW_2026-12-26.md` e `../../docs/games-studio/LOCAL_VALIDATION_2026-12-26.md`.

## Primeiro jogo original
- `../pool-arena/`: Pool Arena v0.1, implementacao propria Canvas/JavaScript, CPU local e 44 testes automatizados aprovados. Validacao headless aprovada para o fluxo basico. Ainda nao implementa regras oficiais completas nem multiplayer; ver `../../docs/games-studio/POOL_ARENA_V0_1_VALIDATION.md`.

## Regras técnicas obrigatórias
- O servidor decide e valida todo estado competitivo; o cliente envia somente intenção de movimento/tacada.
- Replays determinísticos e assinados; idempotência de comandos; proteção contra replay e desconexão.
- Separação absoluta entre créditos DEMO e qualquer produto financeiro.
- Sem depósito, buy-in, carteira real, saque ou prêmio em dinheiro até gate jurídico documentado.
- Não reutilizar jogos com licença GPL/AGPL em produto fechado sem análise de compatibilidade.

## Damas Arena v0.1 e lobby independente
- `../checkers-arena/`: jogo original local, 26 testes proprios aprovados; 44 testes existentes da sinuca aprovados em regressao. Ver `../../docs/games-studio/CHECKERS_ARENA_V0_1_VALIDATION.md`.
- `index.html`: entrada dos dois jogos gratuitos originais, sem dependencia do catalogo legado.

## Tournament Core v0.1
- `../tournament-core/`: torneios gratuitos de damas com 2-12 participantes, classificacao e replays validados e persistidos localmente. Ver `../../docs/games-studio/TOURNAMENT_CORE_V0_1_VALIDATION.md`.
- Ainda sem multiplayer e sem integracao de outras modalidades; sem resultados monetarios.

## Arena Server v0.1
- `../arena-server/`: servidor autoritativo gratuito de damas, duas abas no Master; iniciar com `node games/arena-server/server.cjs`, acessar `http://127.0.0.1:8787/`. Ver `../arena-server/README.md` e `../../docs/games-studio/ARENA_SERVER_V0_1_VALIDATION.md`.
- Somente loopback; sem producao, autenticacao global ou persistencia de salas.

## Arena Server v0.2 persistente
- Novo modo SQLite opcional, em instância separada no Master: `http://127.0.0.1:8789/`. Registro de comandos e salas restaurado após reinício; modo memória anterior preservado em 8787. Ver `../arena-server/README.md` e `../../docs/games-studio/ARENA_SERVER_V0_2_VALIDATION.md`.
- Somente loopback; sem backup externo, autenticação global ou operação pública.

## Arena OS v0.1 / Chess Arena
- `../game-core/arena-core.mjs`: contrato versionado de jogos para chess e checkers, estados imutáveis, comandos e replays. A Chess Arena usa o contrato; os serviços de damas existentes permanecem no baseline e o adaptador foi testado.
- `../chess-arena/`: xadrez local para dois jogadores com motor chess.js 1.4.0 BSD-2-Clause vendorizado e fixado por hash; interface própria. Ver `../../docs/games-studio/ARENA_OS_V0_1_VALIDATION.md`.
- `node games/game-core/demo-server.cjs` serve apenas rotas dos jogos LAB em `http://127.0.0.1:8790/games/studio/`.

Estado: laboratorio funcional local. Nao producao.
