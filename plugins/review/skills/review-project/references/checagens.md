# Planejar e avaliar checagens

Para cada checagem, descreva o que comprova o resultado esperado e indique se ela é obrigatória ou consultiva. A prioridade orienta a ordem e o tempo dedicado.

| Área | Evidência útil |
| --- | --- |
| Testes funcionais | Comando executado, casos afetados e falhas. Conforme a mudança, use testes unitários, de integração, regressão ou ponta a ponta. |
| Cobertura | Linhas executáveis ou ramificações alteradas, escopo da medida e relatório associado ao commit. Uma porcentagem global serve como evidência global. |
| Desempenho | Base e alvo, carga, ambiente, quantidade de medições, unidade e métrica, como p95, vazão ou memória. Compare medições feitas nas mesmas condições. |
| Qualidade e comportamento | Tipagem, lint, build e regressões demonstráveis. Em achados qualitativos, informe arquivo, linha, cenário e consequência observável. |
| Compatibilidade e dados | Contrato de API, funcionamento do cliente anterior, migração com dados representativos e recuperação. |
| Confiabilidade | Comportamento sob timeout, retentativa, concorrência ou requisição duplicada em ambiente de teste. |
| Acessibilidade e experiência | Navegação por teclado, foco, rótulos, mensagens de erro e telas pequenas. Informe as etapas e o contexto observado. |
| Segurança defensiva | Verificações autorizadas de dependências, segredos e permissões, além dos testes de autorização do projeto. Registre o resultado com os valores sensíveis removidos. |

O especialista em **testes e cobertura** identifica os comandos do projeto e demonstra o escopo dos resultados. O de **desempenho** valida a comparação e reporta os números da base e do alvo. O de **qualidade** examina o comportamento alterado, a compatibilidade e as verificações estáticas. O coordenador centraliza as evidências e encerra a revisão.

Se faltar uma ferramenta, dependência ou base comparável, registre o motivo e o que permitiria concluir a checagem. Para falhas intermitentes, guarde a sequência de resultados e aplique a regra de repetição do projeto ou do usuário.
