# TypeScript e NestJS

## Organização por recurso

Agrupe o código em `src/modules/<recurso>/`. Use nomes como `wallet.module.ts`, `wallet.controller.ts`, `wallet.service.ts` e `wallet.repository.ts`. Crie cada arquivo quando houver uma responsabilidade concreta. Um endpoint simples de saúde pode consultar o banco diretamente. Um módulo de transferências pode conter também o service e o repository de estornos.

- **Module** registra controllers e providers em `@Module()`. Importe o módulo que fornece a dependência e exporte os providers consumidos por outros módulos. O `AppModule` compõe os módulos da aplicação.
- **Controller** declara rotas, parâmetros, status HTTP e serialização com decorators do Nest. Recebe DTOs, chama o service e retorna o resultado.
- **Service** implementa as operações do recurso, aplica regras de negócio e coordena dependências. Para falhas esperadas da API, lance a exceção do Nest correspondente, como `NotFoundException` para um recurso ausente.
- **Repository** concentra consultas e escritas do recurso. Injete o `PrismaService` fornecido por `src/prisma/prisma.module.ts`. Operações que precisam ser atômicas devem compartilhar a mesma transação.

Declare services e repositories com `@Injectable()` e receba dependências no construtor com `private readonly`. Para acessar outro recurso, consuma o provider exportado pelo módulo responsável. Mantenha as dependências entre módulos sem ciclos.

## Legibilidade e organização do código

Use a organização de `~/dev_test_cobuccio` como referência para a apresentação de módulos NestJS, preservando os contratos e requisitos deste projeto. O Prettier formata a sintaxe, mas não substitui a organização manual em blocos legíveis.

- Separe imports externos dos imports internos com uma linha em branco. Mantenha imports relacionados próximos, sem espalhar linhas em branco entre cada import.
- Separe imports, constantes, decorators e declarações de classe em blocos visuais. Deixe uma linha em branco entre o construtor e o primeiro método e entre métodos da classe.
- Dentro de cada método, agrupe instruções que compõem uma etapa e separe etapas distintas com linhas em branco: por exemplo, obtenção de dados, validação, processamento e retorno. Mantenha variáveis próximas de seu uso sem separar artificialmente instruções que pertencem à mesma etapa.
- Use chaves em estruturas de controle, inclusive condicionais de uma linha. Coloque a condição, o corpo e o fechamento em linhas distintas. Separe cláusulas de guarda do fluxo principal com uma linha em branco.
- Evite condensar operações, condicionais ou retornos sucessivos em uma sequência sem separação visual. Não adicione linhas em branco entre decorators que formam um mesmo conjunto.
- Mantenha controllers fáceis de percorrer: extraia grupos extensos de documentação Swagger para decorators de operação em `decorators/`, como no projeto de referência.
- Aplique a mesma organização a arquivos de inicialização e testes: separe configuração, execução e verificações em blocos coerentes, sem adicionar espaçamento mecânico.

## Contratos HTTP

- Defina entradas HTTP como classes em `dto/*.dto.ts`. Valide seus campos com `class-validator` e configure o `ValidationPipe` global com `whitelist: true` e `transform: true` para aplicar a validação.
- Quando a resposta precisar selecionar campos públicos, declare um DTO de saída com `@Expose()` e use `ClassSerializerInterceptor` com `@SerializeOptions({ type: ResponseDto, excludeExtraneousValues: true })`, indicando a classe concreta da resposta.
- Para contratos internos com vários campos, use arquivos `*.input.ts` no módulo consumidor. Mantenha os decorators de validação e documentação HTTP nos DTOs.
- Documente endpoints e DTOs com `@nestjs/swagger`. Agrupe anotações extensas de uma operação em `decorators/<recurso>.decorator.ts` dentro do módulo. Guards e decorators consumidos por vários módulos ficam em `src/guards/` e `src/decorators/`.

## TypeScript

- Use ESM e extensão `.js` nos imports relativos, conforme a configuração NodeNext. Use `import type` para símbolos exclusivos de tipagem. Importe classes de providers injetados e DTOs usados por decorators como valores, pois o Nest precisa delas em tempo de execução.
- Prefira `const`, comparações estritas, nomes expressivos e cláusulas de guarda. Use inferência para valores locais claros e tipos explícitos nos contratos entre camadas. Trate dados externos e erros capturados como `unknown` até validar o tipo.
- Declare operações de controllers e providers como métodos de classe. Prefira arrow functions para callbacks. Preserve os argumentos recebidos ao transformar coleções.

## Execução no Node.js

- Centralize a inicialização em `src/main.ts` com `NestFactory.create(AppModule)`. Carregue a configuração pelo `ConfigModule`. Documente novas variáveis em `.env.example` com valores fictícios.
- Use `async/await` para I/O. Mantenha operações síncronas demoradas e processamento intensivo de CPU fora do fluxo da requisição.
- Deixe exceções chegarem ao tratamento do Nest. Capture erros quando houver recuperação ou uma tradução específica, como responder com `ServiceUnavailableException` se a verificação do banco falhar.
- Use o logger do Nest com o contexto da classe e conecte o Pino no bootstrap quando configurar logging estruturado. Preserve credenciais, tokens e dados pessoais fora dos logs.
- Habilite `app.enableShutdownHooks()` no bootstrap e libere conexões e consumidores nos hooks dos providers responsáveis.
- Mantenha `package-lock.json` junto de `package.json` ao alterar dependências. Ao alterar TypeScript, execute `npm run lint` na raiz. Verifique a compilação com `npm run build` e execute os testes correspondentes ao comportamento alterado.
