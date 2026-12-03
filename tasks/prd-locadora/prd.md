# PRD da locadora de filmes

## Visão geral

Uma locadora digital oferece títulos com quantidade limitada de cópias para aluguel. Pelo Swagger UI, o cliente escolhe um título disponível, gera uma cobrança Pix e acompanha a confirmação. Cada pagamento corresponde a um filme, uma cópia e um cliente.

## Objetivos

- Permitir que o avaliador conclua um aluguel usando uma cobrança real de sandbox e consulte o resultado após reiniciar a aplicação.
- Manter a disponibilidade entre zero e o total de cópias, inclusive quando duas pessoas disputam a última.
- Conceder exatamente 72 horas de aluguel a partir da primeira confirmação válida. Essa duração fixa é uma premissa do produto.

## Histórias de usuário

- US1. Como cliente, quero ver preço e disponibilidade antes de escolher.
- US2. Como cliente, quero pagar o valor do catálogo e saber quando meu aluguel começa e termina.
- US3. Como responsável pela locadora, quero que um pagamento repetido pelo gateway produza um único aluguel e que uma cobrança recusada libere a cópia.
- US4. Como avaliador, quero reproduzir o fluxo a partir do README e do Swagger UI.

- US5. Como cliente, quero entrar e filtrar meus pagamentos para encontrar um aluguel sem expor minhas transações a outros clientes.

## Principais funcionalidades

- RF1. Oferecer um catálogo inicial com título, preço em reais e total de cópias definido por filme.
- RF2. Reservar uma cópia e gerar uma cobrança no sandbox da Pagsmile. A cobrança pertence à conta autenticada. A locadora determina preço e duração.
- RF3. Consultar a cobrança pela referência da operação, incluindo valor, situação do pagamento, link de checkout enquanto disponível e datas de aluguel.
- RF4. Confirmar o aluguel por notificação autenticada. Liberar a reserva diante de falha definitiva e disponibilizar a cópia ao término das 72 horas.
- RF5. Entregar API documentada, testes reproduzíveis, histórico de commits e instruções de execução e de uso de IA.

- RF6. Cadastrar uma conta com e-mail e senha, entrar e autorizar criação e consulta de pagamentos pelo titular.
- RF7. Listar o histórico pessoal de pagamentos com filtros combináveis por filme e situação.
- RF8. Executar a aplicação e o banco via Docker Compose, disponibilizar uma instância HTTPS de testes e registrar logs estruturados sem segredos.

## Critérios de aceitação

- CA-01 (RF1). Ao iniciar a base, o catálogo apresenta pelo menos dois títulos com preços e quantidades. Reiniciar preserva o estoque e os pagamentos.
- CA-02 (RF2–3). Com uma cópia disponível, criar a cobrança devolve uma referência consultável, valor do catálogo e link de checkout de teste. A cópia fica reservada e as datas de aluguel ficam vazias.
- CA-03 (RF2). Duas solicitações distintas pela última cópia geram no máximo uma cobrança. A outra recebe indicação de indisponibilidade. Repetir a mesma operação preserva a cobrança original.
- CA-04 (RF3–4). O primeiro aviso autêntico de sucesso ativa o aluguel. Reenviar o aviso preserva as datas. Ao completar 72 horas, o pagamento continua pago e a cópia volta ao catálogo.
- CA-05 (RF2–4). Recusa definitiva, cancelamento ou expiração do pagamento encerram a reserva. Diante de resposta incerta, a operação continua identificável para conferência e impede cobrança duplicada.
- CA-06 (RF2–4). Entrada inválida, título ou pagamento desconhecido, assinatura inválida e divergência de valor recebem erro apropriado e preservam o estoque e as datas existentes.
- CA-07 (RF5). A partir de um clone limpo, o avaliador consegue configurar credenciais externamente, executar a aplicação, abrir o Swagger UI, testar as rotas e reproduzir os testes pelo README. O README identifica o gateway, o uso de IA e a validação realizada.

- CA-08 (RF6). Cadastro válido cria uma conta, e-mail repetido é recusado e credenciais válidas permitem entrar. Senha inválida e token ausente, inválido ou expirado impedem o acesso protegido.
- CA-09 (RF6–7). Duas contas podem alugar o mesmo título. Cada uma consulta apenas os próprios pagamentos. O histórico ordena do mais recente para o mais antigo e permite combinar filme e situação, inclusive com resultado vazio.
- CA-10 (RF8). Docker Compose inicia uma instalação limpa. A URL HTTPS de testes serve o Swagger UI e recebe um webhook real de sandbox. O README permite ao avaliador repetir o fluxo hospedado.
- CA-11 (RF8). No ambiente hospedado de testes, uma requisição de criação e uma confirmação geram logs JSON correlacionáveis ao pagamento. Os logs omitem senhas, hashes, tokens, credenciais e dados do pagador. O endpoint de login entrega o token ao titular e o hash da senha permanece privado.

## Experiência do usuário

O avaliador cria a conta no Swagger, faz login, usa o botão Authorize com o token e lista os títulos. Em seguida, copia o identificador de um filme, cria o pagamento e abre o link devolvido. Após simular o Pix no ambiente do provedor, consulta o mesmo pagamento e vê o período de aluguel. A tela de pagamento é fornecida pelo gateway.

## Restrições técnicas de alto nível

Usar banco persistente, credenciais por ambiente e serviços de pagamento exclusivamente de testes. Documentar todos os contratos HTTP, exemplos e erros no OpenAPI. Entrega em repositório GitHub acessível à equipe até 04/12/2026 às 23h59 de Brasília, com commits pequenos ao longo da implementação.

## Fora do escopo

Streaming, entrega de mídia, administração de filmes, carrinho, renovação, devolução antecipada, estornos, administração de usuários e ambiente de produção. O catálogo inicial basta para demonstrar o ciclo completo.
