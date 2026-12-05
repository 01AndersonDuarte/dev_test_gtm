# PRD da locadora de filmes

## Visão geral

Pelo Swagger UI, o cliente escolhe um filme, recebe o Pix e acompanha o aluguel online. Várias pessoas podem alugar o mesmo título ao mesmo tempo.

## Objetivos

- Permitir que o avaliador conclua um aluguel usando uma cobrança Pix no sandbox da Stripe e consulte o resultado após reiniciar a aplicação.
- Gerar uma única cobrança ao repetir o pedido de um mesmo cliente para o mesmo filme enquanto houver um Pix pendente.
- Conceder exatamente 72 horas de aluguel a partir da primeira confirmação válida. Essa duração fixa é uma premissa do produto.

## Histórias de usuário

- US1. Como cliente, quero escolher um filme pelo título e pelo preço.
- US2. Como cliente, quero pagar o valor do catálogo e saber quando meu aluguel começa e termina.
- US3. Como cliente, quero recuperar meu Pix ao repetir o pedido para continuar o pagamento com o mesmo código.
- US4. Como avaliador, quero reproduzir o fluxo a partir do README e do Swagger UI.

- US5. Como cliente, quero entrar e filtrar meus pagamentos para encontrar um aluguel sem expor minhas transações a outros clientes.

## Principais funcionalidades

- RF1. Oferecer catálogo de filmes com título e preço em reais. Os aluguéis são digitais e independentes entre clientes.
- RF2. Iniciar o aluguel a partir do filme escolhido. A locadora identifica o titular autenticado, obtém o preço do catálogo, gera as referências e devolve o Pix de teste. Enquanto a cobrança estiver pendente, a locadora devolve a mesma cobrança.
- RF3. Consultar a cobrança pela referência da operação, incluindo valor, situação do pagamento, código Pix simulado enquanto disponível e datas de aluguel.
- RF4. Iniciar as 72 horas do aluguel com a primeira confirmação autêntica de pagamento. Impedir nova cobrança pelo mesmo filme ao cliente enquanto seu aluguel estiver ativo.
- RF5. Entregar API documentada, testes reproduzíveis, histórico de commits e instruções de execução e de uso de IA.

- RF6. Cadastrar uma conta com e-mail e senha, entrar e autorizar criação e consulta de pagamentos pelo titular.
- RF7. Listar o histórico pessoal de pagamentos com filtros combináveis por filme e situação.
- RF8. Executar a aplicação e o banco via Docker Compose, disponibilizar uma instância HTTPS de testes e registrar logs estruturados sem segredos.

## Critérios de aceitação

- CA-01 (RF1). O catálogo inicial apresenta pelo menos dois títulos com preço. Aluguéis de outros clientes não afetam a possibilidade de alugar um título.
- CA-02 (RF2–3). Ao escolher o filme, o cliente recebe o código Pix, o valor e as referências geradas pela locadora. As datas do aluguel ficam vazias até o pagamento.
- CA-03 (RF2). Repetir o pedido enquanto o Pix está pendente devolve o mesmo código e a mesma referência. Dois cliques simultâneos geram no máximo uma cobrança.
- CA-04 (RF3–4). O primeiro sucesso ativa o aluguel por 72 horas. Avisos repetidos preservam as datas. Durante o período ativo, um novo pedido do titular não gera outro Pix. Depois do vencimento, ele pode alugar novamente.
- CA-05 (RF2–4). Recusa definitiva, cancelamento e expiração não ativam o aluguel. Um resultado incerto permanece consultável e a repetição do pedido não duplica a cobrança.
- CA-06 (RF2–4). Entrada inválida, referência desconhecida, assinatura inválida e divergência de valor recebem erro apropriado e preservam as cobranças e os períodos de aluguel.
- CA-07 (RF5). A partir de um clone limpo, o avaliador consegue configurar credenciais externamente, executar a aplicação, abrir o Swagger UI, testar as rotas e reproduzir os testes pelo README. O README identifica o gateway, o uso de IA e a validação realizada.

- CA-08 (RF6). Cadastro válido cria uma conta; cadastro com e-mail ou CPF repetido não cria outra conta e retorna a mesma resposta pública 200. Credenciais válidas permitem entrar. Senha inválida e token ausente, inválido ou expirado impedem o acesso protegido.
- CA-09 (RF6–7). Duas contas podem alugar o mesmo título. Cada uma consulta apenas os próprios pagamentos. O histórico ordena do mais recente para o mais antigo e permite combinar filme e situação, inclusive com resultado vazio.
- CA-10 (RF8). Docker Compose inicia uma instalação limpa. A URL HTTPS de testes serve o Swagger UI e recebe um webhook assinado pela Stripe para a cobrança de teste. O README permite ao avaliador repetir o fluxo hospedado.
- CA-11 (RF8). No ambiente hospedado de testes, uma requisição de criação e uma confirmação geram logs JSON correlacionáveis ao pagamento. Os logs omitem senhas, hashes, tokens, credenciais e dados do pagador. O endpoint de login entrega o token ao titular e o hash da senha permanece privado.

## Experiência do usuário

O avaliador entra pelo Swagger, escolhe o filme e pede o aluguel. A locadora devolve o Pix. Uma repetição recupera o Pix pendente. Após a confirmação da Stripe, ele consulta o pagamento e as datas do aluguel.

## Restrições técnicas de alto nível

Usar banco persistente, credenciais por ambiente e serviços de pagamento exclusivamente de testes. Documentar todos os contratos HTTP, exemplos e erros no OpenAPI. Entrega em repositório GitHub acessível à equipe até 04/12/2026 às 23h59 de Brasília, com commits pequenos ao longo da implementação.

## Fora do escopo

Streaming, entrega de mídia, administração de filmes, carrinho, renovação, devolução antecipada, estornos, administração de usuários e ambiente de produção. O catálogo inicial basta para demonstrar o ciclo completo.
