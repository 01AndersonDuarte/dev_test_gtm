# Relatório de QA — Locadora de filmes

As capturas do navegador estão em [evidences](evidences/).

## Resumo

- Data: 05/12/2026.
- Status: **APROVADO** — os 11 critérios do produto foram verificados por testes automatizados, jornadas HTTP/Stripe e validação operacional. A responsividade e acessibilidade do Swagger são observações da ferramenta de documentação, não critérios de aceitação de uma interface do produto.
- Total de critérios de aceitação: 11; atendidos: 11.
- Defeitos de implementação encontrados: 1, corrigido e revalidado.
- O CA-08 foi alinhado ao comportamento de cadastro com resposta pública 200, por decisão do usuário nesta execução.
- Ambiente local: API em `127.0.0.1:3000`, PostgreSQL temporário em `127.0.0.1:55432`, seis migrações aplicadas. O Swagger é servido pela própria API; não há frontend separado. A porta 5100 já estava ocupada e não foi usada.
- Ambiente adicional: Compose isolado nas portas 3001 e 55433, volume e projeto próprios. Iniciou com volume vazio, respondeu ao health, criou uma conta sintética e preservou o login após reiniciar a API. O pagamento real usou API local na porta 3000 e o PostgreSQL isolado do Compose. API, listener, navegador, containers, rede, imagem e volume temporários foram encerrados ou removidos; as quatro portas foram confirmadas livres.
- Stripe: CLI 1.56.0 instalada e utilizada com chave de teste. Uma cobrança real de sandbox retornou 201, PENDING, Pix e datas vazias; a repetição retornou 200 com o mesmo código e referência. O webhook autêntico `payment_intent.succeeded` foi recebido com resposta 200; a cobrança passou a PAID por 72 horas e novo aluguel retornou 409. Em uma segunda conta, cadastro, login, aluguel e histórico foram exercitados no Swagger.
- Na retomada, a jornada HTTPS criou uma cobrança real de teste e recuperou o mesmo Pix; o webhook confirmou o pagamento, a consulta retornou PAID por 72 horas e novo pedido retornou 409. Na Vercel, `payment_reserved` e `notification_processed` continham a mesma referência `6eef5f45-5aa0-4c56-a771-a98601d90a8d`. A busca nos registros examinados não encontrou o e-mail e a senha sintéticos, Bearer, formatos de chaves Stripe ou hash bcrypt. A inspeção cobre somente os registros e padrões examinados.

## Critérios de aceitação verificados

| ID | Critério de aceitação | Casos de teste | Status | Evidência |
|----|-----------------------|----------------|--------|-----------|
| CA-01 | Catálogo e aluguéis independentes | TI-01, TI-02, E2E-01 | PASSOU | Dois títulos reais no [Swagger](evidences/swagger-catalogo.png), aluguel do mesmo filme por duas contas e `payments.e2e-spec.ts` |
| CA-02 | Criação com Pix, valor e datas vazias | TU-01, TU-02, TI-02, E2E-01 | PASSOU | Sandbox real: Pix, 1200 centavos, referências presentes e datas nulas; [aluguel pelo Swagger](evidences/swagger-aluguel-autorizado.png) |
| CA-03 | Reuso e concorrência | TI-02, TI-03, E2E-01 | PASSOU | Pix real repetido retornou mesma referência e código; teste de concorrência verificou uma cobrança para requisições simultâneas |
| CA-04 | Confirmação, 72 horas, idempotência e novo aluguel | TU-01, TI-01, TI-02, TI-04, E2E-01 | PASSOU | Webhook real e testes de notificações repetidas; período de 72 horas e conflito 409 conferidos local e hospedado |
| CA-05 | Recusa, cancelamento, expiração e resultado incerto | TU-02, TI-03, TI-04, E2E-01 | PASSOU | Casos automatizados cobrem rejeição, cancelamento, expiração e timeout; repetição da cobrança real não duplicou a tentativa |
| CA-06 | Erros de entrada, assinatura e integridade | TU-03, TI-04, E2E-01 | PASSOU | Testes HTTP verificaram 400, 401, 404 e 409, assinatura inválida e divergências sem alteração do pagamento |
| CA-07 | Execução a partir do README e Swagger | E2E-02 | PASSOU | README documenta instalação, ambiente, Swagger e comandos; Compose limpo, oito operações OpenAPI, build e testes foram verificados |
| CA-08 | Cadastro, duplicidade e autenticação | TU-04, TI-05, E2E-03 | PASSOU | Testes cobrem cadastro, duplicidade com 200, senha inválida, JWT ausente/inválido/expirado; cadastro e login foram exercitados no Swagger |
| CA-09 | Histórico privado com filtros | TI-06, E2E-03 | PASSOU | Testes HTTP cobrem titularidade, duas contas, filtros combinados, ordenação e lista vazia; Swagger retornou histórico autorizado |
| CA-10 | Compose limpo e webhook assinado na URL HTTPS | E2E-02, E2E-04 (aceite operacional) | PASSOU | Compose limpo, persistência e confirmação real na URL HTTPS verificados nesta execução |
| CA-11 | Logs hospedados correlacionáveis e sem segredos | TI-07, E2E-04 | PASSOU | Logs da Vercel e teste local `observability.spec.ts`; consulta aos registros e padrões descritos no resumo |

