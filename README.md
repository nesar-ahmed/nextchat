# NextChat

A realtime chat application built as a Turborepo monorepo with a NestJS API and a Next.js front
end. Register or sign in, update your profile, chat in the main room, or start a private
conversation with another person.

The API uses JWT authentication, TypeORM migrations, SQLite, Swagger, validated DTOs and seeded
demo data. The web client is built with the Next.js App Router, React and Tailwind CSS.

The application currently contains roughly **5,100 lines** of hand-written code across the API and
web app, excluding dependencies, generated files and build output.

## Features

- JWT registration and login with a global authentication guard and `@Public()` routes
- User profiles with display name, bio, location and a backend-hosted default avatar
- Default avatar SVG served by the API — no external avatar URLs are stored
- Main chat room plus private one-to-one conversations
- Conversation sidebar with search, previews, timestamps and unread badges
- Message pagination, typing indicators and live conversation updates
- Persisted messages with a live online connection count
- TypeORM migrations and idempotent demo seed data
- Swagger UI and an OpenAPI JSON document
- `.env` / `.env.local` configuration with matching `.env.example` templates

## Stack

- **Backend:** NestJS, TypeORM, SQLite (`better-sqlite3`), JWT/Passport, class-validator, Swagger,
  Socket.IO
- **Frontend:** Next.js App Router, React, Tailwind CSS, Socket.IO client
- **Shared:** typed contracts in `packages/shared`
- **Tooling:** Turborepo, TypeScript, Vitest, Prettier

## Project structure

```text
nextchat/
├── apps/
│   ├── api/
│   │   ├── public/
│   │   │   └── avatars/default.svg       # Default avatar served at /assets/avatars/default.svg
│   │   ├── src/
│   │   │   ├── auth/
│   │   │   │   ├── dto/                  # Login, register and auth response DTOs
│   │   │   │   ├── guards/               # Global JWT auth guard
│   │   │   │   ├── interfaces/           # JWT payload contract
│   │   │   │   ├── strategies/           # Passport JWT strategy
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── auth.module.ts
│   │   │   │   ├── auth.service.ts
│   │   │   │   └── auth.service.spec.ts
│   │   │   ├── chat/
│   │   │   │   ├── constants/            # Main chat room id and title
│   │   │   │   ├── dto/                  # Message, conversation and query DTOs
│   │   │   │   ├── entities/             # Conversation, participant and message entities
│   │   │   │   ├── interfaces/           # Socket and emitter contracts
│   │   │   │   ├── chat.controller.ts
│   │   │   │   ├── chat.gateway.ts
│   │   │   │   ├── chat.module.ts
│   │   │   │   ├── chat.realtime.ts
│   │   │   │   ├── chat.service.ts
│   │   │   │   ├── conversations.controller.ts
│   │   │   │   ├── conversations.service.ts
│   │   │   │   └── conversations.service.spec.ts
│   │   │   ├── common/
│   │   │   │   ├── decorators/           # @CurrentUser and @Public
│   │   │   │   └── interfaces/           # Authenticated request contract
│   │   │   ├── config/
│   │   │   │   ├── configuration.ts
│   │   │   │   ├── index.ts
│   │   │   │   ├── load-env.ts           # Loads .env for standalone scripts
│   │   │   │   └── swagger.config.ts
│   │   │   ├── database/
│   │   │   │   ├── migrations/           # TypeORM schema migrations
│   │   │   │   ├── seeds/                # Seed runner and demo data
│   │   │   │   ├── data-source.ts
│   │   │   │   ├── database.config.ts
│   │   │   │   ├── database.module.ts
│   │   │   │   └── migrate.ts
│   │   │   ├── users/
│   │   │   │   ├── constants/            # Default avatar filename
│   │   │   │   ├── dto/                  # Profile update and response DTOs
│   │   │   │   ├── entities/             # User entity
│   │   │   │   ├── interfaces/           # User creation contract
│   │   │   │   ├── users.controller.ts
│   │   │   │   ├── users.module.ts
│   │   │   │   └── users.service.ts
│   │   │   ├── app.module.ts
│   │   │   ├── app.setup.ts
│   │   │   └── main.ts
│   │   ├── test/app.e2e-spec.ts
│   │   ├── .env.example
│   │   ├── nest-cli.json
│   │   ├── package.json
│   │   ├── tsconfig*.json
│   │   └── vitest.config.ts
│   └── web/
│       ├── app/
│       │   ├── login/page.tsx
│       │   ├── globals.css
│       │   ├── layout.tsx
│       │   └── page.tsx
│       ├── components/                   # Chat, conversation list, dialog, avatar, messages
│       ├── lib/                          # API client, socket client, utilities
│       ├── .env.example
│       ├── .gitignore
│       ├── next.config.ts
│       ├── postcss.config.js
│       ├── tailwind.config.ts
│       ├── package.json
│       └── tsconfig.json
├── packages/
│   └── shared/
│       ├── src/index.ts                  # Shared API and Socket.IO types
│       ├── package.json
│       └── tsconfig.json
├── scripts/
│   ├── check-node.mjs                    # Node 22 and SQLite preflight check
│   └── with-node22.sh                    # Activates Node 22 for npm scripts
├── .gitignore
├── .node-version
├── .npmrc                                # Enforces the Node.js engine
├── .nvmrc
├── LICENSE
├── README.md
├── package.json
├── tsconfig.base.json
└── turbo.json
```

