<h1 align="center">NestJS · Hexagonal Architecture Base</h1>

<p align="center">
  Template de produção para APIs REST construídas com NestJS seguindo Arquitetura Hexagonal (Ports & Adapters).
  <br />
  Pronto para uso com Docker, Deno Deploy, métricas Prometheus e documentação Swagger.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Deno-2-70FFAF?logo=deno&logoColor=black" alt="Deno" />
  <img src="https://img.shields.io/badge/pnpm-11-F69220?logo=pnpm&logoColor=white" alt="pnpm" />
  <img src="https://img.shields.io/badge/Fastify-5-000000?logo=fastify&logoColor=white" alt="Fastify" />
</p>

---

## Visao geral

Este repositorio e um **template base** para qualquer API REST em Node.js/Deno. Ele foi projetado para ser o ponto de partida ideal, eliminando o boilerplate repetitivo e garantindo que toda nova API ja nasca com:

- Estrutura de pastas padronizada em **Arquitetura Hexagonal**
- **Gerador de modulos** via CLI para scaffolding instantaneo
- **Observabilidade** pronta (health checks + metricas Prometheus)
- **Documentacao** automatica com Swagger/OpenAPI
- **Qualidade de codigo** enforced (ESLint, Prettier, Husky, Commitlint)
- **Container** multi-stage otimizado para producao
- Suporte a **Deno Deploy** com servidor Fastify como adapter

---

## Arquitetura Hexagonal

A arquitetura hexagonal (Ports & Adapters) isola o dominio do negocio de detalhes de infraestrutura. Nenhuma regra de negocio depende de frameworks, bancos de dados ou transportes HTTP.

```
src/modules/<nome-do-modulo>/
├── domain/                     # Nucleo — sem dependencias externas
│   ├── entities/               # Entidades e objetos de valor
│   └── repositories/           # Ports (interfaces/abstracts) de persistencia
│
├── application/                # Casos de uso — orquestra o dominio
│   ├── use-cases/              # Um arquivo por caso de uso
│   └── dtos/                   # Data Transfer Objects de entrada/saida
│
├── infrastructure/             # Adapters — implementacoes concretas
│   ├── repositories/           # Implementacoes dos ports (e.g. Sequelize)
│   ├── models/                 # Modelos ORM (mapeamento banco → objeto)
│   └── mappers/                # Conversao Model ↔ Entity
│
└── presentation/               # Adapter HTTP
    └── controllers/            # Controllers NestJS (entrada da API)
```

### Fluxo de uma requisicao

```
HTTP Request
    │
    ▼
[Controller]          ← Presentation layer (adapter de entrada)
    │  DTO
    ▼
[Use Case]            ← Application layer (regra de negocio)
    │  Entity
    ▼
[Repository Port]     ← Domain layer (interface/contrato)
    │
    ▼
[Repository Impl]     ← Infrastructure layer (adapter de saida)
    │
    ▼
[Database / ORM]
```

A camada de dominio nunca importa nada das camadas externas. Os use-cases dependem apenas de ports (classes abstratas), nunca de implementacoes concretas.

---

## Estrutura do projeto

```
.
├── commands/
│   ├── generate-modules.ts     # CLI: gera scaffolding completo de modulo
│   └── imports.ts              # CLI: regenera barrel files de imports
│
├── src/
│   ├── app.module.ts
│   ├── bootstrap.ts            # Configuracao da aplicacao (Fastify, Swagger, guards...)
│   ├── main.ts                 # Entry point Node.js
│   ├── server.deno.ts          # Entry point Deno Deploy
│   │
│   ├── commons/
│   │   ├── decorators/         # Decorators customizados
│   │   ├── exceptions/         # DomainException e filtros de erro
│   │   └── interceptors/       # Formatacao de resposta e logging
│   │
│   ├── configuration/          # Variaveis de ambiente e config Swagger
│   ├── database/               # DatabaseModule (conexao configuravel)
│   │
│   ├── imports/                # Barrel files auto-gerados (nao edite manualmente)
│   │   ├── controllers.ts
│   │   ├── use-cases.ts
│   │   ├── repositories.ts
│   │   └── ...
│   │
│   └── modules/
│       ├── metrics-and-health/ # Health checks + Prometheus metrics (built-in)
│       └── <seu-modulo>/       # Modulos da sua API
│
├── test/                       # Testes e2e
├── Dockerfile                  # Build multi-stage (builder Node + runtime Deno)
├── docker-compose.yml
└── .env.example
```

---

## Gerando um novo modulo

O projeto possui um **gerador de modulos** que cria toda a estrutura hexagonal com um unico comando:

```bash
pnpm generate:module <nome-do-modulo>
```

**Exemplo:**

```bash
pnpm generate:module user
```

Isso cria automaticamente:

```
src/modules/user/
├── domain/
│   ├── entities/user.entity.ts
│   └── repositories/user.repository.ts      # Port abstrato
├── application/
│   ├── dtos/                                 # (vazio, pronto para uso)
│   └── use-cases/                            # (vazio, pronto para uso)
├── infrastructure/
│   ├── mappers/user.mapper.ts
│   ├── models/user.model.ts
│   └── repositories/user.repository.impl.ts # Adapter concreto
├── presentation/
│   └── controllers/user.controller.ts
└── user.module.ts
```

Apos a criacao, os **barrel files** em `src/imports/` sao regenerados automaticamente e o ESLint e executado no novo modulo.

---

## Primeiros passos

### Pre-requisitos

