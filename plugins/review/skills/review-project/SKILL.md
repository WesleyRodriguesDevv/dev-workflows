---
name: review-project
description: Organiza e executa revisões de código, PRs ou branches com prioridades, testes, critérios de aprovação e histórico local. Use para revisar uma mudança, sugerir um plano de checagens, consultar uma revisão arquivada ou registrar sua decisão.
---

# Revisar um projeto

Quando a pessoa ativar a skill sem definir o pedido, mostre este exemplo:

> Revise este PR. Priorize desempenho e me avise se a latência p95 subir mais de 10% em relação à branch principal. Exija que os testes de integração passem e que pelo menos 85% das linhas executáveis alteradas estejam cobertas. Mostre os resultados, dê seu parecer e aguarde minha decisão.

Se a pessoa pedir ajuda para escolher, inspecione o alvo e proponha checagens proporcionais à mudança, com o [guia de checagens](references/checagens.md). Para um pedido claro, mostre o plano resumido e prossiga. Esclareça escolhas que alterem materialmente a revisão, como dois alvos plausíveis ou um limite obrigatório indefinido que o projeto não estipula.

## Executar a revisão

1. Identifique a raiz do projeto Git, o alvo, seu commit e a base quando houver comparação. Registre alterações locais quando fizerem parte do escopo. Para testar um PR, confirme que a árvore testada contém a revisão pedida. Quando ela mudar durante a execução, registre como indisponíveis as checagens afetadas.
2. Defina o critério, a prioridade e a obrigatoriedade de cada checagem. Uma checagem consultiva pode gerar aviso. Use os limites e comandos do projeto quando aplicáveis. Deixe a aprovação final com o usuário na ausência de outra preferência.
3. Antes da primeira checagem, leia o [contrato de arquivamento](references/arquivo.md) e execute `start`. Guarde o identificador. Se a gravação falhar, regularize o acesso ou obtenha um diretório gravável antes de iniciar as checagens.
4. Delegue checagens independentes a subagentes de testes e cobertura, desempenho ou qualidade quando o ambiente permitir. Use os perfis nomeados se estiverem disponíveis ou passe as mesmas funções a subagentes nativos. Com a delegação indisponível, execute as checagens diretamente. Envie o alvo, o critério e a evidência esperada. Isole benchmarks de tarefas que possam afetar a medição.
5. Use `record` à medida que as evidências chegarem. Use os comandos locais e resultados de CI ligados ao commit avaliado. Acompanhe checagens em andamento dentro do tempo acordado. Registre como indisponível uma checagem que não puder sustentar com evidência. Guarde métricas, comandos e referências úteis, com dados sensíveis removidos.
6. Use `close`, inclusive em cancelamento ou na ausência de evidência. Informe o parecer devolvido pelo script, os bloqueios, os avisos, o identificador e o caminho do relatório. No modo manual, aguarde a decisão do usuário. Use `decide` somente após a aprovação ou reprovação explícita da revisão identificada.

Preserve os arquivos do projeto e o estado do Git durante a revisão. Respeite o escopo do usuário e as permissões do ambiente ao rodar comandos ou consultar serviços.

## Consultar ou retomar

Use `list` na raiz do projeto para localizar revisões e `show` com o identificador para recuperar o plano, as evidências e o caminho do relatório. Uma execução em andamento pode receber as checagens restantes e depois ser encerrada. Uma nova rodada após o encerramento recebe outro identificador.
