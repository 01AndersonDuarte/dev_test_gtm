# Tarefa 6.0 — Aluguel pelo ID do filme e reuso do Pix

## Visão geral

Depende da tarefa 5.

### Conformidade com skills

Aplicar executar-task.

### Conformidade com as regras do projeto

Seguir as rules em .agents/rules/ descritas na [TechSpec](techspec.md).

## Requisitos

RF1, RF2, RF3, RF6

## Subtarefas

- [ ] 6.1 Substituir POST /payments por POST /movies/{id}/rent. Movies identifica o titular, consulta o filme e seu preço e solicita a cobrança a Payments.
- [ ] 6.2 Gerar rentalId e paymentId no backend. Coordenar o primeiro pedido e os reenvios simultâneos por titular e filme. Devolver o Pix existente enquanto pendente, inclusive depois de uma resposta perdida.
- [ ] 6.3 Impedir nova cobrança durante o período ativo. Preservar a referência após timeout e permitir aluguéis independentes por clientes distintos. Documentar no Swagger o pedido com corpo vazio.

## Detalhes de implementação

Consultar os modelos, contratos e testes na [TechSpec](techspec.md).

## Critérios de aceitação relacionados

CA-01 a CA-06, CA-09 no [PRD](prd.md).

## Testes da tarefa

- [ ] TU-01 — Preço do catálogo em centavos.
- [ ] TU-02 — Criação, recusa e resultado incerto do Pix.
- [ ] TI-02 — Reenvios e concorrência por titular e filme.
- [ ] TI-03 — Pix pendente, recusa e timeout.

## Arquivos relevantes

src/modules/movies/, src/modules/payments/, src/modules/payment-gateway/, test/.
