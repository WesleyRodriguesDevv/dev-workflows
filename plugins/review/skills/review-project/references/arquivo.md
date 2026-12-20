# Arquivamento da revisão

Execute `node <pasta-da-skill>/scripts/archive.mjs <comando>` com um objeto JSON UTF-8 na entrada padrão ou acrescente `--input <arquivo.json>`. Resolva o caminho do script em relação ao `SKILL.md` carregado. Se a sessão usar PowerShell clássico, prefira um arquivo UTF-8 para preservar os acentos. A saída é JSON, com `reviewId` e o caminho `report` nas ações sobre uma revisão.

Cada comando recebe `projectRoot`, o caminho absoluto da raiz do projeto revisado. Use a mesma raiz ao consultar o histórico. Por padrão, o histórico fica em `~/.dev-workflows/reviews`. `DEV_WORKFLOWS_ARCHIVE_DIR` permite escolher outro diretório.

## Comandos

| Comando | Campos além de `projectRoot` |
| --- | --- |
| `start` | `target`, `commit`, `approval` e `checks`. Campos opcionais `base` e `localChanges`. |
| `record` | `reviewId`, `checkId`, `status`, `summary` e `evidence`. |
| `close` | `reviewId`. Use `outcome: "cancelled"` em cancelamento e `note` para registrar a causa ou outra observação. O padrão é `"completed"`. |
| `decide` | `reviewId`, `decision` com `"approved"` ou `"rejected"` e `note` opcional. |
| `show` | `reviewId`. Também reconstrói o relatório com o estado persistido. |
| `list` | Apenas `projectRoot`. Mostra as execuções mais recentes primeiro. |

No `start`, passe `approval` como `"manual"` ou `"automatic"`. Cada item de `checks` tem um `id` único composto por letras minúsculas, números e hífens, além de `name`, `criterion`, `priority` (`"high"`, `"normal"` ou `"low"`) e `required` (booleano). Preencha `commit` e `base` com os commits confirmados e `localChanges` com `true` quando houver alterações locais avaliadas.

No `record`, use `"passed"`, `"failed"` ou `"unavailable"`. Passe `evidence` como lista de strings com comandos, referências ou métricas. Resultados conclusivos precisam de pelo menos uma evidência. Use `summary` para explicar o resultado, incluindo o motivo quando a checagem estiver indisponível.

Após `close`, leia `closure.assessment` e `status` na resposta. `status` pode ficar `"awaiting-decision"` no modo manual, enquanto o parecer está em `closure.assessment`. A aprovação humana exige parecer aprovado. O usuário pode recusar o resultado ou pedir uma nova rodada para resolver checagens obrigatórias. As decisões chegam pelo `decide` e aparecem no mesmo `report.md`. Uma nova rodada de medições gera outra execução com `start`.
