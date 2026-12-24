/**
 * Enforces the commit format in docs/git-flow.md.
 *
 *   node scripts/commit-check.mjs <message-file>     used by .husky/commit-msg
 *   node scripts/commit-check.mjs --range <a>..<b>   used by CI
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const FORMAT =
  /^(feat|fix|refactor|docs|test|ci|chore|setup|build)(\([\w-]+\))?!?: [a-z0-9].*[^.\s]$/;
const MAX_LENGTH = 72;

const findProblems = (message) => {
  const [subject = ''] = message.trim().split(/\r?\n/);
  const isDependabot = subject.startsWith('build(deps');
  const problems = [];

  if (/^co-authored-by:/im.test(message)) {
    problems.push('remove the Co-Authored-By trailer: the person who commits owns the change');
  }
  // Git writes these subjects itself.
  if (/^(Merge|Revert) /.test(subject)) return problems;

  if (!FORMAT.test(subject)) {
    problems.push('use "<type>: <summary>", lowercase, no trailing period (docs/git-flow.md)');
  }
  if (subject.length > MAX_LENGTH && !isDependabot) {
    problems.push(`subject is ${subject.length} characters, the limit is ${MAX_LENGTH}`);
  }
  return problems;
};

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });

const [first, range] = process.argv.slice(2);
const messages =
  first === '--range'
    ? git('log', '--no-merges', '--format=%B%x00', range, '--').split('\0')
    : [readFileSync(first, 'utf8').replace(/^#.*$/gm, '')];

for (const message of messages.filter((text) => text.trim())) {
  const problems = findProblems(message);
  if (problems.length === 0) continue;

  console.error(`Commit rejected: ${message.trim().split('\n')[0]}`);
  problems.forEach((problem) => console.error(`  - ${problem}`));
  process.exitCode = 1;
}
