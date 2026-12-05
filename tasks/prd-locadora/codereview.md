# Relatório de revisão de código — Locadora

## Resumo
- Data: 05/12/2026
- Branch: main (base c50fcc4)
- Status: APROVADO COM RESSALVAS (atualizado após decisões do usuário)
- Escopo: implementação atual da locadora, tarefas 1 a 9 e validações locais. O projeto não possui AGENTS.md.

## Conformidade com regras
| Regra | Status | Observações |
|------|--------|-------------|
| Estrutura por recurso e NestJS | OK | Módulos, controllers, serviços, repositórios e Prisma seguem a organização prevista. |
| Cobertura e testes | OK com ressalvas | A configuração omitia arquivos não importados; corrigida nesta revisão. O teste de inicialização executa `main.ts` e valida Swagger, entrada inválida e assinatura do webhook. As jornadas E2E manuais foram informadas pelo usuário e não repetidas nesta revisão. |
| Padrões de código | OK com ressalvas | O limite de classe foi atualizado para 200 linhas a pedido do usuário; `PaymentsService` atende à regra. Decorators e funções que os compõem foram isentos do limite de 30 linhas. Há testes com funções extensas, cuja divisão é recomendada. |
| TypeScript, contratos e logging | OK com ressalvas | Build e lint passam. A suíte verifica autenticação, serialização, logs e contratos; persistem exceções de estilo identificadas acima. |
| Commits | OBSERVAÇÃO | O incremento desta revisão deve ser registrado com os arquivos explicitamente selecionados, preservando qualquer conteúdo previamente staged. |

## Aderência à TechSpec
| Decisão Técnica | Implementado | Observações |
|-----------------|--------------|-------------|
| Autenticação, JWT e controle por titular | SIM | DTOs, bcrypt, guard e consultas por titular; testes unitários e HTTP. A corrida de cadastro é limitação explicitamente registrada na TechSpec. |
| Catálogo digital e migração para Rental | SIM | Migração com preservação de histórico verificada em PostgreSQL. Tarefas 2 a 4 descrevem o modelo anterior, substituído pelas tarefas 5 a 7. |
| Pix e concorrência por titular e filme | SIM | Reserva transacional com lock, tentativa persistida antes da Stripe, reuso e estados de erro; testes de concorrência e falhas. |
| Webhook autenticado e período de 72 horas | SIM | Assinatura sobre corpo original, validação e transição transacional; testes de integridade e repetição. |
| Histórico, filtros e ordenação | SIM | Consultas por titular e filtros combináveis; testes HTTP para duas contas. |
| Logs, OpenAPI e ambiente local | SIM | Testes de logs e OpenAPI; Compose e jornada hospedada têm evidências históricas no README, não repetidas nesta revisão. |
| Implantação HTTPS Vercel/Neon | SIM | O usuário decidiu manter a implantação existente; a TechSpec foi atualizada. A implantação não foi revalidada nesta revisão. |
| Jornadas E2E completas | INFORMADO | O usuário informou que as jornadas E2E foram testadas via Swagger. A revisão não repetiu essa execução manual e não recebeu data ou evidências individuais; os testes automatizados cobrem partes das jornadas. |

## Tarefas verificadas
| Tarefa | Status | Observações |
|------|--------|-------------|
| 1.0 Cadastro e login | COMPLETA | Subtarefas e testes assinalados; código e testes de credenciais e contas presentes. CA-08. |
| 2.0 Catálogo inicial | COMPLETA | Entrega histórica substituída pelo catálogo digital; migrações e testes do modelo atual presentes. CA-01 e CA-04. |
| 3.0 Reserva e cobrança | COMPLETA | Entrega histórica substituída pelo aluguel por filme; testes atuais cobrem preço, rejeição, timeout e reuso. CA-02, CA-03, CA-05 e CA-06. |
| 4.0 Webhook | COMPLETA | Assinatura e transições persistidas, com testes atualizados para Rental. CA-02, CA-04 a CA-06. |
| 5.0 Migração digital | COMPLETA | Subtarefas e teste de migração presentes. CA-01 e CA-04. |
| 6.0 Aluguel e reuso | COMPLETA | Subtarefas e testes de concorrência, reuso e erros presentes. CA-01 a CA-06 e CA-09. |
| 7.0 Confirmação | COMPLETA | Subtarefas e testes de assinatura, transição e duração presentes. CA-02, CA-04 a CA-06. |
| 8.0 Histórico | COMPLETA | Subtarefas e testes para duas contas, filtros e isolamento presentes. CA-08 e CA-09. |
| 9.0 Entrega | COMPLETA COM RESSALVAS | O usuário informou a execução manual das jornadas via Swagger; o checklist foi atualizado. A validação funcional não foi repetida nesta revisão. A TechSpec agora admite Vercel/Neon. |

