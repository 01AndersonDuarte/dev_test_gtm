# Especificação técnica da locadora

## Resumo

Implementar o [PRD](prd.md) na API NestJS existente. Usar User e Wallet conforme `dev_test_cobuccio`, além de Movie e Payment para a locadora. Cada linha de pagamento representa também a reserva e, após confirmação, o aluguel. O catálogo calcula a disponibilidade a partir dessas linhas.

## Arquitetura do sistema

### Visão dos componentes

- AuthModule e UsersModule reproduzem os módulos de `dev_test_cobuccio`, incluindo serviços, repositório, DTOs e tipos. O guard usa AuthService e UsersService; o módulo protegido deve importar ambos. O webhook tem autenticação própria.
- MoviesModule lista os filmes por meio de MoviesController e MoviesRepository. Compartilhar a consulta de ocupação com o fluxo de reserva, passando o cliente Prisma da transação.
- PaymentsModule reúne PaymentsController, PaymentsService e PaymentsRepository. PagsmileClient chama o checkout. O controller de webhook recebe o corpo original e encaminha a confirmação ao mesmo módulo.
- AppModule compõe os módulos. No bootstrap, habilitar rawBody, ValidationPipe global com whitelist, transform e rejeição de campos extras para entradas do cliente. O webhook aceita campos adicionais do provedor após verificar a assinatura. Swagger UI em /docs e contrato em /docs-json. [OpenAPI do NestJS](https://docs.nestjs.com/openapi/introduction)

## Design de implementação

### Principais interfaces

| Operação | Entrada | Saída |
|---|---|---|
| listMovies | instante UTC | filmes com disponibilidade |
| createPayment | paymentId, movieId, userId autenticado | pagamento público |
| getPayment | paymentId, userId autenticado | pagamento público |
| listPayments | userId autenticado, filtros opcionais | Payment[] |
| applyNotification | corpo original, assinatura | confirmação de recebimento |

### Modelos de dados

#### User e Wallet

Reproduzir `User` e `Wallet` de `dev_test_cobuccio`: `users` tem UUID, `createdAt`, `updatedAt`, `name`, `email` único, `cpf` único e `password` com hash bcrypt; `wallets` tem UUID, timestamps, saldo e `userId` único. O cadastro cria a carteira com saldo zero junto com o usuário. A carteira existe para preservar o fluxo de referência e não participa dos pagamentos da locadora.

Esta alteração substitui o comportamento de duplicidade descrito em CA-08 do PRD: a resposta pública é 200 tanto para conta nova quanto para e-mail ou CPF já cadastrado.

O cadastro recebe `name`, `cpf`, `email` e `password`; CPF deve conter 11 dígitos e senha deve satisfazer `IsStrongPassword` e mínimo de oito caracteres. Não há normalização de e-mail ou limite explícito em bytes. Senhas usam bcrypt custo 10. O serviço consulta e-mail e CPF antes de criar e retorna resposta vazia tanto em caso de duplicidade quanto em sucesso. A restrição única protege o banco em caso de corrida, mas o fluxo de referência não traduz a exceção de concorrência. Contas existentes no schema anterior exigem migração explícita de nome e CPF antes da migração de banco.

O login usa e-mail e senha, responde erro 401 genérico para credenciais inválidas e retorna apenas `accessToken`. O JWT contém e-mail e `sub`, expira em três dias e usa issuer `dev_test_cobuccio` e audience `users`. `JWT_SECRET` é carregado do ambiente. O guard verifica o token, procura o usuário por e-mail e coloca `{ id, email }` em `response.locals.user`; o decorator `User` recupera esse valor. O guard reproduz a extração do segundo campo do cabeçalho de autorização do projeto de referência.

#### Movie

| Campo | Tipo | Regra |
|---|---|---|
| id, title | UUID, texto | chave primária e título |
| priceCents, totalCopies | inteiros | preço positivo em centavos de BRL e quantidade positiva |
| availableCopies | inteiro calculado | total menos pagamentos pendentes e aluguéis pagos com endsAt maior que o instante da consulta |

Exemplo público: `{"id":"00000000-0000-4000-8000-000000000001","title":"Maré Alta","priceCents":1200,"totalCopies":2,"availableCopies":2}`. Inserir dois filmes com IDs fixos pela migração inicial. Um deles terá uma única cópia para demonstrar concorrência.

#### Payment

| Campo | Tipo | Regra |
|---|---|---|
| id | UUID v4 | referência criada pelo consumidor e chave primária |
| movieId, userId | UUID FKs | filme e titular obtido exclusivamente do token |
| amountCents | inteiro | cópia do preço no momento da reserva |
| status | enum | PENDING, PAID ou FAILED |
| gatewayTradeNo, checkoutUrl | texto opcional | identificador único do provedor e URL do checkout |
| createdAt, startsAt, endsAt | instantes UTC | criação obrigatória, datas do aluguel preenchidas juntas somente em PAID |

Exemplo de consulta: `{"id":"10000000-0000-4000-8000-000000000001","movieId":"00000000-0000-4000-8000-000000000001","amountCents":1200,"status":"PAID","checkoutUrl":null,"startsAt":"2026-12-04T12:00:00Z","endsAt":"2026-12-07T12:00:00Z"}`. Expor somente esses campos. Em PENDING as datas são nulas. Em FAILED as datas e o link são nulos. Pagamento pago conserva suas datas após o prazo.

#### Erro HTTP

Usar o envelope de exceções Nest com statusCode, message (texto ou lista de validações) e error quando fornecido. Exemplo: `{"statusCode":409,"message":"Filme indisponível","error":"Conflict"}`. Falha do gateway após registrar a operação também informa paymentId para consulta. Nunca repassar payload bruto.

### Endpoints da API

| Rota | Entrada e exemplo | Respostas |
|---|---|---|
| POST /auth/signup | name, cpf, email e password | 200 resposta vazia para cadastro ou duplicidade, 400 dados inválidos |
| POST /auth/signin | email e password | 200 {accessToken}, 400 entrada inválida, 401 credenciais inválidas |
| GET /payments | Bearer e filtros opcionais status (PENDING, PAID, FAILED) e movieId (UUID v4) | 200 Payment[] ordenado por createdAt desc, id desc, inclusive [], 400 filtro inválido, 401 token ausente ou inválido |
| GET /movies | Sem parâmetros | 200 lista de Movie, inclusive [] em base vazia |
| POST /payments | Bearer e JSON com paymentId e movieId UUID v4, por exemplo `{"paymentId":"10000000-0000-4000-8000-000000000001","movieId":"00000000-0000-4000-8000-000000000001"}` | 201 pagamento criado com checkout, 200 repetição idêntica, 400 corpo inválido, 401 token ausente ou inválido, 404 filme ausente, 409 indisponibilidade ou ID reutilizado com outros dados, 502 recusa técnica definitiva, 503 resultado incerto |
| GET /payments/{id} | Bearer e UUID v4 da operação | 200 Payment, 400 UUID inválido, 401 token ausente ou inválido, 404 inexistente ou de outro titular |
| POST /webhooks/pagsmile | JSON e header Pagsmile-Signature segundo o contrato abaixo | 200 texto success após persistir ou reconhecer repetição, 400 payload inválido, 401 assinatura inválida, 404 referência ausente, 409 divergência de identidade, valor ou moeda, 503 falha temporária de persistência |
| GET /health | Sem parâmetros | 200 banco conectado, 503 banco indisponível, conforme controller existente |

Consultar e listar sempre com userId no predicado do banco. Aplicar os filtros cumulativamente. Reuso de paymentId por outro titular em POST recebe 409 genérico, sem expor a operação. O webhook continua exigindo somente a assinatura do gateway. Configurar Bearer no Swagger UI apenas nas operações protegidas. Documentar no OpenAPI parâmetros, header, corpos, campos opcionais, exemplos concretos de sucesso e de cada erro. No exemplo de webhook indicar como produzir uma notificação de sandbox válida para a demonstração.

## Pontos de integração

**Criação.** Enviar POST JSON a https://gateway-test.pagsmile.com/trade/create com autenticação Basic da aplicação, out_trade_no igual ao paymentId, buyer_id igual ao UUID interno do titular e order_amount decimal exato (1200 vira "12.00"). Preencher app_id, timestamp, subject, content e notify_url. Fixar WEB, BRL e PIX e informar BRA em regions quando a aplicação for global. Configurar timeout_express e cancellation_express de acordo com a janela aceita no sandbox. Validar código de negócio, referência, trade_no e web_url antes de armazenar o checkout. Configurar PAGSMILE_APP_ID, PAGSMILE_SECURITY_KEY, PAGSMILE_WEBHOOK_SECRET e PAGSMILE_NOTIFY_URL em .env.example com valores fictícios. [Checkout Pagsmile](https://docs.pagsmile.com/reference/payin/checkout-page)

**Reserva.** Em transação curta, bloquear a linha do filme para atualização, verificar se a operação já existe, contar ocupações e inserir PENDING. A unicidade de paymentId também protege pedidos simultâneos com filmes diferentes. Em conflito de unicidade, reler e comparar filme e cliente. Só a requisição que inseriu a linha chama o gateway, após o commit. Uma repetição idêntica devolve o estado atual, inclusive enquanto o link ainda é nulo. Gravar a resposta sem sobrescrever um estado terminal que o webhook já tenha aplicado.

**Falhas.** Uma rejeição comprovadamente anterior à criação encerra PENDING como FAILED. Timeout, 5xx, resposta ilegível ou indicação de referência duplicada mantêm PENDING. GET continua disponível. Nunca liberar a cópia apenas pelo relógio local enquanto o gateway puder confirmar o pagamento. Usar notificação terminal para resolver a pendência. Se a chamada nunca chegou ao provedor ou o callback se perdeu, conferir a referência no sandbox e reconciliar manualmente mediante resultado definitivo. Documentar esse limite do MVP e o procedimento no README. Não repetir automaticamente a criação.

**Notificação.** Verificar HMAC-SHA256 dos bytes originais com o segredo de notificações e comparar v2 em tempo constante antes de usar o JSON. Validar formato do header t e v2. Conferir app_id, out_trade_no, trade_no, method PIX, currency BRL e amount em centavos. Se a notificação chegar antes da resposta de criação, associar trade_no sob condição de estar vazio ou coincidir. Usar atualização atômica condicionada a PENDING. SUCCESS define PAID e as duas datas no mesmo comando. CANCEL, EXPIRED e REFUSED definem FAILED. Eventos intermediários preservam PENDING. Repetições e eventos atrasados preservam estados terminais e datas. Registrar divergências de estados terminais para conferência. O callback responde texto success após concluir a transação. [Notificações e assinatura](https://docs.pagsmile.com/reference/payin/notification)

## Abordagem de testes

| ID | Caso e resultado esperado | Critérios |
|---|---|---|
| TU-01 | Preço e duração. Converter centavos sem arredondamento indevido e somar exatamente 72 horas em UTC | CA-02, CA-04 |
| TU-02 | Resposta do checkout. Distinguir sucesso, rejeição e resultado incerto | CA-02, CA-05 |
| TU-03 | Autenticidade e integridade. Rejeitar corpo alterado, header inválido e divergências do pagamento | CA-06 |
| TI-01 | Catálogo inicial. Conferir dados da migração, catálogo vazio e disponibilidade no limite exato de endsAt | CA-01, CA-04 |
| TI-02 | Concorrência e reenvio. Última cópia, repetição do mesmo ID e conflito com outro corpo preservam unicidade e estoque | CA-02, CA-03 |
| TI-03 | Falhas de checkout. Recusa libera estoque, timeout mantém reserva consultável, repetição não dispara nova chamada | CA-05 |
| TI-04 | Webhook. Sucesso antecipado, duplicado, fora de ordem, expiração, cancelamento e recusa preservam transições e disponibilidade | CA-04, CA-05, CA-06 |
| E2E-01 | Jornada HTTP. Listar, criar, pagar via callback assinado e consultar após reabrir a aplicação com o mesmo banco. Verificar 400, 401, 404 e 409 com entradas inválidas | CA-01 a CA-06 |
| E2E-02 | Entrega. Abrir Swagger, conferir operações, schemas, exemplos e status e executar a jornada local pelas instruções do README | CA-07 |
| TU-04 | Credenciais. Validar senha forte, verificação de senha, assinatura e expiração do token | CA-08 |
| TI-05 | Contas. Cadastro cria usuário e carteira, duplicidade retorna 200, hash persistido difere da senha e login devolve JWT válido | CA-08 |
| TI-06 | Autorização e histórico. Cruzar duas contas, filtros combinados, lista vazia e tentativas de consultar ou reutilizar ID alheio | CA-09 |
| TI-07 | Logs JSON no modo de produção. Conferir correlação e ausência de valores sensíveis sentinela no sucesso e no erro | CA-11 |
| E2E-03 | Autenticar duas contas via HTTP, criar cobrança e verificar histórico isolado e rejeição de token inválido | CA-08, CA-09 |

### Testes de unidade

Vitest com relógio fixo e exemplos determinísticos. Priorizar preço, status e assinatura.

### Testes de integração

Usar PostgreSQL isolado para transações e concorrência. Substituir somente a fronteira HTTP externa nos testes automatizados. Instrumentar o stub para contar cobranças.

### Testes E2E

Reutilizar Supertest e o setup de PostgreSQL existente em test/integration. Verificar o documento OpenAPI automaticamente e executar a jornada do Swagger UI também no sandbox, com credenciais de teste e callback HTTPS acessível. Registrar a data e o resultado real no README, sem dados sensíveis.

Em aceite operacional (CA-10), subir o Compose em volume vazio, reiniciar preservando dados e repetir o fluxo de sandbox na URL HTTPS implantada. Verificar /health, /docs e callback real antes de registrar as URLs.

## Sequenciamento do desenvolvimento

### Ordem de construção

1. Cadastro, login e autorização por titular.
2. Catálogo e migração de filmes e pagamentos.
3. Reserva, checkout e consulta de pagamento.
4. Notificação assinada, confirmação e liberação.
5. Histórico pessoal e filtros.
6. Logs, Docker Compose, Swagger, deploy de testes e verificação da entrega.

### Dependências técnicas

Node 24, PostgreSQL 17 e Docker Compose já previstos no projeto. Para comprovação real, obter conta de testes Pagsmile habilitada para Pix e URL HTTPS que encaminhe ao callback local. Validar esses pré-requisitos no início da implementação.

## Monitoramento e observabilidade

Seguir a configuração de `dev_test_cobuccio/src/app.module.ts`: registrar `LoggerModule.forRoot` de `nestjs-pino` com `pinoHttp.level` em `info`. Em `NODE_ENV=production`, emitir JSON em stdout. Nos demais ambientes, usar `pino-pretty` com `colorize: true`, `translateTime: 'SYS:standard'` e `singleLine: true`. Remover `req.headers.authorization` com `redact.remove: true`. No bootstrap, usar `bufferLogs: true` e `app.useLogger(app.get(Logger))` com o Logger de `nestjs-pino`. Nos serviços, usar o Logger do Nest com o nome da classe.

Para validar JSON no deploy de testes, executar a imagem com `NODE_ENV=production` e credenciais de sandbox. No checkout e no webhook, registrar a referência do pagamento e a transição de estado para correlacionar os eventos. Selecionar campos públicos e omitir corpos, query strings, cookies, cabeçalhos de autenticação e assinatura, links de checkout e dados do pagador. Manter /health para a verificação do banco.

## Considerações técnicas

### Principais decisões

A reserva começa antes de gerar a cobrança para impedir que duas pessoas paguem pela última cópia. O estoque deriva de reservas e prazos persistidos, dispensando contador mutável ou job de devolução. O checkout hospedado recebe os dados do pagador. Um único perfil de cliente e a propriedade do pagamento bastam para autorização.

### Ambiente de testes

Reutilizar o Dockerfile e o Compose existentes. Validar a imagem com API e PostgreSQL partindo de volume vazio e reiniciar preservando dados. No ambiente de testes, usar uma instância da imagem com PostgreSQL persistente, migrations no start, HTTPS, /health e segredos injetados pelo host. Configurar PAGSMILE_NOTIFY_URL para a URL pública da instância. Registrar no README as URLs verificadas da API e do Swagger e a data do teste com callback real. Escolher a hospedagem conforme a conta disponível.

### Riscos conhecidos

Um callback exige acesso externo ao ambiente local. Durante o desenvolvimento usar túnel HTTPS se necessário. Na entrega demonstrar no ambiente de testes e configurar o destino antes de criar a cobrança. Estoque com pendências sem desfecho depende da conferência descrita acima.

### Conformidade com o AGENTS.md e as rules

AGENTS.md ausente na árvore consultada. Aplicam-se as cinco rules em .agents/rules. Usar módulos por recurso, Prisma nos repositórios, DI, ESM com imports .js e DTOs públicos com @Expose e serialização explícita. Observar limites de classe, arquivo e função, commits pequenos conforme commit_guidelines.md, lint e build. Configurar e verificar cobertura mínima de 80% no Vitest. Usar a convenção específica de testes HTTP em test/integration da regra folder-structure.md.

### Conformidade com skills

criar-prd, criar-techspec e criar-tasks para planejamento. executar-task, executar-review e executar-qa aplicam-se ao desenvolvimento posterior. A interface de validação é o Swagger UI.

### Arquivos relevantes e dependentes

prisma/schema.prisma, prisma/migrations/, src/modules/{auth,users,movies,payments,health}/, src/prisma/, src/app.module.ts, src/main.ts, test/, vitest.config.ts, .env.example e README.md.
