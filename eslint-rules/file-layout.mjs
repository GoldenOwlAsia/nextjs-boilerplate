import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../src', import.meta.url));

const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+(-[a-z0-9]+)*)*$/;

const COMMON_FOLDERS = {
  components: { pattern: /^[^.]+\.tsx$/, example: 'trip-card.tsx' },
  hooks: { pattern: /^use-[^.]+\.ts$/, example: 'use-trip-filters.ts' },
  validators: { pattern: /^[^.]+\.schema\.ts$/, example: 'create-trip.schema.ts' },
};

/** What a module or feature may contain. Anything else has no agreed place. */
const LAYERS = {
  modules: {
    rootFiles: ['types.ts'],
    folders: {
      ...COMMON_FOLDERS,
      services: { pattern: /^[^.]+\.(api|query)\.ts$/, example: 'trip.api.ts, trip.query.ts' },
      hydrate: { pattern: /^[^.]+\.hydrate\.ts$/, example: 'trip.hydrate.ts' },
    },
  },
  features: {
    rootFiles: ['types.ts', 'search-params.ts'],
    folders: {
      ...COMMON_FOLDERS,
      services: { pattern: /^[^.]+\.ts$/, example: 'book-trip.ts' },
    },
  },
};

/** One place and one name per kind of file. See docs/conventions.md. */
export const fileLayout = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      kebab: 'File names are kebab-case: "{{name}}".',
      test: 'Tests live in tests/, mirroring src/. Move "{{name}}" there.',
      place: '"{{file}}" has no place in {{layer}}/<name>/. Allowed: {{allowed}}.',
      name: 'Files in {{folder}}/ are named like {{example}}, not "{{name}}".',
    },
  },
  create(context) {
    const file = path.relative(SRC, context.filename);
    const [layer, , ...rest] = file.split(path.sep);
    const name = path.basename(file);

    return {
      Program(node) {
        const report = (messageId, data) => context.report({ node, messageId, data });

        if (/\.(test|spec)\.tsx?$/.test(name)) report('test', { name });
        if (!KEBAB_CASE.test(name)) report('kebab', { name });

        const rules = LAYERS[layer];
        if (!rules) return;

        const [folder] = rest;
        const rule = rest.length === 2 ? rules.folders[folder] : undefined;

        if (rule) {
          if (!rule.pattern.test(name)) report('name', { folder, name, example: rule.example });
        } else if (rest.length !== 1 || !rules.rootFiles.includes(name)) {
          const folders = Object.keys(rules.folders).map((entry) => `${entry}/`);
          report('place', {
            file: rest.join('/'),
            layer,
            allowed: [...rules.rootFiles, ...folders].join(', '),
          });
        }
      },
    };
  },
};