- Node.js >= 24
- pnpm >= 11
- (Opcional) Deno >= 2.8 para o runtime de producao

### Instalacao

```bash
# 1. Clone o repositorio
git clone https://github.com/Guilherm3vrp/nest-projects-with-hexagonal-architecture.git
cd nest-projects-with-hexagonal-architecture

# 2. Instale as dependencias
pnpm install

# 3. Configure as variaveis de ambiente
cp .env.example .env
```

### Variaveis de ambiente

| Variavel      | Descricao                                                                                  | Padrao       |
| ------------- | ------------------------------------------------------------------------------------------ | ------------ |
| `PORT`        | Porta em que a API vai escutar                                                             | —            |
| `ENVIRONMENT` | Ambiente da aplicacao (`dev`, `test`, `rc`, `prod`, `development`, `production`, etc.)    | —            |
| `LOGGING`     | Habilita o interceptor de logging de requests em modo dev (`true`/`false`)                | `false`      |
| `NODE_ENV`    | Modo Node.js                                                                               | `production` |

---

## Rodando a aplicacao

```bash
# Desenvolvimento (hot-reload)
pnpm start:dev

# Desenvolvimento (sem watch)
pnpm start

# Debug (hot-reload + inspect)
pnpm start:debug

# Producao (Node.js)
pnpm build && pnpm start:prod
```

### Com Docker

```bash
# Build e start
docker compose up --build

# Apenas start (imagem ja construida)
docker compose up
```

O `Dockerfile` usa build multi-stage:

1. **builder** — Node.js 24 Alpine com pnpm: instala dependencias, gera imports e compila TypeScript
2. **runtime** — Deno Alpine: copia apenas o `dist/`, instala dependencias de producao e serve com `deno serve --parallel`

---

## Observabilidade (built-in)

O modulo `metrics-and-health` vem pre-configurado com todos os endpoints de monitoramento.

### Health Checks

| Metodo | Rota              | Descricao                                               |
| ------ | ----------------- | ------------------------------------------------------- |
| GET    | `/health`         | Executa todos os checks; retorna `{ status, info, error }` |
| GET    | `/health/details` | Detalhes do processo: uptime, memoria, CPU, versao Node |

Indicadores registrados:

| Indicador  | O que verifica            |
| ---------- | ------------------------- |
| `database` | Conectividade PostgreSQL  |
| `disk`     | Uso de disco < 80%        |
| `cpu`      | Carga de CPU < 75%        |
| `memory`   | Uso de memoria < 75%      |

### Metricas Prometheus

| Metodo | Rota       | Descricao                          |
| ------ | ---------- | ---------------------------------- |
| GET    | `/metrics` | Metricas em formato Prometheus text |

Metricas registradas:

| Metrica                      | Tipo    | Labels          |
| ---------------------------- | ------- | --------------- |
| `system_memory_used_bytes`   | Gauge   | —               |
| `system_memory_total_bytes`  | Gauge   | —               |
| `health_check_status`        | Gauge   | `check`         |
| `health_check_total`         | Counter | `check, status` |

### Swagger / OpenAPI

Disponivel em `/api` quando `ENVIRONMENT` for diferente de `prod`/`production`.

---

## Qualidade de codigo

### Lint e formatacao

```bash
# ESLint com auto-fix
pnpm lint

# Prettier
pnpm format
```

### Testes

```bash
# Testes unitarios
pnpm test

# Watch mode
pnpm test:watch

# Cobertura
pnpm test:cov

# Testes e2e
pnpm test:e2e
```

### Git hooks (Husky)

| Hook          | Acao                                              |
| ------------- | ------------------------------------------------- |
| `pre-commit`  | `lint-staged` — ESLint + Prettier nos arquivos    |
| `commit-msg`  | `commitlint` — valida o padrao Conventional Commits |
| `pre-push`    | (configuravel)                                    |

### Conventional Commits

Este projeto segue o padrao [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: adiciona endpoint de criacao de usuario
fix: corrige validacao do CPF
docs: atualiza README com instrucoes de deploy
chore: atualiza dependencias
```

---

## Scripts utilitarios

| Comando                  | Descricao                                                    |
| ------------------------ | ------------------------------------------------------------ |
| `pnpm generate:module`   | Gera scaffolding completo de um modulo hexagonal             |
| `pnpm generate:imports`  | Regenera todos os barrel files em `src/imports/`            |

Os barrel files em `src/imports/` sao gerenciados automaticamente. Nao os edite manualmente — use `pnpm generate:imports` apos qualquer alteracao estrutural.

---

## Tecnologias

| Tecnologia                       | Finalidade                                    |
| -------------------------------- | --------------------------------------------- |
| **NestJS 11**                    | Framework principal                           |
| **Fastify 5**                    | HTTP server (adapter de alta performance)     |
| **TypeScript 6**                 | Linguagem                                     |
| **Deno 2**                       | Runtime de producao (deploy)                  |
| **@nestjs/swagger**              | Documentacao OpenAPI automatica               |
| **@nestjs/terminus**             | Health checks                                 |
| **@willsoto/nestjs-prometheus**  | Integracao Prometheus                         |
| **@nestjs/config**               | Gerenciamento de variaveis de ambiente        |
| **class-validator / transformer**| Validacao e transformacao de DTOs             |
| **Husky + lint-staged**          | Git hooks para qualidade                      |
| **Commitlint**                   | Padronizacao de mensagens de commit           |
| **Jest**                         | Testes unitarios e e2e                        |

---

## Licenca

Projeto privado — todos os direitos reservados.
