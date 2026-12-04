# Tarefa 7.0 — Confirmação do Pix e período de Rental

## Visão geral

Depende da tarefa 6.

### Conformidade com skills

Aplicar executar-task.

### Conformidade com as regras do projeto

Seguir as rules em .agents/rules/ descritas na [TechSpec](techspec.md).

## Requisitos

RF3, RF4

## Subtarefas

- [ ] 7.1 Conferir a assinatura do evento e a identidade, moeda e valor da cobrança vinculada ao aluguel.
- [ ] 7.2 Confirmar o pagamento e gravar em Rental as 72 horas em uma transação. Reentregas e eventos fora de ordem preservam o primeiro período.
- [ ] 7.3 Verificar que uma falha definitiva encerra a tentativa sem ativar Rental e que o mesmo titular pode voltar a alugar depois do fim do período.

## Detalhes de implementação

Consultar os modelos, contratos e testes na [TechSpec](techspec.md).

## Critérios de aceitação relacionados

CA-02, CA-04, CA-05, CA-06 no [PRD](prd.md).

## Testes da tarefa

- [ ] TU-01 — Duração de 72 horas a partir da confirmação.
- [ ] TU-03 — Assinatura e integridade.
- [ ] TI-04 — Confirmação antecipada, duplicada, cancelamento, expiração e recusa.

## Arquivos relevantes

src/modules/payments/, src/modules/payment-gateway/, prisma/, test/.
