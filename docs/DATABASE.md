# Database

MongoDB is accessed with Mongoose. The connection string comes from `MONGODB_URI`. Indexes are created automatically outside production. In production, create them with a deliberate migration or by temporarily enabling `autoIndex` during deployment.

One person has one `Employee` document and one `User` document. `User.employee` and `Employee.user` point at each other. The employee record holds the work profile. The user record holds the login, role, language, and password hash. They are created together. A failed user insert deletes the employee that was just inserted.

## Models

### User

`employee`, `email`, `passwordHash`, `role`, `isActive`, `preferredLanguage`, `lastLogin`, `passwordResetTokenHash`, `passwordResetExpires`.

`passwordHash` and the reset fields are excluded from normal queries. Email and employee are unique.

### RefreshSession

`user`, `tokenHash`, `expiresAt`, `revokedAt`, `replacedBy`, `userAgent`, `ip`.

`tokenHash` is unique. `expiresAt` is a TTL index. The raw refresh token is never stored.

### Employee

`employeeCode`, `firstName`, `lastName`, `phone`, `email`, `jobTitle`, `team`, `employmentStatus` (`active`, `inactive`, `on_leave`, `terminated`), `profileImage`, `hireDate`, `user`.

`employeeCode` and `email` are unique. `user` is a sparse unique index.

### Team

`name`, `description`, `leader`, `members`, `isActive`.

Leader and members reference employees. Moving someone onto a team clears that person from another team’s member list and leader field.

### Client

`name`, `phone`, `email`. A project may reference a client created from `clientName`.

### Project

`projectCode`, `title`, `description`, `client`, `address.line`, `address.city`, `coordinates.lat`, `coordinates.lng`, `serviceType`, `assignedTeam`, `startDate`, `expectedEndDate`, `status`, `progress`, `createdBy`.

`projectCode` is unique. Status is indexed. Progress is recalculated from non-cancelled tasks when tasks change.

Service types: `cctv`, `security_systems`, `networking`, `maintenance`, `other`.

Statuses: `draft`, `planned`, `in_progress`, `on_hold`, `completed`, `cancelled`.

### Task

`title`, `description`, `project`, `assignedEmployees`, `priority`, `status`, `dueDate`, `completionNotes`, `createdBy`.

Indexes: project, assigned employees plus status, due date.

Priorities: `low`, `medium`, `high`, `urgent`. Statuses: `todo`, `in_progress`, `blocked`, `completed`, `cancelled`.

### Attendance

`employee`, `localDate`, `checkInAt`, `checkOutAt`, `checkInLocation`, `checkOutLocation`, `status`, `locationSharingActive`.

`employee` plus `localDate` is unique, so a person has one shift record per local date. Coordinates are optional and are written only from the check-in or check-out request.

### WorkUpdate

`task`, `project`, `author`, `employee`, `notes`, `image.key`, `image.mimeType`, `image.size`.

### DailyReport

`author`, `employee`, `team`, `localDate`, `summary`, `blockers`. Unique per employee and date. A second submit updates the same day.

### Notification

`recipient`, `type`, `titleKey`, `bodyKey`, `params`, `data`, `readAt`. Recipients can read only their own rows.

### Activity

`type`, `actor`, `messageKey`, `params`, timestamps. The dashboard renders `messageKey` through the shared catalogs. Parameters are names or titles already visible to that scope, not passwords or tokens.

### Counter

`_id` is `employee` or `project`. `seq` produces `EMP-0001` and `PRJ-0001`.

## Relationships

```text
User 1──1 Employee
Employee *──1 Team
Team 1──* Employee (members)
Project *──1 Client
Project *──1 Team
Task *──1 Project
Task *──* Employee
Attendance *──1 Employee
WorkUpdate *──1 Task
DailyReport *──1 Employee
Notification *──1 User
RefreshSession *──1 User
```

Owners and administrators are also employees, so there is no second identity collection for administrators.
