# Especialistas da revisão

O plugin usa subagentes nativos com tarefas definidas pela skill. Para disponibilizar os perfis nomeados em todos os projetos, copie os três arquivos TOML desta pasta para `~/.codex/agents/` e abra uma nova sessão do Codex.

| Perfil | Responsabilidade |
| --- | --- |
| `review-tests` | Executar testes escolhidos e demonstrar o escopo da cobertura. |
| `review-performance` | Medir o alvo e a base em condições equivalentes. |
| `review-quality` | Analisar a mudança e demonstrar achados de qualidade e compatibilidade. |

O coordenador fornece o alvo, os critérios e o tempo. Os perfis retornam evidências para que o coordenador grave o histórico e consolide o parecer.
