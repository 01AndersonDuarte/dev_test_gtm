# Tarefa 2.0 — Catálogo inicial e persistência

## Visão geral

Depende da tarefa 1. Conferir a configuração do token de staging e o destino do webhook simulado.

### Conformidade com skills

Aplicar executar-task.

### Conformidade com o AGENTS.md e as rules

Aplicam-se as cinco regras examinadas na [TechSpec](techspec.md). AGENTS.md ausente. Manter commits pequenos com os testes do incremento.

## Requisitos

RF1, RF3

## Subtarefas

- [x] 2.1 Conferir a configuração do token de staging e o destino do webhook simulado.
- [x] 2.2 Criar migração de Movie e Payment, com FK para User, constraints, índices de ocupação e dois filmes com IDs fixos.
- [x] 2.3 Expor e documentar GET /movies. Testar preço, quantidade e disponibilidade no limite exato do prazo.

## Detalhes de implementação

Conferência de 03/12/2026: JUNTOS_SE_FAZ_TOKEN ausente no ambiente e no .env. Após essa conferência, o projeto adotou o sandbox da Stripe. As tarefas 3 e 4 descrevem a configuração vigente.

Consultar “Modelos de dados” na [TechSpec](techspec.md).

## Critérios de aceitação relacionados

CA-01, CA-04 no [PRD](prd.md).

## Testes da tarefa

### Testes de integração

- [x] TI-01 — Catálogo inicial. Conferir dados da migração, catálogo vazio e disponibilidade no limite exato de endsAt

## Arquivos relevantes

prisma/schema.prisma, prisma/migrations/, src/modules/movies/, src/app.module.ts, test/.
