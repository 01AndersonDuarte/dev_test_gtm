# Tarefa 8.0 — Histórico pessoal e filtros

## Visão geral

Depende da tarefa 7.

### Conformidade com skills

Aplicar executar-task.

### Conformidade com o AGENTS.md e as rules

Seguir as regras de módulos NestJS, DTOs e testes registradas na [TechSpec](techspec.md).

## Requisitos

RF3, RF6, RF7

## Subtarefas

- [x] 8.1 Consultar e listar pagamentos pelo titular de Rental com filtros opcionais por movieId e status e ordem estável.
- [x] 8.2 Documentar filtros, lista vazia e erros no Swagger. Verificar que o ID de outro cliente nunca revela a cobrança.
- [x] 8.3 Executar a jornada de duas contas e conferir as consultas por ID e por filtros.

## Detalhes de implementação

Consultar os modelos, contratos de acesso e casos de teste na [TechSpec](techspec.md).

## Critérios de aceitação relacionados

CA-08, CA-09 no [PRD](prd.md).

## Testes da tarefa

- [x] TI-06 — Autorização e histórico. Cruzar duas contas, filtros combinados, lista vazia e tentativas de consultar ou reutilizar ID alheio
- [x] E2E-03 — Autenticar duas contas via HTTP, alugar pelo ID do filme e verificar histórico isolado e rejeição de token inválido

## Arquivos relevantes

src/modules/payments/, test/.