## Testes
- `npm run lint`: passou sem avisos após remover variável de captura não usada.
- `npm run build`: passou.
- `npm test`: 35 testes passando em 9 arquivos na execução anterior à inclusão dos testes de inicialização.
- `npm run test:cov`: 37 testes passando em 10 arquivos; instruções 93,40%, ramificações 82,94%, funções 90,58%, linhas 93,26%. Meta global: 80% em cada métrica. Inclui `src/**/*.ts`, exceto Prisma gerado; `main.ts` atingiu 100% de linhas e 50% de ramificações.
- `npm run test:e2e`: 22 testes passando em 5 arquivos, com seis migrações em PostgreSQL isolado.
- Total: 59 testes distintos, 59 passando, 0 falhando, considerando a última execução de cada suíte. As jornadas E2E-01 e E2E-02 foram informadas pelo usuário como testadas manualmente via Swagger; não foram repetidas nesta revisão.
- Testcontainers usou portas temporárias 32773 e 32775 para PostgreSQL; os containers foram removidos. Supertest usou portas efêmeras; os processos das suítes terminaram.

## Problemas encontrados
| Severidade | Arquivo | Linha | Descrição | Sugestão |
|------------|---------|-------|-----------|----------|
| Média, resolvido | `tasks/prd-locadora/task_9.md` | 46 | Jornadas E2E estavam abertas no checklist. | Usuário informou execução via Swagger; checklist atualizado, sem repetição pela revisão. |
| Média, resolvido | `tasks/prd-locadora/techspec.md` | 161 | A especificação anterior exigia hospedar a imagem, enquanto a entrega usa Vercel/Neon. | TechSpec atualizada conforme decisão do usuário. |
| Média, resolvido | `src/modules/payments/payments.service.ts` | 20 | A classe tem 121 linhas. | Usuário atualizou o limite da regra para 200 linhas; a classe atende ao novo limite. |
| Resolvido | `src/modules/movies/decorators/movies.decorator.ts` | 20 | Funções que compõem decorators excedem 30 linhas. | Conforme decisão do usuário, a regra foi atualizada para excluir decorators desse limite. |
| Baixa | `test/integration/payments.e2e-spec.ts` | 130 | Alguns testes têm funções extensas. | Dividir cenários e extrair preparação compartilhada quando isso melhorar a clareza. |
| Média, corrigido | `src/main.ts` | 10 | Inicialização não possuía cobertura automatizada direta. | Testes iniciam a aplicação real e verificam Swagger, validação e assinatura de webhook. A ramificação de porta padrão ainda não é exercitada. |
| Média, corrigido | `vitest.config.ts` | 11 | Arquivos não importados eram omitidos do cálculo; incluindo-os, branches caía para 79,84%. | Inclusão explícita do código de produção e testes de erros relevantes elevam branches a 81,39%. |
| Baixa, corrigido | `test/integration/support/global-setup.ts` | 20 | Falha ao iniciar o container provocava erro secundário no teardown. | Encerramento condicional do container. |

## Pontos positivos
- O fluxo de cobrança protege concorrência e mantém a referência para reconciliação após resultado incerto.
- O webhook verifica assinatura, identidade e valores antes de persistir a transição.
- As suítes de integração exercitam migração, isolamento entre contas e eventos repetidos.

## Recomendações
- Registrar data e evidências das jornadas manuais informadas pelo usuário, para permitir sua rastreabilidade.
- Melhorar a legibilidade dos testes extensos e ampliar cobertura das partes ainda não exercitadas, inclusive porta padrão e tratamento de indisponibilidade do banco.

## Conclusão
Aprovado com ressalvas: os comandos automatizados passaram e a cobertura global atende à meta. A inicialização tem cobertura automatizada direta e a regra agora exclui decorators do limite de 30 linhas. Recomenda-se melhorar testes extensos e ampliar a cobertura de ramificações ainda não exercitadas. O usuário confirmou que testou as jornadas via Swagger e escolheu manter Vercel/Neon; a execução manual informada não foi repetida nesta revisão.
