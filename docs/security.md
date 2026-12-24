# Security: checking and fixing CVEs

Written so an AI agent can run it end to end. Do the steps in order and report what the commands
printed, not what you expect them to print. Never judge from memory whether a version is vulnerable:
advisories are published daily and your training data is out of date.

## When to run it

- The user asks about CVEs, vulnerabilities, `pnpm audit` or "is this project safe".
- After any dependency, Node, pnpm or GitHub Actions change.
- `pnpm audit:prod` fails in CI.

## 1. Scan

```bash
node -v                          # must match .nvmrc
pnpm install --frozen-lockfile
pnpm security:check
```

`scripts/security-check.mjs` is read-only and checks everything the repo pins:

| Check            | Source                        | Why `pnpm audit` alone is not enough     |
| ---------------- | ----------------------------- | ---------------------------------------- |
| npm dependencies | `pnpm audit`, dev included    | CI only audits production (`audit:prod`) |
| pnpm itself      | OSV.dev                       | `packageManager` is not in the lockfile  |
| GitHub Actions   | GitHub Advisory Database      | Not npm packages                         |
| Node.js          | nodejs.org releases, EOL date | The runtime is not a package             |

| Exit code | Meaning                                                                            |
| --------- | ---------------------------------------------------------------------------------- |
| 0         | No known vulnerability                                                             |
| 1         | Findings: go to step 2                                                             |
| 2         | A check could not run (network, registry). **Not a pass**: say so and run it again |

It does not cover vulnerabilities in our own code (the proxy policy is in
`src/shared/lib/proxy-policy.ts`, tested by `e2e/proxy.spec.ts`), leaked secrets, container images or the hosting
platform. An Action pinned to a commit SHA is skipped, and a
major tag such as `@v4` is compared as `4.0.0`, so a finding may already be fixed in what the tag points
to: check the advisory. Say this when you report.

## 2. Triage

For each finding, read the advisory at `https://github.com/advisories/<GHSA id>` and note:

1. **Where it runs.** Production code, or only dev/CI tooling? `pnpm why <package> --prod` answers it.
2. **Whether we can be reached.** Does this app use the affected function, platform or option?
3. **The fixed version**, and whether reaching it is a patch, minor or major bump.

Fix production findings first, then by severity. Triage sets the order; it is not a reason to drop a
finding without telling the user.

## 3. Fix, least invasive first

1. **Direct dependency:** `pnpm update <package>`, or `pnpm add <package>@<fixed>` when the range in
   `package.json` blocks it. Read the changelog before a major bump.
2. **Transitive dependency:** update the parent that pulls it in (the `via:` line).
3. **No parent release has the fix:** add an override in `pnpm-workspace.yaml`. Scope it to the
   affected major, and comment the advisory and who pulls it in, so it can be removed later:

   ```yaml
   overrides:
     # eslint 9 -> cross-spawn 7.0.x (GHSA-ghv9-86vm-4v8m).
     cross-spawn@7: ^7.1.1
   ```

4. **pnpm:** change `packageManager` and `engines.pnpm` in `package.json`.
5. **Node.js:** change `.nvmrc`, `engines.node`, the `@types/node` major, and the version in
   `README.md` and `docs/tooling.md`. Use an Active LTS release.
6. **GitHub Actions:** change the tag in `.github/workflows/`.
7. **No fix exists:** stop and ask the user. Offer to replace the package, avoid the affected
   feature, or accept the risk with a written reason and a review date.

Never:

- run `pnpm audit --fix` blindly: it writes broad overrides nobody reviewed;
- hide a finding with `ignoreCves` / `ignoreGhsas`, or remove a CI step, without the user's approval;
- edit `pnpm-lock.yaml` by hand.

## 4. Verify

```bash
pnpm security:check   # exits 0
pnpm check
pnpm build
pnpm test:e2e         # after a Playwright bump: pnpm exec playwright install chromium
```

Then look at `overrides` in `pnpm-workspace.yaml`: remove an entry, run `pnpm install` and
`pnpm security:check`, and keep the removal if it stays clean.

## 5. Report

```markdown
| Package | Advisory | Severity | Prod or dev | Before | After | How |
| ------- | -------- | -------- | ----------- | ------ | ----- | --- |
```

Add what is still open and why, which checks did not run, and any major bump. Commit rules are in
[git-flow.md](./git-flow.md): security patches go in their own `chore:` PR.

## Supply chain settings

`pnpm-workspace.yaml` sets `minimumReleaseAge: 1440`: pnpm ignores releases younger than a day. When a
CVE fix is younger than that, add the package to `minimumReleaseAgeExclude`, and remove it afterwards.

## Held back on purpose

| Package      | Held at | Reason                                                                                                                              |
| ------------ | ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `eslint`     | 9       | `eslint-plugin-import`, `-react` and `-jsx-a11y` do not support 10 yet, and the architecture boundaries depend on the first of them |
| `typescript` | 6       | `eslint-config-next` 16.5 requires `<6.1`                                                                                           |
| `pnpm`       | 10      | 10.34 has the fixes; 11+ is a separate migration                                                                                    |
