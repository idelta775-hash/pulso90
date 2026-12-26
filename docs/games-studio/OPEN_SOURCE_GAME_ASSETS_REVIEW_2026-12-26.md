# PULSO90 Games Studio — pesquisa de ativos e plano de integração
Data: 2026-12-26
Branch: games-studio-research-20261226
Base: main @ c32a50f7534120c0fe288efcb81acab6b93794f4
Escopo: inventário técnico e integração futura em LAB. Nenhuma ativação de dinheiro real, depósito, taxa de entrada, saque, prêmio ou publicação de produção.

## 1. Decisão de arquitetura
PULSO90 permanece como hub/publisher e Games Studio. Manter DEMO isolado de qualquer saldo ou conta financeira real; jogos próprios em módulos separados; servidor autoritativo para regras, relógio, movimentos, resultado e replay; torneios, ranking, temporadas, missões e histórico independentes do motor; ledger apenas para créditos virtuais neste estágio; prêmios patrocinados/concursos somente após parecer jurídico e autorização/registro aplicável.

## 2. Projetos públicos pesquisados
Status candidato significa README/licença inspecionados; não significa auditoria de segurança nem validação de produção.

| Projeto | Função aproveitável | Licença verificada | Decisão |
|---|---|---|---|
| https://github.com/Lujain-ALghamdi/billiard-clash | Sinuca 8-ball, física 2D, regras WPA, Canvas, servidor Socket.IO autoritativo, quatro níveis CPU | MIT | Candidato principal para estudo LAB; preservar copyright |
| https://github.com/GustavoVitorS/vigu-sinuca-arena | Sinuca Canvas sem dependências, física, CPU e responsividade | LICENSE não localizado | Só referência até esclarecer licença |
| https://github.com/tailuge/billiards | Física WebGL, 8/9-ball, snooker, carambola, lobby, replay e leaderboard | GPL-3.0 | Isolado; não incorporar ao bundle proprietário sem estratégia GPL |
| https://github.com/colyseus/colyseus | Rooms, matchmaking, sincronização autoritativa e reconexão | MIT | Candidato multiplayer |
| https://github.com/LEADR-official/leadr-oss | Leaderboards, temporadas, anti-cheat, replay e analytics | Apache-2.0 | Candidato; validar dependências/serviço |
| https://github.com/onchaindc/CHAINMATE | Xadrez online, Stockfish WASM, rating e torneios grátis; Nimiq opcional | MIT | Estudar torneios/rating; excluir pagamentos cripto |
| https://github.com/appsinacup/gamend | Backend de contas, salas, torneios, leaderboard, pagamentos e scripting | MIT | Candidato backend; não adotar pagamentos sem revisão |
| https://github.com/Quent1L/skol-arena | Ranked ladder, temporadas e brackets | AGPL-3.0 | Referência isolada; obrigações de disponibilização de fonte |
| https://github.com/BattlesnakeOfficial/arena | Arena de agentes, partidas automáticas, ranking, torneios e replay | MIT | Candidato para competição de agentes |
| https://github.com/bocaletto-luca/Games-2VS | Coleção de minijogos e torneio 2 jogadores | GPL-3.0 | Referência isolada; não copiar para distribuição fechada |

## 3. Evidência e limites
- billiard-clash README documenta scripts npm run build e npm test, arquitetura shared/server/client, Socket.IO e validação de tacadas no servidor. São declarações do autor; comandos precisam ser executados localmente.
- tailuge/billiards publica demos WebGL, modalidades, lobby, leaderboard e CI; GPL-3.0 requer análise copyleft.
- Colyseus declara MIT, rooms/matchmaking/state sync e servidor autoritativo.
- LEADR declara Apache-2.0, leaderboard anti-cheat, temporadas e replay.
- ChainMate documenta torneios Swiss/Knockout/Arena e Nimiq opcional. Não importar pagamentos.
- Battlesnake Arena documenta partidas automáticas via API de agentes, rankings, torneios e replay.
- Nenhum repositório prova rentabilidade, prêmio efetivamente pago, segurança independente ou compatibilidade legal brasileira.
- Downloads, checksums, build/test e licenças precisam ser registrados antes de qualquer cópia ao produto.

## 4. Base legal brasileira — bloqueio para prêmios em dinheiro
Fontes oficiais consultadas em 2026-12-26:
- MPV 1.394/2026: https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/mpv/mpv1394.htm
- Tramitação: https://www.congressonacional.leg.br/materias/medidas-provisorias/-/mpv/175871
- FAQ SPA sobre categorias excluídas da quota fixa: https://www.gov.br/fazenda/pt-br/composicao/orgaos/secretaria-de-premios-e-apostas/apostas-de-quota-fixa/tire-suas-duvidas/jogos-online/que-tipos-de-jogos-on-line
- Autorização de promoções: https://www.gov.br/fazenda/pt-br/composicao/orgaos/secretaria-de-premios-e-apostas/subsecretaria-de-autorizacao/subsecretaria-de-autorizacao
A MPV 1.394/2026 proíbe exploração, oferta, intermediação e publicidade de loterias de apostas de quota fixa no Brasil; o Congresso registra vigência prorrogada até 04/03/2027 e situação aguardando instalação da comissão. Jogos de habilidade/P2P não são automaticamente quota fixa, mas isso não elimina outros regimes legais. Concursos de distribuição gratuita de prêmios, promoções comerciais, sorteios e modalidades lotéricas podem exigir autorização específica. Não iniciar dinheiro real nem publicidade de prêmios sem parecer jurídico e confirmação formal do regime.

## 5. Roadmap
1. Pool 8-ball original: portar apenas conceitos de física/regras depois de auditoria do MIT candidate; criar arte, nome, UI e regras próprias.
2. Chess arena: usar chess.js/Stockfish somente com licenças verificadas; torneios gratuitos e rating server-side.
3. Domino e damas: implementar regras próprias e testes determinísticos, respeitando informação oculta.
4. Tournament Core: brackets Swiss/eliminação, matchmaking, replays assinados, score validation e anti-cheat.
5. Prize eligibility: classificar cada formato com parecer jurídico, patrocínio/financiamento, autorização e termos antes de exibir prêmio.
6. Integração: Games Lab separado do sportsbook/RGS de quota fixa; nenhum código de wallet real será chamado por jogos de habilidade sem projeto jurídico e aprovação independente.

## 6. Critérios de aceite
- Licença aprovada e avisos preservados.
- Dependências com SBOM e auditoria de vulnerabilidades.
- Build reproduzível e testes de regras/integração/segurança aprovados.
- Servidor autoritativo, prevenção de replay/dupla submissão e reconciliação.
- Demo sem valor monetário e sem ponte para saldo real.
- Prêmio em dinheiro bloqueado até aprovação jurídica documentada.
- Nenhuma publicação no branch main ou GitHub Pages nesta etapa.

Estado: pesquisa e branch de documentação. Integração de código e testes locais ainda pendentes.