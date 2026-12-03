# Tarefa 1.0 — Cadastro, login e autorização

## Visão geral

Primeira entrega.

### Conformidade com skills

Aplicar executar-task.

### Conformidade com o AGENTS.md e as rules

Seguir as regras de módulos NestJS, DTOs e testes registradas na [TechSpec](techspec.md).

## Requisitos

RF6

## Subtarefas

- [x] 1.1 Reproduzir User e Wallet do projeto de referência, com e-mail e CPF únicos e hash bcrypt.
- [x] 1.2 Implementar e documentar cadastro e login. Configurar JWT_SECRET, expiração e guard do projeto de referência para os recursos protegidos.
- [x] 1.3 Testar casos válidos, entradas inválidas, credenciais erradas, assinatura e expiração.

## Detalhes de implementação

Consultar os modelos, contratos de acesso e casos de teste na [TechSpec](techspec.md).

## Critérios de aceitação relacionados

CA-08 no [PRD](prd.md).

## Testes da tarefa

- [x] TU-04 — Credenciais. Validar senha forte, verificação de senha e token expirado
- [x] TI-05 — Contas. Cadastro cria usuário e carteira, duplicidade recebe 200, hash persistido difere da senha e login devolve JWT válido

## Arquivos relevantes

prisma/, src/modules/auth/, src/guards/, .env.example, test/.
