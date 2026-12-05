# Relatório de revisão de código — Locadora

## Resumo
- Data: 05/12/2026
- Branch: main (base c50fcc4)
- Status: REPROVADO
- Escopo: implementação atual da locadora, tarefas 1 a 9 e validações locais. O projeto não possui AGENTS.md.

## Conformidade com regras
| Regra | Status | Observações |
|------|--------|-------------|
| Estrutura por recurso e NestJS | OK | Módulos, controllers, serviços, repositórios e Prisma seguem a organização prevista. |
| Cobertura e testes | NOK | A configuração omitia arquivos não importados; corrigida nesta revisão. As métricas globais agora passam, mas `main.ts` permanece sem cobertura unitária e as jornadas E2E-01 e E2E-02 não estão comprovadas integralmente. |
| Padrões de código | NOK | `PaymentsService` tem 121 linhas; funções de documentação em `health.controller.ts`, `movies.decorator.ts` e `payments.decorator.ts` ultrapassam 30 linhas. Há também testes com funções extensas. |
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
| Instância HTTPS implantada a partir da imagem | NÃO | A TechSpec pede uma instância da imagem; a entrega documentada usa Vercel/Neon, e `vercel.json` usa `npm run vercel-build`. Decidir se o deploy atual é aceito como alteração da arquitetura ou se será implantada a imagem prevista. |
| Jornadas E2E completas | NÃO | E2E-01 e E2E-02 seguem abertos em `task_9.md`. Há testes parciais, mas não uma jornada automatizada de pagamento seguida de reabertura da aplicação com o mesmo banco, nem evidência de conclusão da jornada local pelo Swagger. |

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
| 9.0 Entrega | INCOMPLETA | Marcada como completa no índice, mas E2E-01 e E2E-02 estão desmarcados e há divergência da arquitetura hospedada. Os critérios funcionais devem ser validados em QA. |

## Testes
- `npm run lint`: passou sem avisos após remover variável de captura não usada.
- `npm run build`: passou.
- `npm test`: 35 testes passando em 9 arquivos.
- `npm run test:cov`: 35 testes passando; instruções 89,23%, ramificações 81,39%, funções 87,05%, linhas 89,00%. Meta global: 80% em cada métrica. Inclui `src/**/*.ts`, exceto Prisma gerado.
- `npm run test:e2e`: 22 testes passando em 5 arquivos, com seis migrações em PostgreSQL isolado.
- Total: 57 testes distintos, 57 passando, 0 falhando. A passagem dessas suítes não comprova as jornadas E2E-01 e E2E-02 completas.
- Testcontainers usou portas temporárias 32773 e 32775 para PostgreSQL; os containers foram removidos. Supertest usou portas efêmeras; os processos das suítes terminaram.

## Problemas encontrados
| Severidade | Arquivo | Linha | Descrição | Sugestão |
|------------|---------|-------|-----------|----------|
| Alta | `tasks/prd-locadora/task_9.md` | 46 | Tarefa concluída com E2E-01 e E2E-02 ainda abertos; os testes existentes cobrem partes das jornadas. | Executar e registrar as jornadas completas em QA antes de concluir a tarefa. |
| Alta | `tasks/prd-locadora/techspec.md` | 192 | A especificação exige deploy da imagem e o projeto registra Vercel/Neon com build Vercel. | Decidir entre implantar a imagem ou revisar formalmente a decisão técnica. |
| Média | `src/modules/payments/payments.service.ts` | 20 | Classe excede 100 linhas, em desacordo com `code-standards.md`. | Extrair responsabilidades coesas e revalidar os testes. |
| Média | `src/modules/movies/decorators/movies.decorator.ts` | 20 | Função excede 30 linhas; o mesmo ocorre na documentação do webhook e no health. | Extrair blocos de documentação coesos. |
| Média, corrigido | `vitest.config.ts` | 11 | Arquivos não importados eram omitidos do cálculo; incluindo-os, branches caía para 79,84%. | Inclusão explícita do código de produção e testes de erros relevantes elevam branches a 81,39%. |
| Baixa, corrigido | `test/integration/support/global-setup.ts` | 20 | Falha ao iniciar o container provocava erro secundário no teardown. | Encerramento condicional do container. |

## Pontos positivos
- O fluxo de cobrança protege concorrência e mantém a referência para reconciliação após resultado incerto.
- O webhook verifica assinatura, identidade e valores antes de persistir a transição.
- As suítes de integração exercitam migração, isolamento entre contas e eventos repetidos.

## Recomendações
- Concluir as jornadas em QA, mantendo o checklist coerente com as evidências.
- Decidir o destino da divergência de implantação documentada antes de declarar aderência integral à TechSpec.
- Reduzir classes e funções acima dos limites da regra e ampliar cobertura das partes ainda não exercitadas, inclusive inicialização e tratamento de indisponibilidade do banco.

## Conclusão
Reprovado pela incompletude das verificações exigidas da tarefa 9, pela divergência da implantação frente à TechSpec e pelas violações de limites de código remanescentes. Os comandos automatizados atuais passam e a cobertura global foi corrigida; isso não substitui as verificações completas pendentes.
