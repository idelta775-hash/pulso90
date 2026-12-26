# PULSO90 Games Studio (LAB)

Este diretório é a entrada documental do laboratório de jogos originais. O conteúdo nesta branch não é servido pelo site e não habilita premiações, entradas ou pagamentos.

## Módulos previstos
- Pool Arena: sinuca 8-ball original, baseada em estudo de física e regras WPA; partida DEMO contra CPU primeiro.
- Chess Arena: xadrez com partidas grátis, rating e torneios; não ativar taxas de inscrição.
- Domino Arena: motor local de regras e informação oculta; manter a implementação original do Delta Game Master como baseline.
- Tournament Core: matchmaking, temporadas, torneios Swiss/eliminação, replays, anti-cheat e classificação.

## Regras técnicas obrigatórias
- O servidor decide e valida todo estado competitivo; o cliente envia somente intenção de movimento/tacada.
- Replays determinísticos e assinados; idempotência de comandos; proteção contra replay e desconexão.
- Separação absoluta entre créditos DEMO e qualquer produto financeiro.
- Sem depósito, buy-in, carteira real, saque ou prêmio em dinheiro até gate jurídico documentado.
- Não reutilizar jogos com licença GPL/AGPL em um produto fechado sem análise de compatibilidade.

## Pesquisa e validação
- Ver `../../docs/games-studio/OPEN_SOURCE_GAME_ASSETS_REVIEW_2026-12-26.md`.
- Relatório de testes locais e downloads: `../../docs/games-studio/LOCAL_VALIDATION_2026-12-26.md`.
- O primeiro candidato testado é billiard-clash (MIT); foi baixado em LAB, testado e construído, mas não está integrado nem publicado.

Estado: laboratório e documentação. Não produção.