/**
 * Looks for known vulnerabilities in everything the repo pins:
 *
 *   1. npm dependencies, dev included   `pnpm audit`
 *   2. pnpm itself                      OSV.dev
 *   3. GitHub Actions                   GitHub Advisory Database (OSV.dev has these
 *                                       advisories but does not match action versions)
 *   4. Node.js                          nodejs.org release index and schedule
 *
 * `pnpm audit` covers only the first. Read-only; needs network access.
 * Exit codes: 0 clean, 1 findings, 2 a check could not run (not a pass).
 * How to act on the output: docs/security.md
 */
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

const fetchJson = async (url, init) => {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
};

const checkDependencies = () => {
  const { stdout, stderr, error } = spawnSync('pnpm', ['audit', '--json'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (error) throw error;

  const report = JSON.parse(stdout || '{}');
  // A registry error is JSON too, so require the field instead of assuming "clean".
  if (!report.advisories) throw new Error(report.error?.message ?? (stderr || 'no audit report'));

  return Object.values(report.advisories).map((advisory) => {
    const { version, paths } = advisory.findings[0];
    return [
      `[${advisory.severity}] ${advisory.module_name}@${version}  ${advisory.github_advisory_id}  ${advisory.title}`,
      `      fixed in: ${advisory.patched_versions}`,
      `      via: ${paths[0]}`,
    ].join('\n');
  });
};

const checkPnpm = async () => {
  const [name, version] = JSON.parse(read('package.json')).packageManager.split('+')[0].split('@');
  const { vulns = [] } = await fetchJson('https://api.osv.dev/v1/query', {
    method: 'POST',
    body: JSON.stringify({ package: { ecosystem: 'npm', name }, version }),
  });

  return vulns.map((vuln) => `${name}@${version}  ${vuln.id}  ${vuln.summary ?? ''}`);
};

const checkActions = async () => {
  const dir = '.github/workflows/';
  const source = readdirSync(new URL(dir, root))
    .filter((file) => /\.ya?ml$/.test(file))
    .map((file) => read(dir + file))
    .join('\n');
  // Only tags such as `@v6` can be looked up. A commit SHA has no version to compare.
  const used = new Set(
    [...source.matchAll(/uses:\s*([\w.-]+\/[\w.-]+)[^@\s]*@v([\d.]+)/g)].map(
      (m) => `${m[1]}@${m[2]}`,
    ),
  );

  // Optional: without a token the API allows 60 requests an hour per address.
  const token = process.env.GITHUB_TOKEN;
  const headers = token ? { authorization: `Bearer ${token}` } : {};

  const results = await Promise.all(
    [...used].map(async (action) => {
      const url = `https://api.github.com/advisories?ecosystem=actions&affects=${encodeURIComponent(action)}`;
      const advisories = await fetchJson(url, { headers });
      return advisories.map(({ ghsa_id: id, summary }) => `${action}  ${id}  ${summary}`);
    }),
  );
  return results.flat();
};

const checkNode = async () => {
  const pinned = read('.nvmrc').trim().replace(/^v/, '');
  const major = pinned.split('.')[0];
  const [releases, schedule] = await Promise.all([
    fetchJson('https://nodejs.org/dist/index.json'),
    fetchJson('https://raw.githubusercontent.com/nodejs/Release/main/schedule.json'),
  ]);
  const findings = [];

  // Newest first, so the first match is the latest security release of this major.
  const patched = releases.find((r) => r.security && r.version.startsWith(`v${major}.`));
  const isOlder = (a, b) => a.localeCompare(b, 'en', { numeric: true }) < 0;
  if (patched && isOlder(pinned, patched.version.slice(1))) {
    findings.push(
      `node@${pinned} is older than security release ${patched.version} (${patched.date})`,
    );
  }

  const end = schedule[`v${major}`]?.end;
  if (end && new Date(end) <= new Date())
    findings.push(`node ${major} reached end of life on ${end}`);

  return findings;
};

const checks = [
  ['npm dependencies (dev included)', checkDependencies],
  ['pnpm', checkPnpm],
  ['GitHub Actions', checkActions],
  ['Node.js', checkNode],
];

const results = await Promise.allSettled(checks.map(async ([, run]) => run()));

results.forEach((result, index) => {
  const label = checks[index][0];
  if (result.status === 'rejected') {
    console.log(`ERROR  ${label}: could not check: ${result.reason.message}`);
  } else if (result.value.length === 0) {
    console.log(`OK     ${label}`);
  } else {
    console.log(`FAIL   ${label}: ${result.value.length} finding(s)`);
    result.value.forEach((finding) => console.log(`  - ${finding}`));
  }
});

if (results.some((result) => result.value?.length > 0)) process.exitCode = 1;
else if (results.some((result) => result.status === 'rejected')) process.exitCode = 2;
