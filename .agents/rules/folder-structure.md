# Estrutura de pastas

A aplicação NestJS fica na raiz do repositório. Organize o código de cada recurso em `src/modules/<recurso>/`. Ao acrescentar uma operação a um recurso existente, amplie o módulo que já responde por ele.

## Estrutura da aplicação

```text
prisma/
├── schema.prisma
└── migrations/
src/
├── main.ts
├── app.module.ts
├── generated/prisma/
├── prisma/
│   ├── prisma.module.ts
│   └── prisma.service.ts
└── modules/
    └── health/
        ├── health.module.ts
        └── health.controller.ts
test/
└── integration/support/
    └── global-setup.ts
```

`main.ts` inicializa a aplicação com `NestFactory`. O `AppModule` reúne a configuração global e os módulos da aplicação. Mantenha o schema e as migrações em `prisma/`, o cliente gerado em `src/generated/prisma/` e o provider que o disponibiliza ao Nest em `src/prisma/`.

## Módulos por recurso

O módulo `health` mostra a estrutura mínima usada neste projeto. A árvore abaixo exemplifica um recurso com regras de negócio e persistência.

```text
src/modules/wallet/
├── wallet.module.ts
├── wallet.controller.ts
├── wallet.service.ts
├── wallet.repository.ts
├── dto/
│   ├── wallet-deposit.dto.ts
│   └── wallet-response.dto.ts
└── decorators/
    └── wallet.decorator.ts
```

| Arquivo | Responsabilidade |
| --- | --- |
| `<recurso>.module.ts` | Declara os controllers e providers do recurso e importa os módulos dos quais depende. |
| `<recurso>.controller.ts` | Declara as rotas, recebe parâmetros e DTOs e delega as operações ao service. |
| `<recurso>.service.ts` | Implementa as regras de negócio e coordena repositories e outros serviços. |
| `<recurso>.repository.ts` | Encapsula consultas e escritas do recurso por meio do `PrismaService`. |
| `dto/*.dto.ts` | Define as classes de entrada e saída da API do recurso. |
| `decorators/*.decorator.ts` | Agrupa decorators específicos do recurso, como a documentação Swagger de uma operação. |

Crie os arquivos conforme a operação exigir. Por exemplo, a verificação de saúde usa apenas controller e módulo. Um recurso com operações distintas pode ter vários providers no mesmo módulo.

Mantenha contratos internos `*.input.ts` junto ao recurso que os usa. Guards e decorators usados por vários módulos ficam em `src/guards/` e `src/decorators/`, respectivamente.

## Registro e injeção de dependências

Registre controllers em `controllers` e services e repositories em `providers` no `@Module()` do recurso. Marque services e repositories com `@Injectable()` e receba suas dependências pelo construtor, como em `constructor(private readonly walletService: WalletService) {}`.

Para usar um provider de outro módulo, o módulo de origem o declara em `exports` e o consumidor inclui esse módulo em `imports`. Por exemplo, `PrismaModule` registra e exporta `PrismaService`, e `HealthModule` importa `PrismaModule` para injetar o serviço no controller. Aplique a mesma convenção quando um recurso consumir o service de outro.

## Testes

Coloque os testes em `test/`, conforme os padrões de descoberta do Vitest neste projeto:

- `test/**/*.spec.ts` para a suíte executada por `npm test`.
- `test/**/*.e2e-spec.ts` para a suíte executada por `npm run test:e2e`. Agrupe os cenários HTTP de cada recurso em `test/integration/<recurso>.e2e-spec.ts`.
- `test/integration/support/` para a inicialização compartilhada. Quando houver dados de teste reutilizados por várias suítes, agrupe suas factories em `test/factories/`.
