# Tarefa 5.0 — Catálogo digital e migração para Rental

## Visão geral

Depende da tarefa 4.

### Conformidade com skills

Aplicar executar-task.

### Conformidade com as regras do projeto

Seguir as rules em .agents/rules/ descritas na [TechSpec](techspec.md).

## Requisitos

RF1, RF3, RF4

## Subtarefas

- [x] 5.1 Migrar os dados existentes para Rental com vínculos ao filme e ao titular. Preservar as referências externas e internas das cobranças e o início e fim de aluguéis já pagos.
- [x] 5.2 Relacionar Payment a Rental por rentalId. Ajustar consultas, fixtures e migrar dados antes de retirar campos antigos.
- [x] 5.3 Remover quantidade de cópias, contagem de ocupação e decisão por disponibilidade do catálogo. Validar a migração com registros pendentes, pagos e falhos.

## Detalhes de implementação

Consultar os modelos, contratos e testes na [TechSpec](techspec.md).

## Critérios de aceitação relacionados

CA-01, CA-04 no [PRD](prd.md).

## Testes da tarefa

- [x] TI-01 — Catálogo digital e preservação dos dados na migração.

## Arquivos relevantes

prisma/, src/modules/movies/, src/modules/payments/, test/integration/.
