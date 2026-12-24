<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project rules

Single source of rules for every AI agent; `CLAUDE.md` and `GEMINI.md` only point here. Before a task,
read [docs/project.md](./docs/project.md) and follow [docs/ai-workflow.md](./docs/ai-workflow.md).

Three rules come first:

1. **One pattern.** Copy the reference code named in [docs/conventions.md](./docs/conventions.md)
   (`src/modules/trip/`, `src/features/trip-search/`). Never introduce a second way of doing something,
   and never disable or loosen a lint rule to get past it.
2. **Docs match the code.** Update the docs in the same change as the code, using the table in
   [docs/ai-workflow.md](./docs/ai-workflow.md#3-keep-the-docs-true), and compare the text with the
   final code. If you find docs that are already wrong, say so.
3. **The person is the author.** Commit only when asked, with no `Co-Authored-By` trailer.

Package manager is **pnpm**, Node **26** (`.nvmrc`). Run
`pnpm check` (typecheck + lint + format + docs + unit tests) before declaring work done; `pnpm test:e2e` when
you touched routing or a rendered page.

Patterns to follow: [docs/design-patterns.md](./docs/design-patterns.md). Branches, commits, PRs and
what an agent may do in git: [docs/git-flow.md](./docs/git-flow.md) — do not commit, push or open a PR
unless the user asks.

Tests **never** go in `src/`. Unit tests live in `tests/`, mirroring the source tree
(`tests/shared/lib/api.test.ts` covers `src/shared/lib/api.ts`), with explicit imports from `vitest`
(no globals); Playwright specs in `e2e/`. Env vars are declared in `src/shared/types/env.d.ts`, read
via `@/shared/config/env`, and validated at boot in `@/shared/config/env.validate`.

Errors go to Sentry ([docs/tooling.md](./docs/tooling.md#error-reporting-sentry)). A `catch` that
swallows an unexpected error must call `Sentry.captureException`. Never widen `dataCollection` in
`src/shared/config/sentry.ts` unless the user asks.

Asked about CVEs or vulnerabilities, or changing dependencies, Node, pnpm or GitHub Actions? Follow
[docs/security.md](./docs/security.md) and run `pnpm security:check`. Do not answer from memory.

## Architecture — read [docs/architecture.md](./docs/architecture.md) before adding files

Feature-based layers with a one-way dependency direction, enforced by ESLint
(`import/no-restricted-paths`):

```text
app → features → modules → shared
```

- `src/app/` — routing, layouts, metadata, page composition. No business logic in `page.tsx`.
- `src/modules/<domain>/` — one isolated business domain (`services/*.api.ts`, `services/*.query.ts`,
  `hydrate/*.hydrate.ts`, `components/`, `hooks/`, `validators/`, `types.ts`). **A module never
  imports another module.**
- `src/features/<feature>/` — a user-facing workflow composing several modules. Never duplicate a
  domain here; never import another feature.
- `src/shared/` — generic UI/hooks/lib/utils/types only, zero business logic, imports nothing from
  the business layers.
- `src/shared/types/` — cross-domain types only (there is no top-level `types/`); domain types
  stay in `modules/<domain>/types.ts` or `features/<feature>/types.ts`.

Cross-layer imports use the `@/*` alias; relative imports stay inside the same module/feature.

## Data layer — read [docs/data-fetching.md](./docs/data-fetching.md)

**Pick the path before writing the fetch.** Not every call belongs in TanStack Query:

- Initial, read-once, server-driven data → start the promises in the Server Component **without
  `await`**, pass them as props, unwrap with `use()` in the smallest Client Component, wrap in
  `<Suspense>`. Sequential `await`s for independent requests are a waterfall bug.
- Data the client refetches, invalidates after a mutation, paginates or filters → TanStack Query
  (+ `HydrationBoundary` when the server prefetches it).
- One owner per piece of data — never both paths for the same field.

- HTTP goes through `@/shared/lib/api` (axios). It throws `ApiError`; nothing above it may catch
  axios errors. `process.env` is read only in `@/shared/config/env`.
- Server-side calls use `getServerApi()` from `@/shared/lib/api.server` (forwards cookies, absolute
  base URL). `*.api.ts` fetchers take an optional client param; wrap server fetchers in React
  `cache()` — axios is not deduped like `fetch`.
- The browser reaches the backend through `app/api/[...path]` (BFF proxy); the server calls it
  directly. Don't point `API_BASE_URL` at this app.
- Forms: zod schema in the owning layer's `validators/`, `zodResolver` + react-hook-form, and
  `applyApiErrorToForm` from `@/shared/lib/form` for server-side field errors.
- Per domain: `services/<domain>.api.ts` (transport, no React) → `services/<domain>.query.ts`
  (`qk<Domain>` keys + `queryOptions` + mutation hooks) → `hydrate/<domain>.hydrate.ts` (server
  prefetch + `dehydrate`). Export `queryOptions()` objects, not just hooks, so server and client
  share one definition.
- Query keys are built only in `*.query.ts`, never inline in a component.
- Filters, pagination, sort, tabs → URL via nuqs (`useQueryStates` + `createLoader`), and the parsed
  values are the query key. Not `useState`.
- `getQueryClient()` from `@/shared/lib/query-client`; never hoist a `QueryClient` to a module
  constant on the server.

## Styling — read [docs/styling.md](./docs/styling.md) before writing UI

- **No inline styles, ever.** No `style={{...}}` on DOM elements or components — ESLint rejects it.
- **Compose className with `cn()`** from `@/shared/lib/utils` (backed by `cnfast`; use the call
  form, not the tagged-template form), one argument per concern, in this order: layout → sizing →
  spacing → typography → visual → state/motion (`hover:`, `focus-visible:`, `transition-*`) →
  responsive (`sm:` `md:` `lg:`) → conditionals → the `className` prop **last**.
  Skip unused groups. A single group of 2–3 classes with no override can stay a plain string.

  ```tsx
  className={cn(
    'inline-flex items-center gap-2',
    'px-5 py-2',
    'text-sm font-medium',
    'rounded-md bg-primary text-primary-foreground',
    'transition-colors hover:bg-primary/90',
    'sm:w-auto',
    className,
  )}
  ```

- **Name a token, never a value**: `bg-primary`, `text-muted-foreground`, `border-border`. Never
  `bg-zinc-50`, `bg-black/[.06]`, or a hex. Missing token → add it to `globals.css`.
- UI primitives come from shadcn (`pnpm ui add <component>` → `src/shared/components/ui/`). They are
  source, not a dependency: edit the variants instead of wrapping them. Use `asChild` rather than
  restyling a `<Link>`. Icons from `lucide-react`.
- `shared/components/ui/` must stay business-agnostic; domain UI belongs to its module.

## Code style

- Server Components by default; add `'use client'` only on the smallest interactive component.
- TypeScript is strict (see [docs/tooling.md](./docs/tooling.md)): no `any`, `import type` for
  type-only imports, index access is `T | undefined`, optional props that accept undefined must say
  `| undefined`.
- Prettier owns formatting — don't hand-format; run `pnpm format`.
