# OMAR SURVEILLANCE

Workforce, project, attendance, and field-operations platform for a technical services company. The web dashboard and API live in one npm workspace and share the same contracts.

## Stack

- Web: React, Vite, Tailwind CSS, React Router, Axios, TanStack Query, React Hook Form, Zod, Recharts, Lucide, Socket.IO client
- API: Node.js, Express, MongoDB, Mongoose, JWT, bcrypt, Zod, Socket.IO, Helmet, CORS, rate limiting
- Shared: `@omar/shared` roles, permissions, Zod schemas, and French, Arabic, and English catalogs

French is the default language. Arabic switches the web document to right-to-left.

## Installation

```bash
npm install
```

Copy the environment template and fill in real values. Do not commit `.env`.

```bash
copy .env.example .env
```

On macOS or Linux, use `cp .env.example .env`.

Generate two different secrets of at least 32 characters:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Put the results in `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.

Set `MONGODB_URI` to your MongoDB Atlas connection string. In Atlas, allow this computer’s IP address, or `0.0.0.0/0` only for a private development cluster.

Create the first accounts after the database is reachable:

```bash
npm run seed
```

That creates the owner, one admin, and the first technician when their variables are set. `npm run seed:owner` creates only the owner. Each password needs at least 8 characters, one letter, and one number. Running the command again does not duplicate an existing owner, or an account that already uses the same email.

Owner variables: `OWNER_EMAIL`, `OWNER_PASSWORD`, `OWNER_FIRST_NAME`, `OWNER_LAST_NAME`, `OWNER_PHONE`. Admin uses the `ADMIN_` prefix and the first technician uses the `EMPLOYEE_` prefix, with the same suffixes. `JOB_TITLE` is optional for each.

Password reset email is optional. Until `SMTP_HOST` and `SMTP_FROM` are set, the API still accepts reset requests and, in development only, prints the reset link in the server log. It never returns that link in the API response.

## Run the applications

```bash
npm run dev
```

That starts the API on port 5000 and the web dashboard on port 5173.

```bash
npm run dev:server
npm run dev:web
```

The API listens on `0.0.0.0` so another computer on the same network can reach it.

## Shift location

Location is collected only after a successful check-in and a granted browser permission. It stops when the employee checks out. The page shows that sharing is on. The browser can pause updates when the tab is in the background.

A fix older than `LOCATION_STALE_MS` (default 90 seconds) is shown as last known, not as the current position. Stored points older than `LOCATION_RETENTION_DAYS` (default 90 days) are deleted. There is no secret ping and no tracking before check-in. Denying permission still records attendance and tells authorized managers that GPS is unavailable.

The web map at `/dashboard/live-tracking` uses Leaflet and OpenStreetMap. Owner, admin, manager, and team leader see people inside their scope. A technician sees only their own status.

## Deploy the dashboard on Vercel

Vercel serves the web dashboard. The API stays on a server that keeps running: it uses Socket.IO, stores uploaded photos on disk, and sets the refresh cookie. Those do not run as a Vercel function.

The Vercel project root is this repository. `vercel.json` installs the workspace, runs `npm run build`, and publishes `apps/web/dist`. Routes such as `/tasks` fall back to the dashboard.

Before the production build, set `VITE_API_BASE_URL` on the Vercel project to the public API address, including `/api/v1`. On the API, set `WEB_URL` to the Vercel site origin, for example `https://your-app.vercel.app`. The refresh cookie is `SameSite=lax`, so the dashboard and the API have to be on the same site or the browser drops the cookie after a reload.

`.env` is not uploaded.

## Build and checks

```bash
npm run build
npm test
npm run lint
```

`npm run build` builds the web dashboard. The API is started with `npm run dev:server` or `npm run start -w @omar/server`.

## Brand

The mark is a CCTV camera above a maintenance wrench. Navy `#101B35` and electric blue `#2563EB` are the only logo colors.

- `apps/web/public/brand/logo.svg` — primary symbol and wordmark, for light backgrounds
- `apps/web/public/brand/logo-white.svg` — white lockup, for the navy sidebar and loading screen
- `apps/web/public/brand/logo-dark.svg` — navy lockup, for light backgrounds
- `apps/web/public/brand/logo-icon.svg` — symbol only
- `apps/web/public/favicon.svg` — browser icon

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API](docs/API.md)
- [Database](docs/DATABASE.md)
- [Development](docs/DEVELOPMENT.md)
