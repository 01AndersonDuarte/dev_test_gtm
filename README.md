# Locadora de filmes

API de aluguel digital de filmes com pagamento Pix no sandbox Stripe. O cliente autenticado pode recuperar a cobrança pendente e consultar seu histórico; o webhook assinado ativa o aluguel por 72 horas. A aplicação usa NestJS, Prisma e PostgreSQL 17, com módulos de autenticação, catálogo e pagamentos. Os dados são persistidos no PostgreSQL e o preço é armazenado em centavos de real.

## API hospedada

A API de testes está em https://devtestgtmapi.vercel.app e o Swagger UI em https://devtestgtmapi.vercel.app/docs. O banco é PostgreSQL gerenciado pelo Neon, conectado à Vercel. O endpoint de eventos do sandbox Stripe é `POST /webhooks/stripe`.

## Configuração

Copie `.env.example` para `.env` e configure `DATABASE_URL`, `JWT_SECRET` (valor longo e aleatório), `STRIPE_SECRET_KEY` (chave de teste) e `STRIPE_WEBHOOK_SECRET` (segredo do endpoint de teste). `PORT` determina a porta da API. Nunca compartilhe o arquivo `.env`. O Compose sobrescreve `DATABASE_URL` para acessar seu próprio banco.

## Docker Compose

Requisitos: Docker e Docker Compose.

```bash
cp .env.example .env
docker compose up --build -d
```

A API fica disponível em `http://localhost:5000` e o PostgreSQL em `localhost:5434`. O Compose configura a conexão da API com o banco do container automaticamente.

## Execução local

Requisitos: Node.js 24.15 ou superior na série 24, npm e PostgreSQL 17 local. Crie um banco e configure `DATABASE_URL` no `.env` para apontar para ele.

```bash
cp .env.example .env
npm ci
npm run prisma:prod
npm run start:dev
```

A API fica disponível em `http://localhost:3000` por padrão. A documentação interativa fica em `http://localhost:3000/docs` e o contrato OpenAPI em `http://localhost:3000/docs-json` (no Compose use a porta `5000`). A rota `GET /health` verifica a aplicação e a conexão com o banco. Para usar o PostgreSQL do Compose com a aplicação local, execute `docker compose up -d postgres` e configure a porta `5434` no `DATABASE_URL`.

## Prisma

Defina os modelos em `prisma/schema.prisma` e crie migrações com `npm run prisma:dev`. Para gerar o cliente, use `npm run prisma:generate`; para aplicar migrações existentes, `npm run prisma:prod`; e para explorar os dados, `npm run prisma:studio`.

## Pagamentos de teste

