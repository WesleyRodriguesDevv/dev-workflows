# Arquitetura

## Distribuição

O catálogo em `.agents/plugins/marketplace.json` aponta para o manifesto do plugin Review. A CLI instala uma cópia do plugin no perfil do usuário. A skill encontra seu script e suas referências na própria cópia instalada e aponta as checagens para o projeto aberto na sessão.

![Catálogo, Codex CLI, projeto revisado, especialistas e histórico local.](diagrams/architecture.svg)

## Execução

A skill identifica o alvo, registra o plano com o commit e distribui o trabalho conforme as checagens escolhidas. Os especialistas retornam evidências ao coordenador. A análise do código, os testes e os benchmarks usam o ambiente e os comandos do projeto revisado. Benchmarks comparativos precisam de uma base e de condições equivalentes.

![O registro é aberto antes das checagens, recebe evidências e é arquivado com o parecer e, se aplicável, com a decisão humana.](diagrams/review-flow.svg)

O script local registra o plano e as evidências conforme a revisão avança. O encerramento congela a lista de resultados usada no parecer. O relatório Markdown é gerado a partir desses registros e pode ser reconstruído com `show`. Se uma sessão for interrompida, o relatório e os registros já gravados permitem localizar a revisão em andamento, retomá-la ou encerrá-la como cancelada.

| Situação no encerramento | Parecer |
| --- | --- |
| Uma checagem obrigatória falhou com evidência | Reprovado |
| Falta evidência para concluir uma checagem obrigatória, ou nenhuma checagem produziu um resultado conclusivo | Pendente |
| As checagens obrigatórias passaram e há resultado conclusivo | Aprovado |
| O usuário cancelou a revisão | Cancelado |

No modo manual, o parecer continua disponível enquanto a execução aguarda uma decisão. A aprovação humana exige parecer aprovado. A decisão é registrada à parte no mesmo relatório. Checagens consultivas aparecem com o resultado observado e podem ser destacadas como avisos.

## Recursos para manutenção

O [contrato de arquivamento](../plugins/review/skills/review-project/references/arquivo.md) descreve as entradas e os comandos. O [guia de checagens](../plugins/review/skills/review-project/references/checagens.md) mantém os critérios e os papéis dos especialistas perto da skill.
