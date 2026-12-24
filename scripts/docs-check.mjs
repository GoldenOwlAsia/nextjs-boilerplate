/**
 * Fails when the docs and the code disagree on something a script can compare.
 *
 *   node scripts/docs-check.mjs                compares docs with the working tree
 *   node scripts/docs-check.mjs --base <ref>   also requires a docs change next to a
 *                                              src/ change (CI, pull requests)
 *
 * It cannot tell whether a sentence describes the logic correctly. That stays with
 * the author and the reviewer: see docs/ai-workflow.md.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));

const problems = [];
const report = (file, message) => problems.push(`${file}: ${message}`);
const read = (file) => readFileSync(file, 'utf8');
const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean);
const listFiles = (...patterns) =>
  git('ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...patterns).filter(
    (file) => existsSync(file),
  );

const packageJson = JSON.parse(read('package.json'));
const docs = listFiles('*.md').map((file) => {
  const source = read(file);
  const prose = source.replace(/^( *)```[\s\S]*?^\1```/gm, '');
  return { file, source, prose, spans: [...prose.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]) };
});

// GitHub's heading slug: lowercase, punctuation dropped, spaces to hyphens.
const slugsOf = (file) =>
  [...read(file).matchAll(/^#{1,6} (.+)$/gm)].map((m) =>
    m[1]
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replace(/\s/g, '-'),
  );

const checkLinks = ({ file, prose }) => {
  for (const [, link] of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^[a-z]+:/i.test(link)) continue;
    const [target, anchor] = link.split('#');
    const resolved = target ? path.join(path.dirname(file), target) : file;

    if (!existsSync(resolved)) report(file, `broken link ${link}`);
    else if (anchor && !slugsOf(resolved).includes(anchor)) report(file, `broken anchor ${link}`);
  }
};

const REPO_PATH =
  /^(src|docs|scripts|tests|e2e|eslint-rules|\.github|\.claude|\.husky)\/[^\s<>*{}…]*$/;

// Personal files, ignored by git, exist only on some machines.
const PERSONAL_FILES = new Set(['.claude/settings.local.json']);

const checkPaths = ({ file, spans }) => {
  for (const span of spans) {
    // Docs shorten src/shared/ to shared/ or @/shared/.
    const candidate = span.replace(/^(@\/)?(shared|app)\//, 'src/$2/').replace(/:\d+(-\d+)?$/, '');
    if (!REPO_PATH.test(candidate) || PERSONAL_FILES.has(candidate)) continue;
    if (!['', '.ts', '.tsx'].some((extension) => existsSync(candidate + extension))) {
      report(file, `\`${span}\` does not exist`);
    }
  }
};

const PNPM_COMMANDS = new Set([
  'install',
  'add',
  'remove',
  'update',
  'dlx',
  'exec',
  'why',
  'audit',
]);

const checkScripts = ({ file, source }) => {
  for (const [, name] of source.matchAll(/(?:`|^|&& )pnpm ([a-z][\w:-]*)/gm)) {
    if (!PNPM_COMMANDS.has(name) && !packageJson.scripts[name]) {
      report(file, `\`pnpm ${name}\` is not a script in package.json`);
    }
  }
};

const checkScriptsAreDocumented = () => {
  const tooling = read('docs/tooling.md');
  for (const name of Object.keys(packageJson.scripts)) {
    // `prepare` is run by pnpm, not by people.
    if (name !== 'prepare' && !tooling.includes(`\`pnpm ${name}`)) {
      report('docs/tooling.md', `script \`pnpm ${name}\` is not documented`);
    }
  }
};

const checkEnv = () => {
  // Set by the platform, not by the person who configures the app.
  const provided = new Set(['CI', 'NEXT_RUNTIME']);
  const declared = [...read('src/shared/types/env.d.ts').matchAll(/readonly (\w+)\??:/g)]
    .map((m) => m[1])
    .filter((name) => !provided.has(name));
  const example = read('.env.example');

  for (const name of declared) {
    if (!new RegExp(`\\b${name}\\b`).test(example)) report('.env.example', `${name} is missing`);
    if (!docs.some((doc) => doc.spans.includes(name))) report('docs', `${name} is not documented`);
  }
  for (const [, name] of example.matchAll(/^(\w+)=/gm)) {
    if (!declared.includes(name)) report('.env.example', `${name} is not declared in env.d.ts`);
  }
};

const checkVersions = () => {
  const node = read('.nvmrc').trim();
  const pnpm = packageJson.packageManager.split(/[@+]/)[1];

  if (packageJson.engines.node !== `>=${node}`)
    report('package.json', `engines.node is not >=${node}`);
  if (packageJson.engines.pnpm !== `>=${pnpm}`)
    report('package.json', `engines.pnpm is not >=${pnpm}`);
  for (const file of ['README.md', 'docs/tooling.md']) {
    if (!read(file).includes(node)) report(file, `does not mention Node ${node} from .nvmrc`);
  }
  if (!read('README.md').includes(pnpm)) report('README.md', `does not mention pnpm ${pnpm}`);
};

/** Every domain and workflow has a README that lists its files, and a row in docs/project.md. */
const checkDomains = () => {
  const project = read('docs/project.md');

  for (const layer of ['src/modules', 'src/features']) {
    if (!existsSync(layer)) continue;
    for (const entry of readdirSync(layer, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const root = `${layer}/${entry.name}`;
      const readme = `${root}/README.md`;

      if (!project.includes(`${root}/README.md`))
        report('docs/project.md', `${root} is not listed`);
      if (!existsSync(readme)) {
        report(root, 'README.md is missing');
        continue;
      }

      const files = listFiles(root).map((file) => file.slice(root.length + 1));
      const spans = docs.find((doc) => doc.file === readme).spans;
      files
        .filter((file) => file !== 'README.md' && !spans.includes(file))
        .forEach((file) => report(readme, `\`${file}\` is not listed`));
      spans
        .filter((span) => /^[\w-]+(\/[\w.-]+)?\.tsx?$/.test(span) && !files.includes(span))
        .forEach((span) => report(readme, `\`${span}\` does not exist`));
    }
  }
};

const WAIVER = /^Docs: not needed - \S.{9,}$/m;

const checkDocsChanged = (base) => {
  const changed = git('diff', '--name-only', '-z', `${base}...HEAD`);
  const touchesCode = changed.some((file) => /^src\/.+\.(tsx?|css)$/.test(file));
  const touchesDocs = changed.some((file) => file.endsWith('.md'));

  if (
    touchesCode &&
    !touchesDocs &&
    !WAIVER.test((process.env.PR_BODY ?? '').replaceAll('\r', ''))
  ) {
    report(
      'pull request',
      'src/ changed but no docs did. Update them, or add this line to the description: ' +
        '"Docs: not needed - <reason>"',
    );
  }
};

for (const doc of docs) {
  checkLinks(doc);
  checkPaths(doc);
  checkScripts(doc);
}
checkScriptsAreDocumented();
checkEnv();
checkVersions();
checkDomains();
if (process.argv[2] === '--base') checkDocsChanged(process.argv[3]);

if (problems.length > 0) {
  console.error(`Docs do not match the code (${problems.length}):`);
  problems.forEach((problem) => console.error(`  - ${problem}`));
  process.exitCode = 1;
} else {
  console.log(`Docs match the code (${docs.length} files checked).`);
}
