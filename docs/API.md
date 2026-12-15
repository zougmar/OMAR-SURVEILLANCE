# API

Base URL: `http://localhost:5000/api/v1`

Successful JSON:

```json
{ "success": true, "message": "OK", "data": {}, "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } }
```

`meta` is present on paginated lists. Errors:

```json
{ "success": false, "message": "Validation failed", "code": "VALIDATION_ERROR", "errors": [{ "path": "email", "message": "email.invalid" }] }
```

Common codes: `VALIDATION_ERROR`, `UNAUTHORIZED`, `INVALID_CREDENTIALS`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `INVALID_TOKEN`, `TOKEN_REUSE`, `ACCOUNT_INACTIVE`, `FILE_TOO_LARGE`, `INVALID_FILE_TYPE`, `INTERNAL_ERROR`.

Clients translate `code` and validation messages. Unknown records that the caller cannot access return `404`, so the API does not reveal that another employee’s record exists.

## Authentication

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | No | Process status. Database is `connected` or `disconnected`. |
| POST | `/auth/login` | No | Email and password. Sets the refresh cookie. Mobile clients also receive `refreshToken`. |
| POST | `/auth/logout` | Cookie or body token | Revokes the refresh session. |
| POST | `/auth/refresh` | Cookie or `{ "refreshToken" }` | Rotates the refresh token and returns a new access token. |
| POST | `/auth/forgot-password` | No | Always returns the same acceptance message. |
| POST | `/auth/reset-password` | No | `{ "token", "password" }` |
| GET | `/auth/me` | Bearer | Current user and linked employee profile. |

Login, refresh, forgot-password, and reset-password are limited to 10 requests per 15 minutes per IP. The rest of the API allows 300 requests per 15 minutes.

## Application routes

All routes below require a bearer token.

| Method | Path | Permission |
| --- | --- | --- |
| PATCH | `/users/me` | Signed-in user. Body: `{ "preferredLanguage": "fr" \| "ar" \| "en" }` |
| PATCH | `/users/me/password` | Signed-in user. Rotates sessions and returns a new access token. |
| GET | `/dashboard/overview?date=YYYY-MM-DD` | `view:dashboard` |
| GET | `/dashboard/home?date=YYYY-MM-DD` | `view:dashboard` |
| GET | `/dashboard/calendar?month=YYYY-MM` | Owner. Counts of tasks due and attendance for each day. |
| GET | `/dashboard/calendar/day?date=YYYY-MM-DD` | Owner. Tasks due that day and each employee's attendance status. |
| GET, POST | `/employees` | Directory read, or `manage:employees` to create |
| GET | `/employees/:id` | Same visibility as the directory, scoped |
| GET, POST | `/teams` | `view:teams` or `manage:teams` |
| PATCH | `/teams/:id` | `manage:teams`. Updates the name, description, responsable, and members. |
| GET, POST, PATCH | `/projects` and `/projects/:id` | View or manage, scoped |
| GET, POST | `/tasks` and `/tasks/:id` | Assigned tasks, or `assign:tasks` to create one with assignees |
| PATCH | `/tasks/:id` | Status for people who can update the task. With `assign:tasks`, also title, description, project, assignees, due date, and priority. |
| POST | `/tasks/:id/work-updates` | `submit:work_updates`. JSON notes, or multipart field `image` plus `notes`. |
| POST | `/attendance/check-in` | `attendance:check` |
| POST | `/attendance/check-out` | `attendance:check` |
| GET | `/attendance/today` | Own attendance |
| GET | `/attendance/me` | Own history |
| POST | `/tracking/check-in` | `attendance:check`. Body: `{ "localDate", "permission": "granted" \| "denied" \| "unavailable", "location": { "lat", "lng", "accuracy" } \| null, "checkInCode": "OMAR1:..." }`. `checkInCode` is optional and must be a site QR issued by the API. |
| POST | `/projects/:id/check-in-code` | Manage projects. Returns the QR payload for that site. |
| POST | `/tracking/check-out` | `attendance:check`. Same body as attendance check-out. Stops sharing. |
| POST | `/tracking/location` | `attendance:check`. Body uses the token’s employee, never a client employee id: `{ "latitude", "longitude", "accuracy", "speed", "heading", "recordedAt", "source" }`. Requires an open sharing shift. Limited to 40 requests per minute per user. |
| GET | `/tracking/live` | `view:live_tracking`. Scoped employees, last known points, and summary counts. |
| GET | `/tracking/status` | Own shift and GPS status. |
| GET | `/tracking/employees/:employeeId/location` | Own record, or a person inside the caller’s live-tracking scope. Others receive 404. |
| GET | `/tracking/employees/:employeeId/history` | Paginated stored points. Same visibility as the latest location. History items are not current positions. |
| GET | `/notifications` | Own notifications |
| PATCH | `/notifications/:id/read` | Own notification |
| POST | `/reports` | `submit:daily_reports` |
| GET | `/reports/today` | `submit:daily_reports` |
| GET | `/files/:key` | Caller must be allowed to view the related task |

Check-in and check-out body:

```json
{ "localDate": "2026-12-15", "location": { "lat": 33.57, "lng": -7.58, "accuracy": 12 } }
```

`location` may be `null`. `localDate` must be yesterday, today, or tomorrow relative to the server’s local calendar. That window absorbs a timezone difference. It does not accept an arbitrary historical date.

Work images are JPEG, PNG, or WebP, up to 5 MB. Files are stored on the API machine under `server/uploads` and are not served as a public directory.

## Socket.IO

Connect to the API origin with `auth.token` set to the access token. Server events:

- `attendance:updated`
- `employee:attendance:updated`
- `employee:location:update`
- `employee:tracking:started`
- `employee:tracking:stopped`
- `task:updated`
- `project:updated`
- `notification:new`
- `work:update`

A client may emit `room:join` with `{ "type": "project" | "team" | "user", "id": "<ObjectId>" }`. The acknowledgement is `{ "ok": true }` or `{ "ok": false, "code": "FORBIDDEN" }`. Emitting a privileged event name returns `error:forbidden`.
