# Dev Workflows

Este repositório é o catálogo de plugins para o Codex. O pacote `review` organiza revisões de código em outros projetos e guarda um relatório local de cada execução.

## Onde trabalhar

- `.agents/plugins/marketplace.json` registra o catálogo e os caminhos dos plugins.
- `plugins/review/plugin.json` declara a versão e a identidade instalável.
- `plugins/review/skills/review-project/` contém o fluxo, os critérios e o script de arquivamento. Os recursos precisam funcionar a partir da cópia instalada do plugin.
- `plugins/review/agents/` contém perfis opcionais. O fluxo também usa os subagentes nativos do Codex.
- `docs/arquitetura.md` descreve o fluxo e as decisões. Atualize os diagramas quando a distribuição ou o ciclo de revisão mudar.

## Comportamento a preservar

- Prioridade ordena o trabalho. Obrigatoriedade determina quais checagens afetam o parecer.
- Vincule o parecer ao alvo, ao commit e às evidências. Cada revisão começa com um registro, inclusive quando a execução termina incompleta.
- O coordenador grava o histórico. Especialistas retornam evidências sobre o trabalho recebido.
- Encerre a revisão e arquive seu parecer. A decisão humana posterior deve aparecer no mesmo relatório.
- Use os comandos do projeto revisado e respeite o escopo do usuário.

## Validação

Execute `node --test tests/archive.test.mjs` na raiz. Quando mexer no catálogo ou no manifesto, verifique a descoberta e a instalação em um perfil isolado do Codex. Use `DEV_WORKFLOWS_ARCHIVE_DIR` com um diretório temporário ao testar o histórico.

Mantenha código, configurações, mensagens de commit, o README principal e os diagramas em inglês. Escreva a documentação complementar e os Markdown de skills e agentes em português.
