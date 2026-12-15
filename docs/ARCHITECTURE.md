# Architecture

OMAR SURVEILLANCE is an npm workspace:

- `apps/web` is the React dashboard.
- `server` is the Express API and Socket.IO server.
- `packages/shared` holds roles, permissions, Zod schemas, API path constants, and translations.

## Data flow

The browser calls `http://localhost:5000/api/v1`. It sends a short-lived JWT access token in `Authorization: Bearer`. The web app keeps that token in memory and stores the refresh token in an HttpOnly cookie.

List screens call authenticated collection endpoints. Dashboard numbers are counts from MongoDB for the signed-in user’s scope. An empty database returns zeros and empty lists. The interface labels company, team, and personal scopes so a technician’s own attendance is not presented as a company total.

## Authentication

1. `POST /auth/login` checks the email and bcrypt hash. The error is the same when the email or the password is wrong.
2. The API stores only a SHA-256 hash of the refresh token in `RefreshSession`.
3. `POST /auth/refresh` rotates that session. Reuse of a revoked token revokes the user’s remaining sessions.
4. Access tokens carry `sub` and `typ: access`. The role used for authorization is read from the database, not trusted from the client.
5. Passwords, password hashes, refresh tokens, and reset hashes are removed from response objects.

Forgot-password always answers with the same success message. Delivery uses SMTP only when it is configured.

## Authorization

`packages/shared/permissions` maps each role to permissions. `authorize()` on the server is the security boundary. The web sidebar hides unavailable destinations, but a hidden screen is not protection. Employee contact details are returned for the signed-in person, administrators, and members of the same team. A task assignee who is outside that scope receives only a public name and job title.

Company-wide access belongs to `OWNER` and `ADMIN`. Managers and team leaders see projects and people linked through the teams they lead or belong to. Technicians see their own profile, their assigned tasks, and projects linked to their team or tasks.

## Realtime

Socket.IO accepts only a verified access token. On connect, the server joins `user:{id}`, `role:{role}`, and the project rooms that the scope allows. Clients may ask to join a project, team, or their own user room. The server checks the record and the role before joining. Clients cannot publish `attendance:updated`, `employee:location:update`, `employee:tracking:started`, `employee:tracking:stopped`, `employee:attendance:updated`, `task:updated`, `project:updated`, `notification:new`, or `work:update`. The server emits those events. Attendance events go to the employee, the owner, the admin role rooms, and the team leader. They are not broadcast to every teammate.

## Location boundary

Periodic coordinates are accepted only for the signed-in employee during an open check-in, and only after that employee starts shift sharing. The employee id comes from the access token. Checkout rejects later points. Live map access requires `view:live_tracking` plus the existing company or team scope. A technician can read only their own status and history. Socket location events go to that employee, owner and admin role rooms, and managers or team leaders who can already see that employee. They are not sent to every technician.

Points older than the configured freshness window are returned with `live: false`. Records older than the retention window are deleted.

## Shared package

`@omar/shared` is plain ESM. The web bundler and the API import it directly. Translation keys live in `locales/fr.js`, `locales/ar.js`, and `locales/en.js`. Missing keys fall back to French.
