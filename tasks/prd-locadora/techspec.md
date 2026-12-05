# Especificação técnica da locadora

## Resumo

A jornada de aluguel começa em Movies e usa Payments para cobrar o titular. Rental registra o vínculo entre cliente e filme e o período de acesso. Cada tentativa de pagamento pertence a um aluguel.

## Arquitetura do sistema

### Visão dos componentes

- AuthModule e UsersModule reproduzem os módulos de `dev_test_cobuccio`, incluindo serviços, repositório, DTOs e tipos. O guard usa AuthService e UsersService; o módulo protegido deve importar ambos. O webhook tem autenticação própria.
- MoviesController recebe o ID do filme e o titular autenticado. MoviesService consulta o título e seu preço por ID e inicia ou recupera o aluguel. O catálogo dispensa contagem de ocupações.
- PaymentsService gera cobranças para o aluguel, consulta e lista pagamentos do titular e aplica confirmações. Movies usa Payments. Remover a dependência inversa de PaymentsRepository em MoviesRepository. Payments integra diretamente com a Stripe para criar cobranças, validar assinaturas e traduzir notificações.
- AppModule compõe os módulos. No bootstrap, habilitar rawBody, ValidationPipe global com whitelist, transform e rejeição de campos extras para entradas do cliente. O webhook aceita campos adicionais do evento simulado após verificar a assinatura. Swagger UI em /docs e contrato em /docs-json. [OpenAPI do NestJS](https://docs.nestjs.com/openapi/introduction)

## Design de implementação

### Principais interfaces

| Operação | Entrada | Saída |
|---|---|---|
| listMovies | — | títulos e preços do catálogo |
| rentMovie | movieId da rota, titular do token | aluguel e cobrança com referência gerada no servidor, valor e Pix |
| getPayment | paymentId, userId autenticado | pagamento público |
| listPayments | userId autenticado, filtros opcionais | Payment[] |
| applyNotification | corpo original, assinatura | confirmação de recebimento |

### Modelos de dados

#### User

A tabela `users` tem UUID, `createdAt`, `updatedAt`, `name`, `email` único, `cpf` único e `password` com hash bcrypt.

Esta alteração substitui o comportamento de duplicidade descrito em CA-08 do PRD: a resposta pública é 200 tanto para conta nova quanto para e-mail ou CPF já cadastrado.

O cadastro recebe `name`, `cpf`, `email` e `password`; CPF deve conter 11 dígitos e senha deve satisfazer `IsStrongPassword` e mínimo de oito caracteres. Não há normalização de e-mail ou limite explícito em bytes. Senhas usam bcrypt custo 10. O serviço consulta e-mail e CPF antes de criar e retorna resposta vazia tanto em caso de duplicidade quanto em sucesso. A restrição única protege o banco em caso de corrida, mas o fluxo de referência não traduz a exceção de concorrência. Contas existentes no schema anterior exigem migração explícita de nome e CPF antes da migração de banco.

O login usa e-mail e senha, responde erro 401 genérico para credenciais inválidas e retorna apenas `accessToken`. O JWT contém e-mail e `sub`, expira em três dias e usa issuer `dev_test_cobuccio` e audience `users`. `JWT_SECRET` é carregado do ambiente. O guard verifica o token, procura o usuário por e-mail e coloca `{ id, email }` em `response.locals.user`; o decorator `User` recupera esse valor. O guard reproduz a extração do segundo campo do cabeçalho de autorização do projeto de referência.

#### Movie

| Campo | Regra |
|---|---|
| id, title | UUID e título do filme |
| priceCents | Preço positivo em centavos de BRL |

Exemplo de catálogo: `[{"id":"00000000-0000-4000-8000-000000000001","title":"Maré Alta","priceCents":1200}]`.

#### Rental

| Campo | Regra |
|---|---|
| id | Referência do aluguel gerada pelo backend |
| movieId, userId | Filme escolhido e titular autenticado |
| startsAt, endsAt | Nulos até a primeira confirmação válida. O fim ocorre 72 horas após o início |

#### Payment

| Campo | Regra |
|---|---|
| id | UUID da tentativa gerado pelo backend |
| rentalId | Referência a Rental. Um aluguel pode ter múltiplas tentativas |
| amountCents | Valor da cobrança em centavos |
| status | PENDING, PAID ou FAILED |
| gatewayTradeNo, pixCode | Identificador externo único e código Pix quando disponível |
| createdAt | Instante de criação |

Na migração, vincular cada pagamento existente a um aluguel do seu filme e titular, preservando os IDs de pagamento, referências externas, valores, situações e datas históricas. Remover a quantidade de cópias do modelo e o cálculo de disponibilidade da API. Consultas recuperam o filme, o titular e o prazo pela relação com Rental.

#### Erro HTTP

Usar o envelope de exceções Nest com statusCode, message (texto ou lista de validações) e error quando fornecido. Exemplo: `{"statusCode":409,"message":"Filme já alugado pelo titular","error":"Conflict"}`. Falha do gateway após registrar a operação também informa paymentId para consulta. Nunca repassar payload bruto.

### Endpoints da API

| Rota | Entrada e exemplo | Respostas |
|---|---|---|
| POST /auth/signup | name, cpf, email e password | 200 resposta vazia para cadastro ou duplicidade, 400 dados inválidos |
| POST /auth/signin | email e password | 200 {accessToken}, 400 entrada inválida, 401 credenciais inválidas |
| GET /payments | Bearer e filtros opcionais status (PENDING, PAID, FAILED) e movieId (UUID v4) | 200 Payment[] ordenado por createdAt desc, id desc, inclusive [], 400 filtro inválido, 401 token ausente ou inválido |
| GET /movies | Sem parâmetros | 200 lista de Movie, inclusive [] em base vazia |
| POST /movies/{id}/rent | Bearer e ID do filme no caminho. O corpo da requisição é ignorado. | 201 ao criar, 200 ao recuperar o Pix pendente, 400 ID inválido, 401 sem autenticação, 404 filme ausente, 409 aluguel ativo, 502 recusa definitiva, 503 resultado incerto. Aluguel ativo impede nova cobrança. |
| GET /payments/{id} | Bearer e UUID v4 da operação | 200 Payment, 400 UUID inválido, 401 token ausente ou inválido, 404 inexistente ou de outro titular |
| POST /webhooks/stripe | JSON e header Stripe-Signature segundo o contrato abaixo | 200 texto success após persistir ou reconhecer repetição, 400 payload inválido, 401 assinatura inválida, 404 referência ausente, 409 divergência de identidade, valor ou moeda, 503 falha temporária de persistência |
| GET /health | Sem parâmetros | 200 banco conectado, 503 banco indisponível, conforme controller existente |

Consultar e listar cobranças restringindo pelo titular de Rental no banco. Aplicar os filtros cumulativamente. Documentar a autenticação Bearer nas operações protegidas e a assinatura própria no webhook.

## Pontos de integração

**Criação.** O backend gera o paymentId e o utiliza em metadata e como chave de idempotência na Stripe. O adaptador cria e confirma o Pix em BRL com o preço em centavos, valida valor, moeda e ambiente de teste e devolve o identificador externo e o código Pix.

**Repetição e concorrência.** Coordenar pedidos do mesmo titular e filme no banco, inclusive quando ainda não existir Rental. Persistir o aluguel e a tentativa antes da chamada externa. Apenas o pedido que criou a tentativa chama o gateway. Se a criação ainda estiver em andamento, consultar a mesma tentativa; quando o código estiver disponível, devolver o mesmo Pix. Clientes diferentes podem iniciar aluguéis independentes.

**Falhas.** Uma recusa definitiva encerra a tentativa como FAILED. Timeout ou resposta incerta preservam sua referência para reconciliação. Enquanto a tentativa estiver pendente, inclusive após um timeout, toda repetição usa o mesmo paymentId. Se o código ainda não estiver disponível, o cliente pode consultar a tentativa existente.

**Notificação.** Receber eventos snapshot em POST /webhooks/stripe. Verificar Stripe-Signature sobre os bytes originais com o SDK e STRIPE_WEBHOOK_SECRET. Exigir livemode=false. Nos eventos de Pix da locadora, conferir metadata.paymentId, ID do PaymentIntent, valor em centavos e moeda. Se o evento chegar primeiro, associar o ID do provedor apenas se vazio ou coincidente. Atualizar somente PENDING. payment_intent.succeeded com valor recebido integral marca a cobrança PAID e ativa Rental por 72 horas na mesma transação. payment_intent.payment_failed (inclusive expiração do Pix) e payment_intent.canceled encerram a tentativa como FAILED. Reconhecer repetições e ignorar eventos fora do escopo. [Webhooks da Stripe](https://docs.stripe.com/webhooks)

## Abordagem de testes

| ID | Caso e resultado esperado | Critérios |
|---|---|---|
| TU-01 | Preço e duração. Enviar o valor em centavos inteiros e somar exatamente 72 horas em UTC | CA-02, CA-04 |
| TU-02 | Resposta da criação do Pix. Distinguir sucesso, rejeição e resultado incerto | CA-02, CA-05 |
| TU-03 | Autenticidade e integridade. Rejeitar corpo alterado, header inválido e divergências do pagamento | CA-06 |
| TI-01 | Conferir títulos e preços, catálogo vazio e migração dos dados existentes | CA-01, CA-04 |
| TI-02 | Criar via filme sem ID de pagamento no corpo. Repetições simultâneas do titular geram um único Pix. Clientes diferentes obtêm aluguéis independentes. Aluguel ativo impede nova cobrança | CA-01 a CA-04 |
| TI-03 | Repetir pedido pendente recupera o mesmo Pix. Recusa e timeout preservam o estado esperado | CA-03, CA-05 |
| TI-04 | Webhook. Sucesso antecipado, duplicado, fora de ordem, expiração, cancelamento e recusa preservam o estado da cobrança e as datas do aluguel | CA-04, CA-05, CA-06 |
| E2E-01 | Jornada HTTP. Listar, criar, pagar via callback assinado e consultar após reabrir a aplicação com o mesmo banco. Verificar 400, 401, 404 e 409 com entradas inválidas | CA-01 a CA-06 |
| E2E-02 | Entrega. Abrir Swagger, conferir operações, schemas, exemplos e status e executar a jornada local pelas instruções do README | CA-07 |
| TU-04 | Credenciais. Validar senha forte, verificação de senha, assinatura e expiração do token | CA-08 |
| TI-05 | Contas. Cadastro cria usuário, duplicidade retorna 200, hash persistido difere da senha e login devolve JWT válido | CA-08 |
| TI-06 | Autorização e histórico. Cruzar duas contas, filtros combinados, lista vazia e tentativas de consultar ou reutilizar ID alheio | CA-09 |
| TI-07 | Logs JSON no modo de produção. Conferir correlação e ausência de valores sensíveis sentinela no sucesso e no erro | CA-11 |
| E2E-03 | Autenticar duas contas via HTTP, criar cobrança e verificar histórico isolado e rejeição de token inválido | CA-08, CA-09 |

### Testes de unidade

Vitest com relógio fixo e exemplos determinísticos. Priorizar preço, status e assinatura.

### Testes de integração

Usar PostgreSQL isolado para transações e concorrência. Substituir somente a fronteira HTTP externa nos testes automatizados. Instrumentar o stub para contar cobranças.

### Testes E2E

Reutilizar Supertest e o setup de PostgreSQL existente em test/integration. Verificar o documento OpenAPI automaticamente e executar a jornada do Swagger UI também no sandbox, com chave de teste e evento enviado pela Stripe. Registrar a data e o resultado real no README, sem dados sensíveis.

Em aceite operacional (CA-10), subir o Compose em volume vazio, reiniciar preservando dados e repetir o fluxo de sandbox na URL HTTPS implantada. Verificar /health, /docs e webhook simulado antes de registrar as URLs.

## Sequenciamento do desenvolvimento

### Ordem de construção

1. Cadastro, login e autorização por titular.
2. Catálogo digital e migração para Rental.
3. Aluguel por filme, geração de Pix e repetição do pedido.
4. Confirmação assinada e atualização do período do aluguel.
5. Histórico pessoal e filtros.
6. Logs, Docker Compose, Swagger, deploy de testes e verificação da entrega.

### Dependências técnicas

Node 24, PostgreSQL 17 e Docker Compose. O sandbox requer STRIPE_SECRET_KEY para cobranças e STRIPE_WEBHOOK_SECRET para o endpoint de eventos.

## Monitoramento e observabilidade

Seguir a configuração de `dev_test_cobuccio/src/app.module.ts`: registrar `LoggerModule.forRoot` de `nestjs-pino` com `pinoHttp.level` em `info`. Em `NODE_ENV=production`, emitir JSON em stdout. Nos demais ambientes, usar `pino-pretty` com `colorize: true`, `translateTime: 'SYS:standard'` e `singleLine: true`. Remover `req.headers.authorization` com `redact.remove: true`. No bootstrap, usar `bufferLogs: true` e `app.useLogger(app.get(Logger))` com o Logger de `nestjs-pino`. Nos serviços, usar o Logger do Nest com o nome da classe.

Para validar JSON, executar a aplicação com `NODE_ENV=production` e credenciais de sandbox, inclusive na imagem usada localmente. Na criação do Pix e no webhook, registrar a referência do pagamento e a transição de estado para correlacionar os eventos. Selecionar campos públicos e omitir corpos, query strings, cookies, cabeçalhos de autenticação e assinatura, códigos Pix e dados do pagador. Manter /health para a verificação do banco.

## Considerações técnicas

### Principais decisões

A unidade de concorrência para iniciar um aluguel é o par titular e filme. Para confirmar um pagamento, proteger a atualização das datas contra eventos repetidos ou atrasados.

### Ambiente de testes

Reutilizar o Dockerfile e o Compose existentes para validar localmente a imagem com API e PostgreSQL partindo de volume vazio e reiniciar preservando dados. Para o ambiente HTTPS de testes, manter a implantação existente na Vercel, com PostgreSQL persistente no Neon, migrations durante o build, /health e segredos configurados no ambiente de hospedagem. A imagem Docker não é o artefato da implantação hospedada. Registrar no README as URLs verificadas da API e do Swagger e a data do teste com webhook simulado. Esta decisão substitui a exigência anterior de hospedar uma instância da imagem, conforme escolha do usuário na revisão.

### Riscos conhecidos

O evento pode chegar antes da resposta de criação. Correlacionar ambos pelo paymentId para preservar o estado persistido.

### Conformidade com o AGENTS.md e as rules

AGENTS.md ausente na árvore consultada. Aplicam-se as cinco rules em .agents/rules. Usar módulos por recurso, Prisma nos repositórios, DI, ESM com imports .js e DTOs públicos com @Expose e serialização explícita. Observar limites de classe, arquivo e função, commits pequenos conforme commit_guidelines.md, lint e build. Configurar e verificar cobertura mínima de 80% no Vitest. Usar a convenção específica de testes HTTP em test/integration da regra folder-structure.md.

### Conformidade com skills

criar-prd, criar-techspec e criar-tasks para planejamento. executar-task, executar-review e executar-qa aplicam-se ao desenvolvimento posterior. A interface de validação é o Swagger UI.

### Arquivos relevantes e dependentes

prisma/schema.prisma, prisma/migrations/, src/modules/{auth,users,movies,payments,health}/, src/prisma/, src/app.module.ts, src/main.ts, test/, vitest.config.ts, .env.example e README.md.
