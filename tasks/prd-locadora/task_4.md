# Tarefa 4.0 — Webhook e período de aluguel

## Visão geral

Depende da tarefa 3. Receber o evento assinado pela Stripe com os bytes originais, verificar assinatura e validar identidade, valor e moeda.

### Conformidade com skills

Aplicar executar-task.

### Conformidade com o AGENTS.md e as rules

Aplicam-se as cinco regras examinadas na [TechSpec](techspec.md). AGENTS.md ausente. Manter commits pequenos com os testes do incremento.

## Requisitos

RF3, RF4

## Subtarefas

- [x] 4.1 Receber o evento assinado pela Stripe com os bytes originais, verificar assinatura e validar identidade, valor e moeda.
- [x] 4.2 Aplicar a transição atômica, iniciar as 72 horas ou liberar a reserva conforme o evento.
- [x] 4.3 Documentar como encaminhar eventos locais com a Stripe CLI e testar avisos antecipados, inválidos, repetidos e fora de ordem. Completar o teste de duração.

## Detalhes de implementação

Consultar “Notificação em Pontos de integração” na [TechSpec](techspec.md).

## Critérios de aceitação relacionados

CA-02, CA-04, CA-05, CA-06 no [PRD](prd.md).

## Testes da tarefa

### Testes de unidade

- [x] TU-01 — Preço e duração. Enviar o valor em centavos inteiros e somar exatamente 72 horas em UTC
- [x] TU-03 — Autenticidade e integridade. Rejeitar corpo alterado, header inválido e divergências do pagamento

### Testes de integração

- [x] TI-04 — Webhook. Sucesso antecipado, duplicado, fora de ordem, expiração, cancelamento e recusa preservam transições e disponibilidade

## Arquivos relevantes

src/main.ts, src/modules/payments/, test/.
