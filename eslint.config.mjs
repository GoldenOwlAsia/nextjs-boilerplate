import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';

import { fileLayout } from './eslint-rules/file-layout.mjs';

const rootDir = dirname(fileURLToPath(import.meta.url));

/**
 * Direct children of `src/<layer>`, so the sibling-isolation zones below stay
 * correct as modules/features are added without editing this file.
 */
const childrenOf = (layer) => {
  try {
    return readdirSync(join(rootDir, 'src', layer), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
};

/**
 * Architecture boundaries — see docs/architecture.md.
 *
 *   app      → features, modules, shared
 *   features → modules, shared            (never another feature)
 *   modules  → shared                     (never another module)
 *   shared   → shared only
 *
 * Zones are matched on resolved file paths, so both `@/modules/x` and
 * `../../modules/x` are caught. `target` = the importing file, `from` = the
 * imported file.
 */
const boundaryZones = [
  {
    target: './src/shared',
    from: ['./src/app', './src/features', './src/modules'],
    message: 'shared/ must stay business-agnostic: it cannot import app/, features/ or modules/.',
  },
  {
    target: './src/modules',
    from: ['./src/app', './src/features'],
    message: 'modules/ is an isolated business domain: it cannot import app/ or features/.',
  },
  {
    target: './src/features',
    from: './src/app',
    message: 'features/ cannot import app/ — routing composes features, not the reverse.',
  },
  ...childrenOf('modules').map((name) => ({
    target: `./src/modules/${name}`,
    from: './src/modules',
    except: [`./${name}`],
    message: `modules/${name} cannot depend on another module. Compose domains inside a feature instead.`,
  })),
  ...childrenOf('features').map((name) => ({
    target: `./src/features/${name}`,
    from: './src/features',
    except: [`./${name}`],
    message: `features/${name} cannot depend on another feature. Extract the shared part into a module.`,
  })),
];

const PALETTE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
const RAW_COLOR = `/(^|[\\s:])[a-z-]+-(white|black|(${PALETTE})-\\d{2,3}|\\[#)/`;
const COLOR_MESSAGE = 'Name a design token (bg-primary), not a raw colour. See docs/styling.md.';

/** Syntax bans. A later config block replaces the list, so each block builds its own. */
const bans = {
  env: {
    selector: "MemberExpression[object.name='process'][property.name='env']",
    message: 'Read environment variables through @/shared/config/env.',
  },
  query: {
    selector: 'Property[key.name=/^(queryKey|queryFn)$/]',
    message: 'Define query keys and functions in services/<domain>.query.ts, then import them.',
  },
  color: { selector: `Literal[value=${RAW_COLOR}]`, message: COLOR_MESSAGE },
  colorTemplate: {
    selector: `TemplateElement[value.raw=${RAW_COLOR}]`,
    message: COLOR_MESSAGE,
  },
};
const ban = (...except) => [
  'error',
  ...Object.entries(bans)
    .filter(([name]) => !except.includes(name))
    .map(([, rule]) => rule),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  {
    name: 'project/typescript',
    files: ['**/*.{ts,tsx,mts}'],
    rules: {
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    name: 'project/no-inline-styles',
    files: ['**/*.tsx'],
    rules: {
      // Styling goes through Tailwind classes or globals.css — never a `style`
      // prop. Inline styles skip the design tokens, can't be overridden by a
      // stylesheet, and are invisible to the Tailwind class sorter.
      'react/forbid-dom-props': [
        'error',
        {
          forbid: [
            {
              propName: 'style',
              message: 'Use Tailwind classes or globals.css, not inline styles.',
            },
          ],
        },
      ],
      'react/forbid-component-props': [
        'error',
        {
          forbid: [
            {
              propName: 'style',
              message: 'Use Tailwind classes or globals.css, not inline styles.',
            },
          ],
        },
      ],
    },
  },
  {
    name: 'project/architecture-boundaries',
    files: ['src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
    rules: {
      'import/no-restricted-paths': ['error', { basePath: rootDir, zones: boundaryZones }],
      // Load-bearing: `no-restricted-paths` matches on *resolved* paths and
      // silently skips anything the resolver can't resolve. Without this rule a
      // broken resolver would disable every boundary above while lint stays
      // green. Keep the two together.
      'import/no-unresolved': 'error',
    },
  },
  {
    name: 'project/conventions',
    files: ['src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
    plugins: { project: { rules: { 'file-layout': fileLayout } } },
    rules: {
      'project/file-layout': 'error',
      'no-restricted-syntax': ban(),
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Call the backend through @/shared/lib/api.' },
      ],
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'axios',
              allowTypeImports: true,
              message: 'Only shared/lib/api.ts knows about axios. Import `api` from there.',
            },
          ],
        },
      ],
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      'import/no-default-export': 'error',
      'react/function-component-definition': ['error', { namedComponents: 'function-declaration' }],
      'react/no-multi-comp': 'error',
      'react/no-danger': 'error',
    },
  },
  {
    name: 'project/conventions-functions',
    files: ['src/{features,modules,shared}/**/*.ts'],
    rules: { 'func-style': ['error', 'expression'] },
  },
  {
    // Next.js requires default exports here, and the proxy is built on fetch.
    name: 'project/conventions-app',
    files: ['src/app/**/*.{ts,tsx}'],
    rules: { 'import/no-default-export': 'off' },
  },
  {
    name: 'project/conventions-proxy',
    files: ['src/app/api/**/route.ts'],
    rules: { 'no-restricted-globals': 'off' },
  },
  {
    name: 'project/conventions-query',
    files: ['src/**/*.query.ts'],
    rules: { 'no-restricted-syntax': ban('query') },
  },
  {
    name: 'project/conventions-env',
    files: ['src/shared/config/env*.ts', 'src/instrumentation.ts'],
    rules: { 'no-restricted-syntax': ban('env') },
  },
  {
    name: 'project/conventions-transport',
    files: ['src/shared/lib/api.ts'],
    rules: { '@typescript-eslint/no-restricted-imports': 'off' },
  },
  {
    // `declare global` can only extend an interface.
    name: 'project/conventions-declarations',
    files: ['src/**/*.d.ts'],
    rules: { '@typescript-eslint/consistent-type-definitions': 'off' },
  },
  {
    // shadcn/ui source keeps its upstream shape.
    name: 'project/conventions-ui',
    files: ['src/shared/components/ui/**/*.tsx'],
    rules: { 'react/no-multi-comp': 'off', 'react/function-component-definition': 'off' },
  },
  prettier,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
  ]),
]);

export default eslintConfig;
