# Employee Management System (Demo)

Next.js + MongoDB Atlas demo project. Admin manages employees and
tasks; employees log in and update their own task status.

## Run (PowerShell)

```powershell
npm.cmd install
npm.cmd run dev
```

Open http://localhost:3000/login

## Pages

- `/login`, `/signup` — employee signup only works for emails that
  already exist as employee records (created by admin).
- `/admin/dashboard` — live counts + recent employees (admin only)
- `/admin/employees` — employee CRUD + Create Login (admin only)
- `/admin/tasks` — assign/edit/delete tasks (admin)
- `/employee/dashboard` — own profile + task cards + Start/Complete

## Auth

- Passwords: bcrypt hash (`users` collection)
- Session: access JWT 15m + rotating refresh token 7d (HttpOnly)
- First admin is created via setup endpoint with a setup key
  (key removed after setup; endpoint disabled).

## Verify

```powershell
npx.cmd tsc --noEmit
npm.cmd run lint
npm.cmd run build
```

Full project record: `blueprint.txt`.
