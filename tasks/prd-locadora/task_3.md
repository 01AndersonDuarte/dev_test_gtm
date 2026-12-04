# Tarefa 3.0 — Reserva, cobrança Pix e consulta

## Visão geral

Depende da tarefa 2. Validar DTOs e variáveis de ambiente. Configurar a chave secreta do sandbox da Stripe, migrar o campo de código Pix e validar a criação de uma cobrança simulada no sandbox da Stripe.

### Conformidade com skills

Aplicar executar-task.

### Conformidade com o AGENTS.md e as rules

Aplicam-se as cinco regras examinadas na [TechSpec](techspec.md). AGENTS.md ausente. Manter commits pequenos com os testes do incremento.

## Requisitos

RF2, RF3

## Subtarefas

- [x] 3.1 Validar DTOs e variáveis de ambiente. Configurar a chave secreta do sandbox da Stripe, migrar o campo de código Pix e validar a criação de uma cobrança simulada no sandbox da Stripe.
- [x] 3.2 Implementar POST /payments autenticado, com reserva atômica, preço do catálogo e referência reutilizável. Tratar rejeição definitiva e resposta incerta.
- [x] 3.3 Expor GET /payments/{id} restrito ao titular autenticado, documentar os contratos e testar concorrência, repetição e falhas. Cobrir o preço em TU-01 e completar a duração na tarefa 4.

## Detalhes de implementação

Consultar “Endpoints da API e Pontos de integração” na [TechSpec](techspec.md).

## Critérios de aceitação relacionados

CA-02, CA-03, CA-05, CA-06 no [PRD](prd.md).

## Testes da tarefa

### Testes de unidade

- [x] TU-01 (preço; duração será testada na tarefa 4) — Preço e duração. Enviar o valor em centavos inteiros e somar exatamente 72 horas em UTC
- [x] TU-02 — Resposta da criação do Pix. Distinguir sucesso, rejeição e resultado incerto

### Testes de integração

- [x] TI-02 — Concorrência e reenvio. Última cópia, repetição do mesmo ID e conflito com outro corpo preservam unicidade e estoque
- [x] TI-03 — Falhas de criação do Pix. Recusa libera estoque, timeout mantém reserva consultável, repetição não dispara nova chamada

## Arquivos relevantes

src/modules/payments/, src/main.ts, .env.example, test/.
