# Conventions

One way to do each thing, so code looks the same whoever, or whichever agent, wrote it. Rules marked
**lint** fail `pnpm lint`; rules marked **review** depend on you. When a case is not covered here, copy
the reference code instead of inventing a style:

| You need                             | Copy                                                                  |
| ------------------------------------ | --------------------------------------------------------------------- |
| A business domain                    | `src/modules/trip/`                                                   |
| A workflow with its screen           | `src/features/trip-search/`                                           |
| A route with server prefetch         | `src/app/(dashboard)/trips/page.tsx`                                  |
| A form with client and server errors | `src/modules/trip/components/create-trip-form.tsx`                    |
| Unit tests                           | `tests/modules/trip/`                                                 |
| E2E tests                            | `e2e/trips.spec.ts`, with the backend faked in `e2e/stub-backend.mjs` |

## Files

| Rule                                                                               | Enforced |
| ---------------------------------------------------------------------------------- | -------- |
| File and folder names are kebab-case; the component is the PascalCase of the file  | lint     |
| A module or feature contains only the folders below                                | lint     |
| Tests live in `tests/`, mirroring `src/`                                           | lint     |
| Every module and feature has a `README.md` and a row in [project.md](./project.md) | docs     |

| Folder or file     | Name                           | In modules | In features |
| ------------------ | ------------------------------ | ---------- | ----------- |
| `components/`      | `trip-card.tsx`                | yes        | yes         |
| `hooks/`           | `use-trip-filters.ts`          | yes        | yes         |
| `validators/`      | `create-trip.schema.ts`        | yes        | yes         |
| `services/`        | `trip.api.ts`, `trip.query.ts` | yes        | any name    |
| `hydrate/`         | `trip.hydrate.ts`              | yes        | no          |
| `types.ts`         |                                | yes        | yes         |
| `search-params.ts` |                                | no         | yes         |

## Code

| Rule                                                                                            | Enforced |
| ----------------------------------------------------------------------------------------------- | -------- |
| Components are `function` declarations, one per file (`src/shared/components/ui/` is exempt)    | lint     |
| In `.ts` files of features, modules and shared, functions are arrow functions in a `const`      | lint     |
| Named exports. Default exports only under `src/app/`, where Next.js needs them                  | lint     |
| `type`, not `interface`; `import type` for types; no `any`                                      | lint     |
| `process.env` only in `src/shared/config/`                                                      | lint     |
| `axios` only in `src/shared/lib/api.ts`; elsewhere import its types at most                     | lint     |
| No `fetch` outside `src/app/api/`                                                               | lint     |
| `queryKey` and `queryFn` only in `*.query.ts`                                                   | lint     |
| Design tokens, not raw colours; no inline `style`; no `dangerouslySetInnerHTML`                 | lint     |
| Cross-layer imports use `@/`; relative imports stay inside one module or feature                | review   |
| Event handler props are `onX`, the functions behind them `handleX`; booleans read `isX`, `hasX` | review   |
| Query key objects are `qk<Domain>`; options are `<domain><Name>QueryOptions`                    | review   |
| No `eslint-disable`. If one is unavoidable: one line, with the reason in a comment              | review   |

## Comments

Write a comment only for what the code cannot say: why it is done this way, or what breaks otherwise.
Do not describe the next line, the change you just made or the task you were given.

## Changing a rule

Change `eslint.config.mjs` or `eslint-rules/file-layout.mjs`, this file, and all existing code in the
same pull request. Two styles side by side is the problem this file exists to prevent.
