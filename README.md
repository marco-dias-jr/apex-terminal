# Apex Terminal - Sistema de Reservas (Teste técnico Lovel)

Backend: **NestJS · DDD · Prisma (SQLite) · Zod 4 · Vitest** | Frontend: **Next.js 15 (App Router) · Tailwind CSS · Zod 4**

---

## Sumário

- [Arquitetura e Estrutura de Pastas](#arquitetura-e-estrutura-de-pastas)
- [Como Rodar o Projeto](#como-rodar-o-projeto)
- [Variáveis de Ambiente](#variáveis-de-ambiente)
- [Credenciais de Acesso (3 Roles)](#credenciais-de-acesso-3-roles)
- [Como Rodar os Testes](#como-rodar-os-testes)
- [Endpoints da API e Swagger](#endpoints-da-api-e-swagger)
- [Decisões Técnicas e Trade-offs Assumidos](#decisões-técnicas-e-trade-offs-assumidos)
- [O que Faria Diferente com Mais Tempo](#o-que-faria-diferente-com-mais-tempo)

---

## Arquitetura e Estrutura de Pastas

```text
apex-terminal/
├── backend/
│   ├── prisma/
│   │   ├── migrations/20261221000000_init/migration.sql  # Inclui Partial Unique Index
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── core/                        # Either, Entity, AggregateRoot, DomainEvents, DomainError
│   │   ├── infra/                       # Env (Zod 4), PrismaService, JwtAuthGuard, RolesGuard, ZodValidationPipe
│   │   └── modules/
│   │       ├── auth/                    # POST /auth/login, GET /auth/me
│   │       └── reservations/
│   │           ├── domain/reservation/
│   │           │   ├── enterprise/      # Entities (Reservation, Slot, Passenger) + ReservationConfirmedEvent
│   │           │   └── application/     # Use cases (1 arquivo/caso), errors tipados, abstract repositories, subscribers
│   │           ├── infra/database/      # Prisma repositories + mappers (toDomain / toPrisma)
│   │           └── interfaces/http/     # Controllers finos (1/endpoint), Presenters, DTOs (Zod 4)
│   └── test/                            # Repositórios InMemory, factories e testes E2E
└── frontend/
    └── src/
        ├── app/                         # App Router: /login, /reservations, /reservations/new, /reservations/[id]
        │   └── actions/                 # Server Actions com revalidateTag / revalidatePath
        ├── components/                  # Client Components mínimos e Server Components puros
        ├── lib/                         # Auth (cookie HttpOnly + React.cache), API client, Zod 4 schemas
        └── middleware.ts                # Proteção de rotas /reservations/*
```

### Garantias de Isolamento DDD
- `domain/` não importa nada de `@nestjs/*` nem `@prisma/client`.
- Use cases são instanciados via `useFactory` em `ReservationsModule` recebendo as `abstract classes` de repositório como tokens de DI.
- Todos os erros de negócio são retornados de forma funcional via `Either<DomainError, Result>` e traduzidos para status HTTP apenas na borda (`domain-error-to-http.mapper.ts`).
- `Presenters` são separados dos `Mappers` de persistência.

---

## Como Rodar o Projeto

### Pré-requisitos
- **Node.js 20+** (testado em Node `v22.13.1`; leitura de `.env` nativa via `process.loadEnvFile` com fallback automático para Node `< 20.12`)
- **npm 10+**

### 1. Backend (NestJS - porta `3333`)

```bash
cd backend
cp .env.example .env
npm install
npm run db:setup
npm run start:dev
```

> `npm run db:setup` executa `prisma generate`, aplica a migration (incluindo o Partial Unique Index no SQLite) e popula o banco com os usuários das 3 roles, 5 slots do terminal e 12 reservas distribuídas em datas futuras.

- API disponível em: `http://localhost:3333`
- Documentação Swagger: `http://localhost:3333/docs`

### 2. Frontend (Next.js 15 - porta `3000`)

Em outro terminal:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

- Aplicação web disponível em: `http://localhost:3000`

---

## Variáveis de Ambiente

### Backend (`backend/.env`)

| Variável | Obrigatória | Padrão (`.env.example`) | Descrição |
| --- | :---: | --- | --- |
| `DATABASE_URL` | Sim | `file:./dev.db` | Caminho do banco SQLite usado pelo Prisma |
| `JWT_SECRET` | Sim | `apex-terminal-super-secret-jwt-key-change-in-production` | Chave secreta para assinatura JWT (mín. 16 caracteres, validada no boot com Zod 4) |
| `JWT_EXPIRES_IN` | Não | `8h` | Tempo de expiração do access token |
| `PORT` | Não | `3333` | Porta HTTP do servidor NestJS |
| `CORS_ORIGIN` | Não | `http://localhost:3000` | Origens permitidas no CORS (separadas por vírgula) |

### Frontend (`frontend/.env.local`)

| Variável | Obrigatória | Padrão (`.env.example`) | Descrição |
| --- | :---: | --- | --- |
| `API_URL` | Não | `http://localhost:3333` | URL base da API NestJS consumida por Server Components e Server Actions |

---

## Credenciais de Acesso (3 Roles)

O seed cria 3 contas prontas para teste:

| Role | E-mail | Senha | Permissões |
| --- | --- | --- | --- |
| **ADMIN** | `admin@apexterminal.com` | `Apex@Admin2026` | Leitura + criar, confirmar, check-in, concluir e cancelar reservas |
| **AGENT** | `agent@apexterminal.com` | `Apex@Agent2026` | Leitura + criar, confirmar, check-in, concluir e cancelar reservas |
| **VIEWER** | `viewer@apexterminal.com` | `Apex@Viewer2026` | Somente leitura (`GET /reservations`, `GET /reservations/:id`, `GET /slots`) |

---

## Como Rodar os Testes

### Backend (`backend/` - 33 unitários + 5 E2E)

```bash
cd backend

# Executa toda a suíte (33 testes unitários + 5 testes de integração E2E com SQLite real)
npm test

# Apenas testes unitários (entidades, máquina de estados, regras de domínio, use cases e guards)
npm run test:unit

# Apenas testes de integração E2E (Controller -> Zod -> Guards -> UseCase -> Prisma -> SQLite)
npm run test:e2e
```

### Frontend (`frontend/` - 20 testes de componentes, schemas Zod 4, sessão e middleware)

```bash
cd frontend
npm test
```

---

## Endpoints da API e Swagger

Swagger interativo disponível em `http://localhost:3333/docs` com suporte a Bearer Auth.

| Método | Rota | Roles | Descrição |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | Público | Autentica usuário e retorna JWT (`userId`, `role`) |
| `GET` | `/auth/me` | Autenticado | Retorna dados do usuário logado |
| `GET` | `/slots` | Autenticado | Lista slots ativos do terminal (salas VIP, gates, hangares, serviços de solo) |
| `POST` | `/reservations` | `ADMIN`, `AGENT` | Cria reserva com status inicial `PENDING` |
| `GET` | `/reservations` | Autenticado | Lista reservas paginadas (`status`, `date`, `slotId`, `page`, `limit`) |
| `GET` | `/reservations/:id` | Autenticado | Detalhe completo da reserva |
| `PATCH` | `/reservations/:id/confirm` | `ADMIN`, `AGENT` | Confirma reserva (`PENDING → CONFIRMED`) e dispara `ReservationConfirmedEvent` |
| `PATCH` | `/reservations/:id/checkin` | `ADMIN`, `AGENT` | Realiza check-in (`CONFIRMED → CHECKED_IN`) |
| `PATCH` | `/reservations/:id/complete` | `ADMIN`, `AGENT` | Conclui atendimento (`CHECKED_IN → COMPLETED`), libera slot e torna imutável |
| `DELETE` | `/reservations/:id` | `ADMIN`, `AGENT` | Cancela reserva (`PENDING`/`CONFIRMED → CANCELLED`) com >= 4h de antecedência |

---

## Decisões Técnicas e Trade-offs Assumidos

> *Nota de contexto:* Devido a uma pontualidade no recebimento da comunicação do desafio por e-mail, toda a implementação foi concentrada em uma janela de 1 dia, portanto priorizei criar uma arquitetura limpa, rigor nas regras críticas de domínio e pragmatismo em vez de features extras.

### 1. SQLite + Prisma agora vs PostgreSQL em produção
Optei por **SQLite** pela velocidade e leveza no setup local (o avaliador sobe o ambiente completo sem precisar de Docker). Em produção, o banco adequado seria **PostgreSQL** devido à escalabilidade horizontal, isolamento MVCC sob escrita concorrente intensa e recursos operacionais. Vale notar que, mesmo migrando para PostgreSQL, a solução de **Partial Unique Index** continua sendo mais limpa e menos propensa a deadlocks do que locks pessimistas.

### 2. Conflito de Slots, Granularidade de 30 min e Race Condition
- **Granularidade fechada (`:00` e `:30`):** Sem normalização de horário, duas reservas às `10:00` e `10:01` no mesmo recurso não colidiriam em um índice único. Por isso, o frontend oferece um `<select>` de blocos fechados de 30 minutos e o backend valida duplamente (Zod 4 + `Reservation.isValidSlotGranularity`).
- **Prevenção de `PENDING` natimorta:** Na criação (`POST /reservations`), verifico se já existe reserva ativa (`CONFIRMED` ou `CHECKED_IN`) naquele slot/horário. Múltiplas `PENDING` ainda podem coexistir como fila de solicitação até uma ser confirmada.
- **Defesa em duas camadas contra Race Condition:**
  1. **Use Case (`existsActiveBySlotAndDate`):** mantém a regra explícita no domínio e testável unitariamente com `InMemoryReservationRepository`.
  2. **Banco de Dados (`Partial Unique Index`):** na migration SQL (`reservations_active_slot_unique`), apliquei:
     ```sql
     CREATE UNIQUE INDEX "reservations_active_slot_unique"
     ON "reservations"("slot_id", "scheduled_at")
     WHERE "status" IN ('CONFIRMED', 'CHECKED_IN');
     ```
     O filtro `IN ('CONFIRMED', 'CHECKED_IN')` é essencial: se filtrasse apenas `CONFIRMED`, no instante do check-in o registro sairia do índice e liberaria o recurso enquanto o passageiro ainda está utilizando o local. Ao transitar para `COMPLETED` ou `CANCELLED`, o índice libera automaticamente o slot. Se duas confirmações simultâneas passarem pelo `if` do use case, o banco rejeita a segunda com `P2002`, o repositório traduz para `SlotNotAvailableError` (`409 Conflict`) e limpa os eventos pendentes via `DomainEvents.clearAggregate()` para evitar disparo de evento fantasma.

### 3. Permissões da Role `VIEWER` e Defense in Depth
Normalmente em sistemas comerciais reais de reserva (em um sistema de PetShop, por exemplo, onde já trabalhei) um perfil solicitante pode criar reservas em `PENDING` enquanto operadores ou fluxos de aprovação de pagamento avançam o estado para `CONFIRMED`. Neste desafio, para respeitar estritamente a semântica da role **`VIEWER`** (e o comportamento esperado na tela de detalhes do enunciado), `VIEWER` foi modelado como **estritamente somente leitura**. A autorização é aplicada em duas camadas: `JwtAuthGuard` + `RolesGuard` registrados como `APP_GUARD` globais no NestJS (fail-closed) e checagem explícita de `actorRole` nos Use Cases (testável unitariamente sem HTTP).

### 4. Exposição de `PATCH /reservations/:id/complete`
Embora a tabela de endpoints mínimos não listasse o endpoint de conclusão, achei melhor expor essa rota pra fechar 100% da máquina de estados, `PENDING → CONFIRMED → CHECKED_IN → COMPLETED`, permitindo testar via API e UI tanto a liberação do slot quanto a imutabilidade de reservas `COMPLETED`.

### 5. Frontend Next.js 15: Cookie `HttpOnly`, Paginação Clássica e Cache
- **Cookie `HttpOnly` + `SameSite=Lax` ao invés de `localStorage`:** O `middleware.ts` do Next.js roda no servidor e não enxerga `localStorage`. Além disso, `HttpOnly` mitiga exfiltração de JWT via XSS e permite que Server Components façam `fetch` autenticado diretamente ao backend sem expor o token ao bundle do cliente.
- **Paginação clássica ao invés de scroll infinito:** Geralmente em operações de terminal, agentes precisam cruzar filtros por data/status, pular para páginas específicas e compartilhar links filtrados (já vivi um pouco disso quando trabalhei na empresa Decolar). A paginação via `searchParams` casa nativamente com Server Components e mantém URLs determinísticas e compartilháveis.
- **Server vs Client Components e Cache:** Listagem, cabeçalho, badges e página de detalhes são **Server Components**; apenas ilhas interativas pontuais (formulários, filtros e paginação de URL, botão de logout com `useFormStatus` e barra de ações com modal de confirmação) usam `"use client"`, todas com bloqueio estrito de interação (`fieldset disabled` / `useTransition`) durante operações assíncronas.
  Utilizei `React.cache()` para deduplicar `getSession()` e `fetchReservationById()` (entre `generateMetadata` e `Page`) no mesmo render pass, e `revalidateTag` / `revalidatePath` nas Server Actions após cada mutação.

---

## O que Faria Diferente com Mais Tempo

1. **PostgreSQL + Observabilidade:** Migrar persistência para PostgreSQL com `docker-compose`, métricas/traces OpenTelemetry e logs estruturados correlacionados por `requestId`.
2. **Handler Reativo em `ReservationConfirmedEvent`:** Além de logar o evento, adicionar um subscriber que notifique ou cancele automaticamente outras reservas `PENDING` concorrentes no mesmo `(slotId, scheduledAt)` assim que uma reserva for confirmada.
3. **TTL / Job de Expiração para Reservas `PENDING`:** Embora `PENDING` não trave o slot no modelo atual, um job agendado para expirar solicitações `PENDING` abandonadas manteria a fila operacional limpa.
4. **Segurança:** Refresh token com rotação/revogação, trilha de auditoria (`confirmedById`, `checkedInById`, `cancelledById`) e testes E2E de interface com Playwright.
