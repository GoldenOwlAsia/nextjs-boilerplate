# Project

What this product is and which parts it has. Read it before you plan a change, and update it in the
same pull request that makes it untrue.

## What it is

`nextjs-boilerplate`: a starting point for Next.js products. It has no real users or business rules.
**When you start a product from it, replace this section** with who uses the product, what they
accomplish and the terms the business uses, and update `src/shared/constants/site.ts`.

## Modules

| Module                                | Business concept                      |
| ------------------------------------- | ------------------------------------- |
| [trip](../src/modules/trip/README.md) | Example domain. A trip customers book |

## Features

| Feature                                              | Route    | What the user does             |
| ---------------------------------------------------- | -------- | ------------------------------ |
| [trip-search](../src/features/trip-search/README.md) | `/trips` | Example. Find and create trips |

## External systems

| System      | Used for                   | Configured by                                 |
| ----------- | -------------------------- | --------------------------------------------- |
| Backend API | All business data          | `API_BASE_URL`, reached through the BFF proxy |
| Sentry      | Error reporting and traces | `NEXT_PUBLIC_SENTRY_DSN`; off when empty      |

## Decisions

Newest first. Add a row when you choose between real alternatives, so nobody reopens the question
without new facts.

| Date       | Decision                                        | Why                                                                    |
| ---------- | ----------------------------------------------- | ---------------------------------------------------------------------- |
| 2026-12-24 | Conventions are lint rules, not only text       | Several people and agents work here; text alone gives several styles   |
| 2026-12-24 | The proxy refuses cross-origin writes           | It forwards cookies, so another origin could act as the signed-in user |
| 2026-12-24 | Sentry collects no user info, cookies or bodies | The proxy carries logins and session cookies                           |
| 2026-12-24 | Node 26 LTS, ESLint 9                           | See [security.md](./security.md#held-back-on-purpose)                  |

## Removing the example

Keep it until your first real module exists, then delete `src/modules/trip/`,
`src/features/trip-search/`, `src/app/(dashboard)/trips/`, `tests/modules/trip/`,
`tests/features/trip-search/` and `e2e/trips.spec.ts`. Point `e2e/proxy.spec.ts` and
`e2e/stub-backend.mjs` at a real endpoint, remove the rows above, and update the "Copy" table in
[conventions.md](./conventions.md). `pnpm docs:check` lists every reference you missed.
