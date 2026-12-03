# Tarefa 2.0 — Catálogo inicial e persistência

## Visão geral

Depende da tarefa 1. Conferir credenciais de sandbox Pix e disponibilidade de URL HTTPS para o webhook.

### Conformidade com skills

Aplicar executar-task.

### Conformidade com o AGENTS.md e as rules

Aplicam-se as cinco regras examinadas na [TechSpec](techspec.md). AGENTS.md ausente. Manter commits pequenos com os testes do incremento.

## Requisitos

RF1, RF3

## Subtarefas

- [ ] 2.1 Conferir credenciais de sandbox Pix e disponibilidade de URL HTTPS para o webhook.
- [ ] 2.2 Criar migração de Movie e Payment, com FK para User,, constraints, índices de ocupação e dois filmes com IDs fixos.
- [ ] 2.3 Expor e documentar GET /movies. Testar preço, quantidade e disponibilidade no limite exato do prazo.

## Detalhes de implementação

Consultar “Modelos de dados” na [TechSpec](techspec.md).

## Critérios de aceitação relacionados

CA-01, CA-04 no [PRD](prd.md).

## Testes da tarefa

### Testes de integração

- [ ] TI-01 — Catálogo inicial. Conferir dados da migração, catálogo vazio e disponibilidade no limite exato de endsAt

## Arquivos relevantes

prisma/schema.prisma, prisma/migrations/, src/modules/movies/, src/app.module.ts, test/.