Feature modules live directly under `apps/api/src`, each keeping its `dto/`, `entities/`,
`interfaces/` and related concerns close to the module. Database configuration, migrations and
seeds live in `apps/api/src/database`.

## Getting started

Requirements: Node.js **22.x** (other major versions are not supported).

The repository includes `.nvmrc` and `.node-version` set to `22`, and `.npmrc` enables strict engine
checking. Installing with Node 23 or newer will be rejected.

When `nvm` is available, most npm scripts — `dev`, `build`, `start`, `test`, `typecheck` and the
database commands — automatically activate Node 22 before running. You can still switch manually:

If you use nvm:

```bash
nvm use
```

Then install dependencies:

```bash
npm install

# Optional: copy env files if they are missing
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

# Create the database schema
npm run db:migrate

# Insert demo users and messages into apps/api/nextchat.sqlite
npm run db:seed

# Run the API on port 4000 and the web app on port 3000
npm run dev
```

Open <http://localhost:3000> and sign in with a demo account:

| Email                   | Password      |
| ----------------------- | ------------- |
| `ada@example.com`       | `password123` |
| `grace@example.com`     | `password123` |
| `alan@example.com`      | `password123` |
| `katherine@example.com` | `password123` |

Each seeded account has a bio, location and the backend default avatar. You can also create your
own account from the sign-up tab.

- Web: <http://localhost:3000>
- Swagger UI: <http://localhost:4000/api/docs>
- OpenAPI JSON: <http://localhost:4000/api/docs-json>
- API base: `http://localhost:4000/api`
- Default avatar: <http://localhost:4000/assets/avatars/default.svg>

## Scripts

| Command              | Description                             |
| -------------------- | --------------------------------------- |
| `npm run dev`        | Run API + web in watch mode             |
| `npm run build`      | Build all workspaces                    |
| `npm run start`      | Start the built workspaces              |
| `npm run test`       | Run API unit + e2e tests (Vitest)       |
| `npm run typecheck`  | Type-check all workspaces               |
| `npm run db:migrate` | Run pending database migrations         |
| `npm run db:seed`    | Insert demo users/messages (idempotent) |
| `npm run db:rebuild` | Rebuild the SQLite native module        |
| `npm run format`     | Format with Prettier                    |
| `npm run clean`      | Remove build output                     |

## Database

The API uses TypeORM migrations instead of schema synchronization. The default database is
`apps/api/nextchat.sqlite`.

- `npm run db:migrate` applies pending migrations.
- `npm run db:seed` inserts or updates demo profiles and initial messages.
- On a fresh database, run `db:migrate` before `db:seed` or `npm run dev`.
- In-memory test databases apply migrations automatically.
- Set `DATABASE_PATH` to use another SQLite file; `:memory:` is supported for tests.

### SQLite native module

`better-sqlite3` is a native module, so it must be built for the Node.js version that runs the API.
The project requires Node.js 22.x. The npm scripts for the app and database commands try to activate
Node 22 automatically through nvm or fnm before running.