A locadora usará Pix no sandbox da Stripe. A cobrança é criada em POST /movies/{id}/rent e o webhook POST /webhooks/stripe atualiza o estado do pagamento e o período de aluguel. Para preparar o ambiente, habilite Pix no sandbox e configure `STRIPE_SECRET_KEY` no `.env` com a chave secreta de teste (`sk_test_…`). [Guia de Pix da Stripe](https://docs.stripe.com/payments/pix/accept-a-payment?payment-ui=direct-api)

Autentique a Stripe CLI no mesmo sandbox e encaminhe os eventos para a API local com o comando abaixo. Para a API no Docker Compose, use a porta `5000`.

```bash
stripe listen --events payment_intent.succeeded,payment_intent.payment_failed,payment_intent.canceled --forward-to localhost:3000/webhooks/stripe
```

Configure `STRIPE_WEBHOOK_SECRET` com o segredo `whsec_…` exibido pela CLI e reinicie a API. Crie a cobrança autenticada pelo Swagger. A Stripe simula o pagamento com o e-mail de teste usado pelo projeto em cerca de três minutos. Consulte GET /payments/{id} para verificar PAID e as datas do aluguel. Para reprocessar um evento perdido, use a opção de reenvio no Dashboard do mesmo sandbox. Para a aplicação hospedada, use o segredo do endpoint HTTPS cadastrado no sandbox. [Webhooks da Stripe](https://docs.stripe.com/webhooks)

A integração é feita diretamente pelo SDK da Stripe. Cada tentativa usa o ID do pagamento como chave de idempotência; um resultado incerto permanece pendente e deve ser reconciliado na Stripe antes de qualquer intervenção. Reenvie o evento original assinado pelo Dashboard para atualizar o estado, verificando a referência, o valor e a moeda. O webhook não aceita eventos do ambiente de produção.

## Jornada pelo Swagger

1. Execute `POST /auth/signup` com nome, CPF de 11 dígitos, e-mail e senha forte. O retorno é 200 mesmo para conta existente.
2. Execute `POST /auth/signin` e copie `accessToken`. Clique em **Authorize** e informe o token.
3. Consulte `GET /movies` e use o ID escolhido em `POST /movies/{id}/rent`. Repita o pedido para recuperar a mesma cobrança pendente.
4. Após a confirmação assinada, consulte `GET /payments/{id}` e verifique `PAID`, `startsAt` e `endsAt`. O histórico em `GET /payments` aceita filtros combinados `status` e `movieId`.

## Testes

```bash
npm run lint
npm run build
npm test
npm run test:cov
npm run test:e2e
```

Os testes E2E usam Testcontainers e precisam de Docker acessível. Eles criam um PostgreSQL isolado e substituem a fronteira HTTP da Stripe. A cobertura mínima configurada é 80% para linhas, instruções, funções e ramificações.

## Verificação da entrega

Validado em 05/12/2026:

- Em clone limpo, `npm ci`, `npm run lint`, `npm run build`, `npm test`, `npm run test:cov` e `npm run test:e2e` passaram. O lint reportou um warning de parâmetro `error` não usado em `src/guards/auth.guard.ts`.
- As suítes passaram com 34 testes unitários e 22 E2E. A cobertura ficou em 90,39% de statements, 81,10% de branches, 88,09% de funções e 90,18% de linhas.
- Os E2E aplicaram as seis migrações em um PostgreSQL Testcontainers isolado.
- O Compose foi construído em volume vazio. As seis migrações foram aplicadas, `/health` e `/docs-json` responderam 200 e uma conta sintética permaneceu no banco após reiniciar a API.
- Na instância HTTPS, `/health`, `/docs` e `/docs-json` responderam 200. Pelo Swagger UI, cadastro, login, **Authorize**, histórico vazio e aluguel passaram. O primeiro aluguel retornou 201; a repetição retornou 200 com a mesma referência e o mesmo Pix. Uma assinatura inválida recebeu 401.
- Após o webhook simulado válido da Stripe no sandbox, a consulta retornou `PAID`, com início e fim do aluguel separados por exatamente 72 horas. O fluxo hospedado foi verificado em 05/12/2026.
- O histórico Git com 36 commits foi verificado contra formatos conhecidos de chaves e tokens; nenhuma ocorrência foi encontrada. O HEAD local correspondia ao HEAD remoto durante a verificação.

## Uso de IA e verificação

O Codex (OpenAI) auxiliou no planejamento das tarefas e na implementação dos módulos de autenticação, catálogo e pagamentos. Esses módulos permitem ao cliente entrar na API, escolher um filme e solicitar o aluguel por Pix. O fluxo de pagamento reaproveita uma cobrança pendente quando o cliente repete o pedido e ativa o aluguel por 72 horas após a confirmação da Stripe. A ferramenta também auxiliou na escrita dos testes, na documentação da jornada pelo Swagger e na implantação da API.

A revisão comparou o código com a especificação técnica e as tarefas. Um dos ajustes foi corrigir a medição de cobertura, que deixava de fora arquivos não importados pelos testes. As decisões e ressalvas estão no [relatório de revisão de código](tasks/prd-locadora/codereview.md).

A validação incluiu lint, compilação, testes unitários e testes E2E com PostgreSQL isolado. Na API hospedada, a verificação pelo Swagger confirmou que repetir um pedido devolvia a mesma cobrança e que, após a confirmação no sandbox da Stripe, o pagamento passava para `PAID` com um aluguel de 72 horas. Os comandos estão em [Testes](#testes) e os resultados em [Verificação da entrega](#verificação-da-entrega).
