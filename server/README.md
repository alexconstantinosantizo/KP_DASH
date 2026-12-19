# KeepCash API (local-first)

This folder is the planned backend for the existing React/Vite application. The target is a Node.js API with MySQL, developed and tested locally first, then deployed to a compatible Hostinger Node.js plan.

## Scope for the first release

- KeepCash administrator and provider (RK) accounts.
- Venues, events, providers and event assignments.
- Provider submissions containing concessions and products.
- KeepCash review actions: approve or return, with optional observations.
- RK visibility into the resulting review status.

Worker control and payroll are deliberately out of scope.

## Database

The first MySQL schema is in `database/001_initial_schema.sql`. It creates structure only; it does not insert demo or production records. Apply it to a new local MySQL 8.0+ database.

## Environment

Create a local `.env` from the root `.env.example` when the API runtime is added. Never commit database passwords, JWT secrets, or production credentials.

## Development principles

1. Keep the frontend independent of hosting-specific services.
2. Use server-side authentication and enforce roles on every protected API route.
3. Use parameterized SQL and transactions for submission/review operations.
4. Keep demo fixtures separate from migrations; production will start with an empty database.
5. Use the same API and schema locally and on Hostinger, changing only environment variables.

The API implementation and frontend integration are the next development steps; this schema alone is not a running backend.