## Testes E2E executados

| ID | Fluxo | Resultado | Observações |
|----|-------|-----------|-------------|
| E2E-01 | Jornada API: catálogo, aluguel, callback e consulta | PASSOU | HTTP automatizado, sandbox local e hospedado; consulta após confirmação persistida. |
| E2E-02 | Entrega: README, OpenAPI e Swagger | PASSOU | Oito rotas documentadas; cadastro, login, aluguel, catálogo e histórico executados pelo Swagger. [Desktop](evidences/swagger-desktop.png), [aluguel](evidences/swagger-aluguel-autorizado.png). |
| E2E-03 | Duas contas e histórico privado | PASSOU | Testes HTTP exercitaram isolamento completo; segunda conta validada pelo Swagger. [Histórico](evidences/swagger-historico-autorizado.png). |
| E2E-04 | Aceite operacional de CA-10 e CA-11 | PASSOU | Compose, persistência, health e docs, webhook real hospedado e correlação dos logs verificados. |

## Testes automatizados e cobertura

| Camada | ID | Resultado | Validação/comando | Observações |
|--------|----|-----------|-------------------|------------|
| Unidade | TU-01 a TU-04 | PASSOU | `npm run test:cov` | 37 testes em 10 arquivos; inclui regras e validações descritas na TechSpec. |
| Integração | TI-01 a TI-06 | PASSOU | `npm run test:e2e` | 22 testes em cinco arquivos, com PostgreSQL Testcontainers isolado e fronteira Stripe substituída. |
| Unidade/integração local | TI-07 | PASSOU parcialmente | `npm run test:cov` | Teste de logs com sentinelas passou localmente; não substitui inspeção dos logs hospedados. |
| Qualidade | — | PASSOU | `npm run lint`; `npm run build` | Execuções após a correção. |
| Regressão | BUG-01 | PASSOU | `test/unit/swagger.spec.ts` incluído em `npm run test:cov` | Falhou com `src/swagger.ts` anterior e passou após a correção; navegador confirmou largura móvel. |

- Cobertura: statements **93,40%**, branches **82,94%**, funções **90,58%** e linhas **93,26%**; meta global de 80% atingida em todas as métricas.
- As primeiras execuções no sandbox falharam por bloqueio de abertura de portas e acesso ao Docker; repetidas fora do sandbox, passaram.

## Acessibilidade e visual

- [x] Tab inicial leva ao link de navegação do Swagger.
- [x] Enter abre e Esc fecha o diálogo de autorização; navegação de teclado verificada no escopo do Swagger. [Diálogo](evidences/swagger-dialogo-autorizacao.png).
- [x] Campos visíveis inspecionados no fluxo de autorização e parâmetros do catálogo têm nomes descritivos; a11y completa do Swagger fora do escopo funcional da API.
- [x] Não havia imagens `img` na tela inicial inspecionada; `alt` não aplicável a essa tela.
- [x] Mensagem HTTP 401 clara no Swagger. [Erro](evidences/swagger-erro-401.png).
- [x] Tamanho do texto legível após correção de viewport em celular; tablet sem overflow horizontal.
- Desktop 1440×900 e celular 390×844 capturados. Antes, a largura lógica no celular era 980 px; após a correção foi 390 px. [Antes](evidences/swagger-mobile-antes.png), [depois](evidences/swagger-mobile.png).
- Tablet 768×1024: largura do documento 753 px, sem overflow horizontal na tela verificada. [Captura](evidences/swagger-tablet.png). A consulta sem token mostrou 401 e mensagem Unauthorized. [Erro](evidences/swagger-erro-401.png).
- Observação: o Swagger UI não é uma interface do produto e a responsividade/a11y dele não condicionam os critérios de aceite da API. Evidências adicionais estão registradas para referência.

## Bugs encontrados e corrigidos

| ID | Descrição | Severidade | Status | Correção | Teste de regressão | Evidência |
|----|-----------|------------|--------|----------|--------------------|-----------|
| BUG-01 | Swagger sem viewport usa largura lógica de 980 px no celular, reduzindo a interface e os textos | Média | Corrigido | `src/swagger.ts` inclui viewport responsivo nas opções do Swagger | `test/unit/swagger.spec.ts`: falha antes e passa depois; conferência no Chrome móvel | [antes](evidences/swagger-mobile-antes.png), [depois](evidences/swagger-mobile.png) |

## Conclusão

Todos os critérios do PRD foram verificados e atendidos. Testes unitários, integração HTTP e cobertura passaram; o fluxo Pix foi confirmado via Stripe sandbox em ambiente local e hospedado. As observações visuais registradas dizem respeito somente ao Swagger UI, usado para documentar e testar a API.
