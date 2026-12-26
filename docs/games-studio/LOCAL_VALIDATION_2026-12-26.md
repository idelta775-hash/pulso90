# PULSO90 Games Studio — validação local
Data: 2026-12-26
Máquina: WIN-UBD7JFJUIRU
Diretório isolado: C:\PULSO90_GAMES_LAB_20261226
Repositório PULSO90 clonado em: C:\PULSO90_GAMES_LAB_20261226\pulso90
Base do clone: main @ c32a50f7534120c0fe288efcb81acab6b93794f4

## Downloads
| Repositório | Commit fixado localmente | Situação |
|---|---|---|
| billiard-clash | 858d611d843cb56af42c8be585f402f5ce42724a | clone concluído |
| tailuge/billiards | 60783184896ccf15b97c1365258051e3822617c3 | clone concluído; GPL-3.0 isolado |
| colyseus/colyseus | f165c5ef59504f3cf2e6deed57ea61b3510d3cea | clone concluído; MIT |
| LEADR-official/leadr-oss | b7c9990e02128dd6c2d3193f131397f56cc90f50 | clone concluído; Apache-2.0 |
| onchaindc/CHAINMATE | 18b9d3881e3e89caedcfd5a6cab270b5eadfa312 | clone concluído; MIT |
| Quent1L/skol-arena | 3d619eb068968c4577ffc357ce03a3220c62513b | clone concluído; AGPL-3.0 isolado |
| GustavoVitorS/vigu-sinuca-arena | d2f50ab7e50e381a5593aba23677ba0b2270b804 | clone concluído; licença não localizada, não incorporar |
| appsinacup/gamend | — | checkout falhou por caminho inválido no Windows (ecto:/...); não validado |
| idelta775-hash/pulso90 | c32a50f7534120c0fe288efcb81acab6b93794f4 | clone concluído, sem alterações na main |

## Candidato de sinuca: billiard-clash
- Licença MIT confirmada no arquivo LICENSE; manter avisos e atribuição se redistribuir/adaptar.
- `npm ci --ignore-scripts`: concluído; 195 pacotes instalados inicialmente.
- `npm test`: 4 arquivos e 51 testes aprovados, incluindo regras de 8-ball, engine, posicionamento e tacadas.
- `npm run build`: build shared/server/client concluído; Vite gerou bundle de aproximadamente 95,6 kB JS e 11,5 kB CSS (sem gzip).
- `npm audit` inicial: 16 vulnerabilidades (4 moderadas, 8 altas, 4 críticas) em dependências totais.
- `npm audit fix` sem `--force`: atualizou dependências compatíveis, mas não resolveu tudo. Novo relatório de produção: 2 moderadas (Express/qs), zero altas/críticas; relatório completo continua com 10 vulnerabilidades, incluindo 3 críticas em dependências de desenvolvimento. Não usar em produção até atualização planejada e revalidação.
- Testes e build foram executados novamente após a correção compatível e passaram; o comando final retornou exit code 1 somente porque `npm audit --omit=dev` reportou as 2 vulnerabilidades moderadas restantes.
- A aplicação não foi executada em browser nem testada com dois usuários reais; servidor multiplayer não validado ponta a ponta.

## Conclusão
billiard-clash é o candidato mais forte para um protótipo de sinuca no PULSO90, mas NÃO está aprovado para produção devido às vulnerabilidades remanescentes e ausência de teste de sessão multiplayer. Usar apenas em ambiente local isolado enquanto se corrige Express/qs e se executam testes E2E.
Os demais repositórios foram baixados para inspeção e preservados em vendor; não declarar validados sem build/test individual.

## PULSO90
Foi criada branch documental games-studio-research-20261226 a partir da main c32a50f7534120c0fe288efcb81acab6b93794f4. Main, GitHub Pages e produção não foram alterados. Não houve deploy, publicação ou ativação de prêmio.