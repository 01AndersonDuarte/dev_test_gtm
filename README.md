# Backend NestJS

Base modular em NestJS, Prisma e PostgreSQL.

## Docker Compose

Requisitos: Docker e Docker Compose.

```bash
cp .env.example .env
docker compose up --build -d
```

A API fica disponível em `http://localhost:5000` e o PostgreSQL em `localhost:5434`. O Compose configura a conexão da API com o banco do container automaticamente.

## Execução local

Requisitos: Node.js 24, npm e PostgreSQL 17 local. Crie um banco e configure `DATABASE_URL` no `.env` para apontar para ele.

```bash
cp .env.example .env
npm ci
npm run prisma:prod
npm run start:dev
```

A API fica disponível em `http://localhost:3000`. A rota `GET /health` verifica a aplicação e a conexão com o banco. Para usar o PostgreSQL do Compose com a aplicação local, execute `docker compose up -d postgres` e configure a porta `5434` no `DATABASE_URL`.

## Prisma

Defina os modelos em `prisma/schema.prisma` e crie migrações com `npm run prisma:dev`. Para gerar o cliente, use `npm run prisma:generate`; para aplicar migrações existentes, `npm run prisma:prod`; e para explorar os dados, `npm run prisma:studio`.

## Pagamentos de teste

A locadora usará Pix no sandbox da Stripe. A cobrança é criada em POST /movies/{id}/rent e o webhook POST /webhooks/stripe atualiza o estado do pagamento e o período de aluguel. Para preparar o ambiente, habilite Pix no sandbox e configure `STRIPE_SECRET_KEY` no `.env` com a chave secreta de teste (`sk_test_…`). [Guia de Pix da Stripe](https://docs.stripe.com/payments/pix/accept-a-payment?payment-ui=direct-api)

Autentique a Stripe CLI no mesmo sandbox e encaminhe os eventos para a API local com o comando abaixo. Para a API no Docker Compose, use a porta `5000`.

```bash
stripe listen --events payment_intent.succeeded,payment_intent.payment_failed,payment_intent.canceled --forward-to localhost:3000/webhooks/stripe
```

Configure `STRIPE_WEBHOOK_SECRET` com o segredo `whsec_…` exibido pela CLI e reinicie a API. Crie a cobrança autenticada pelo Swagger. A Stripe simula o pagamento com o e-mail de teste usado pelo projeto em cerca de três minutos. Consulte GET /payments/{id} para verificar PAID e as datas do aluguel. Para reprocessar um evento perdido, use a opção de reenvio no Dashboard do mesmo sandbox. Para a aplicação hospedada, use o segredo do endpoint HTTPS cadastrado no sandbox. [Webhooks da Stripe](https://docs.stripe.com/webhooks)

O módulo de pagamentos consome o contrato `PaymentGateway`, registrado pelo token `PAYMENT_GATEWAY`. Para trocar de provedor, implemente o contrato com criação de Pix, verificação de assinatura, tradução dos eventos e classificação de recusas, registre o novo adaptador no módulo de gateway e configure o módulo, a rota e as credenciais de webhook do provedor. A implementação deve preservar o significado de sucesso, falha definitiva e resultado incerto para manter o comportamento das reservas.

Cobranças pendentes permanecem vinculadas ao provedor que as criou. Antes de trocar o adaptador ativo, conclua ou reconcilie essas cobranças. O modelo atual mantém um único provedor ativo e não identifica o provedor em cada pagamento.
