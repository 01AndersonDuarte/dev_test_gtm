# Tarefa 3.0 — Reserva, cobrança Pix e consulta

## Visão geral

Depende da tarefa 2. Validar DTOs e variáveis de ambiente. Configurar o token de staging, migrar o campo de código Pix e validar a criação de uma cobrança simulada na Juntos Se Faz.

### Conformidade com skills

Aplicar executar-task.

### Conformidade com o AGENTS.md e as rules

Aplicam-se as cinco regras examinadas na [TechSpec](techspec.md). AGENTS.md ausente. Manter commits pequenos com os testes do incremento.

## Requisitos

RF2, RF3

## Subtarefas

- [ ] 3.1 Validar DTOs e variáveis de ambiente. Configurar o token de staging, migrar o campo de código Pix e validar a criação de uma cobrança simulada na Juntos Se Faz.
- [ ] 3.2 Implementar POST /payments autenticado, com reserva atômica, preço do catálogo e referência reutilizável. Tratar rejeição definitiva e resposta incerta.
- [ ] 3.3 Expor GET /payments/{id} restrito ao titular autenticado, documentar os contratos e testar concorrência, repetição e falhas. Cobrir o preço em TU-01 e completar a duração na tarefa 4.

## Detalhes de implementação

Consultar “Endpoints da API e Pontos de integração” na [TechSpec](techspec.md).

## Critérios de aceitação relacionados

CA-02, CA-03, CA-05, CA-06 no [PRD](prd.md).

## Testes da tarefa

### Testes de unidade

- [ ] TU-01 — Preço e duração. Converter centavos sem arredondamento indevido e somar exatamente 72 horas em UTC
- [ ] TU-02 — Resposta da criação do Pix. Distinguir sucesso, rejeição e resultado incerto

### Testes de integração

- [ ] TI-02 — Concorrência e reenvio. Última cópia, repetição do mesmo ID e conflito com outro corpo preservam unicidade e estoque
- [ ] TI-03 — Falhas de criação do Pix. Recusa libera estoque, timeout mantém reserva consultável, repetição não dispara nova chamada

## Arquivos relevantes

src/modules/payments/, src/main.ts, .env.example, test/.
