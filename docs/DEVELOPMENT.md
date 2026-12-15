# Development

## Scripts

From the repository root:

| Script | What it does |
| --- | --- |
| `npm install` | Installs every workspace. |
| `npm run dev` | API and web dashboard together, through `concurrently`. |
| `npm run dev:server` | API with nodemon. |
| `npm run dev:web` | Vite on port 5173. |
| `npm run build` | Production build of the web app. |
| `npm test` | Shared schema tests and API unit tests. |
| `npm run lint` | ESLint for the workspace. |
| `npm run seed` | Creates the owner, admin, and first technician from environment variables. |
| `npm run seed:owner` | Creates the first owner only. |

Workspace package names are `@omar/web`, `@omar/server`, and `@omar/shared`.

## Conventions

- JavaScript ESM for the API, web app, and shared package.
- Validate request bodies with the Zod schemas in `@omar/shared`. Controllers read `req.validated`, not the raw body, and services assign fields explicitly.
- Throw `ApiError` for expected failures. The error handler hides stack traces in production.
- Add a permission in `packages/shared/permissions` before checking it on a route. Add the same key to the French, Arabic, and English catalogs. The shared test fails if those catalogs drift.
- Do not hardcode operational counts. Empty collections are an empty state.
- Location updates belong on `/tracking/location` and only for the authenticated employee during an open, sharing shift. Do not add a secret ping or accept an employee id from the client body.

## Web

Vite reads `VITE_API_BASE_URL` from the repository root `.env`. The access token lives in memory. Refresh uses the HttpOnly cookie, so the web origin in `WEB_URL` must match the browser origin exactly. The default is `http://localhost:5173`.

## API

`server/src/server.js` checks required environment variables, connects to MongoDB, and listens on `0.0.0.0`. Tests import `createApp()` and do not open a database connection. Run them with:

```bash
npm test -w @omar/server
```

The test setup forces `NODE_ENV=test` and test JWT secrets before the app loads. It does not use the development database.

## Secrets

`.env` and `server/uploads` are gitignored. `.env.example` contains empty secrets on purpose. If a database password is pasted into a chat, ticket, or screenshot, rotate it in Atlas and update only the local `.env`.