If you see an error like `NODE_MODULE_VERSION` or `was compiled against a different Node.js version`:

```bash
nvm use
npm install
npm run db:rebuild
```

`npm run db:rebuild` rebuilds `better-sqlite3` for the active Node.js version. Running the API under
Node 26 when the module was built for Node 22 is the most common cause of this error.

## API overview

All routes are prefixed with `/api`. Authenticated routes expect `Authorization: Bearer <token>`.

| Method | Route                              | Description                          |
| ------ | ---------------------------------- | ------------------------------------ |
| POST   | `/auth/register`                   | Create an account and return a JWT   |
| POST   | `/auth/login`                      | Sign in with email or username       |
| GET    | `/auth/me`                         | Get the authenticated user           |
| GET    | `/users/me`                        | Get the authenticated user profile   |
| PATCH  | `/users/me`                        | Update display name, bio or location |
| GET    | `/users/:id`                       | Get a public profile by user id      |
| GET    | `/users/search`                    | Search people to start a chat        |
| GET    | `/chat/conversations`              | List main and private conversations  |
| POST   | `/chat/conversations/direct`       | Open a private conversation          |
| GET    | `/chat/conversations/:id/messages` | Get conversation messages            |
| POST   | `/chat/conversations/:id/messages` | Send a message to a conversation     |
| POST   | `/chat/conversations/:id/read`     | Mark a conversation as read          |
| GET    | `/chat/messages`                   | Get recent main-room messages        |
| POST   | `/chat/messages`                   | Send a message to the main room      |

Profile responses include `id`, `email`, `username`, `displayName`, `avatar`, `bio`, `location`
and `createdAt`. `avatar` is a filename such as `default.svg`; the API serves the file from
`/assets/avatars/`. `email` and `username` are not editable through the profile endpoint.

### Socket.IO

Namespace: `/chat`. Pass the JWT in the handshake: `io('/chat', { auth: { token } })`.

| Direction       | Event                  | Payload                                           |
| --------------- | ---------------------- | ------------------------------------------------- |
| client → server | `chat:send`            | `string`, ack `{ ok, message }`                   |
| client → server | `conversation:send`    | `{ conversationId, content }`, ack                |
| client → server | `conversation:read`    | `conversationId`                                  |
| client → server | `conversation:typing`  | `{ conversationId, typing }`                      |
| server → client | `chat:message`         | `ChatMessage`                                     |
| server → client | `conversation:message` | `ChatMessage`                                     |
| server → client | `conversation:updated` | `ConversationSummary`                             |
| server → client | `conversation:typing`  | `{ conversationId, userId, displayName, typing }` |
| server → client | `online:count`         | `number`                                          |
| server → client | `chat:error`           | `{ message: string }`                             |

## Environment

The API loads `apps/api/.env` automatically, including for the standalone seed and migration
scripts. It uses the same keys as `apps/api/.env.example`.

```dotenv
PORT=4000
CORS_ORIGIN=http://localhost:3000
JWT_SECRET=change-me-in-production
JWT_EXPIRES_IN=7d
DATABASE_PATH=nextchat.sqlite
```

The web app loads `apps/web/.env.local` automatically. It uses the same key as
`apps/web/.env.example`, so the example can be copied as-is.

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:4000
```

`apps/api/.env` and `apps/web/.env.local` are ignored by Git; the `.env.example` files are kept as
templates. Build output such as `.next/`, `dist/`, `out/`, `build/` and `*.tsbuildinfo` is also
ignored.

## Tests

```bash
npm run test
```

Covered:

- Auth service unit tests: password hashing, duplicate accounts, login and invalid passwords
- Conversations service tests: direct conversation creation/reuse, message persistence, unread
  counts, pagination, access control and conversation filtering
- API e2e tests: register/login/me, profile read/update/validation, protected routes, direct
  conversations, conversation access, message persistence and input validation
- E2E tests use an in-memory SQLite database and apply migrations automatically

## License

MIT © 2026 Nesar Ahmed. See [LICENSE](./LICENSE).

## Next steps

The current foundation is ready for:

- group conversations and conversation roles
- richer presence and read receipts
- file and image attachments
- custom avatar uploads
- Redis for multi-instance realtime and caching
- PostgreSQL instead of SQLite by swapping the TypeORM driver
