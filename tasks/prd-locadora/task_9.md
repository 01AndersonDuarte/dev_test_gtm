# Tarefa 9.0 — Logs, Docker, Swagger e deploy de testes

## Visão geral

Depende da tarefa 8. Publicar /docs e /docs-json com schemas, parâmetros, respostas e exemplos para todas as rotas, incluindo health e webhook.

### Conformidade com skills

Aplicar executar-task. Revisar o conjunto com executar-review e executar-qa.

### Conformidade com o AGENTS.md e as rules

Aplicam-se as cinco regras examinadas na [TechSpec](techspec.md). AGENTS.md ausente. Manter commits pequenos com os testes do incremento.

## Requisitos

RF5, RF8

## Subtarefas

- [ ] 9.1 Publicar /docs e /docs-json com schemas, parâmetros, respostas e exemplos para todas as rotas, incluindo health e webhook.
- [ ] 9.2 Configurar o limite de cobertura e executar npm run lint, npm run build, npm test, npm run test:cov e npm run test:e2e. Executar pelo Swagger o aluguel por filme no sandbox, recuperar o mesmo Pix pendente e confirmar as datas após o webhook.
- [ ] 9.3 Validar o README em clone limpo. Documentar objetivo, arquitetura, gateway, variáveis, banco, portas, execução, Swagger, testes, reconciliação e uso e revisão da IA. Registrar resultados sem dados sensíveis.
- [ ] 9.4 Conferir histórico de commits, ausência de segredos e acesso ao GitHub. Preparar para o candidato o assunto e os campos do e-mail de entrega conforme o enunciado.

- [x] 9.5 Configurar `nestjs-pino` e `pino-http` conforme a TechSpec, ligar o logger no bootstrap e verificar logs de sucesso e falha usando dados sentinela.
- [ ] 9.6 Validar Docker Compose em volume vazio e reinício persistente. Implantar a imagem em ambiente HTTPS de testes com banco persistente, chave secreta de teste e segredo do endpoint Stripe configurados. Verificar health, Swagger e confirmação simulada, registrar URLs e data no README.
- [ ] 9.7 Exercitar cadastro, login, Authorize e histórico privado via Swagger na instância hospedada.

## Detalhes de implementação

Consultar “Abordagem de testes” na [TechSpec](techspec.md).

## Critérios de aceitação relacionados

CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, CA-07, CA-10, CA-11 no [PRD](prd.md).

## Testes da tarefa

### Testes de integração

- [x] TI-07 — Logs JSON no modo de produção. Conferir correlação e ausência de valores sensíveis sentinela no sucesso e no erro

### Testes de ponta a ponta

- [ ] E2E-01 — Jornada HTTP. Listar, criar, pagar via callback assinado e consultar após reabrir a aplicação com o mesmo banco. Verificar 400, 401, 404 e 409 com entradas inválidas
- [ ] E2E-02 — Entrega. Abrir Swagger, conferir operações, schemas, exemplos e status e executar a jornada local pelas instruções do README

## Arquivos relevantes

src/main.ts, src/modules/, test/integration/, vitest.config.ts, README.md, .env.example.

## Progresso verificado

- Swagger e contrato OpenAPI servidos e verificados automaticamente; documentação do webhook e parâmetros ampliada.
- Logs HTTP em JSON com campos selecionados e dados sentinela ausentes em respostas de sucesso e falha; eventos de pagamento incluem a referência. A verificação completa de correlação permanece pendente.
- Lint e build passaram; 34 testes unitários e 22 E2E passaram; cobertura mínima de 80% atingida em todas as métricas.
- Em 05/12/2026, instalação, build e testes unitários passaram em clone limpo; Compose em volume isolado serviu health e Swagger e preservou conta após reinício.
- Leitura do repositório remoto confirmada. Fluxo Stripe via Swagger, implantação HTTPS, validação hospedada, auditoria de segredos no histórico e preenchimento do e-mail de entrega permanecem pendentes.

### Rascunho do e-mail de entrega

Responder ao e-mail recebido, após validar a integração e o acesso da equipe ao repositório. Para repositório privado, solicitar o usuário da equipe avaliadora.

Assunto: Entrega do desafio Back-end Júnior — [Nome completo]

Nome completo: Anderson Duarte de Sousa

Link do repositório GitHub: https://github.com/01AndersonDuarte/dev_test_gtm

Integração de pagamento utilizada: Stripe (sandbox Pix)

Swagger UI (URL ou rota local): https://devtestgtmapi.vercel.app/docs

URL da API hospedada (opcional): https://devtestgtmapi.vercel.app

Observações (opcional): [preencher se necessário]

- Em 05/12/2026, Vercel e Neon publicados: health, Swagger, cadastro, login, catálogo, histórico e criação e reuso de Pix no sandbox passaram. O webhook recebeu confirmação automática da Stripe e o aluguel foi validado com duração de 72 horas. O teste foi realizado por HTTP, sem execução manual no Swagger UI.
