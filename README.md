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

## Uso de IA e verificação

O Codex (OpenAI) auxiliou no planejamento, na implementação dos módulos, testes, documentação e implantação. As alterações foram revisadas por inspeção de código e validadas com testes automatizados e verificações da implantação. A implementação foi assistida por IA e revisada por meio de inspeção de código, lint, compilação e testes automatizados. Em 04/12/2026, passaram 34 testes unitários e 22 E2E; a cobertura foi de 90,18% de instruções, 81,10% de ramificações, 88,09% de funções e 89,96% de linhas. Em 05/12/2026, um clone limpo passou na instalação, compilação e nos 34 testes unitários; o Docker Compose foi verificado com volume vazio e preservou uma conta após reinício. Em 05/12/2026, na instância HTTPS, foram verificados cadastro, login, catálogo, criação e reuso do Pix, histórico e confirmação automática pelo webhook da Stripe; o aluguel confirmado durou 72 horas. O teste hospedado foi feito por requisições HTTP; a execução manual completa pela interface Swagger permanece pendente.
