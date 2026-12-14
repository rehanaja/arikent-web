// @ts-check
import eslint from '@eslint/js';
import pluginQuery from '@tanstack/eslint-plugin-query';
import nextVitals from 'eslint-config-next/core-web-vitals';
import prettierConfig from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const ENV_ACCESS_MESSAGE =
  'process.env hanya boleh dibaca di src/config; gunakan serverEnv atau clientEnv (lihat docs/configuration.md).';

export default defineConfig([
  globalIgnores([
    '.next/',
    '.next-e2e/',
    'out/',
    'build/',
    'coverage/',
    'test-results/',
    'playwright-report/',
    'node_modules/',
    'next-env.d.ts',
    // Hasil generate `pnpm api:types`.
    'src/lib/api/schema.d.ts',
  ]),

  eslint.configs.recommended,
  // Aturan Next.js, React, React Hooks, jsx-a11y, dan import.
  ...nextVitals,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  // Aturan TanStack Query (exhaustive deps query key, objek QueryClient stabil, dll.).
  ...pluginQuery.configs['flat/recommended'],

  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: {
      reportUnusedDisableDirectives: 'error',
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },

  // Environment hanya dibaca di src/config; kode lain memakai serverEnv / clientEnv agar
  // nilainya tervalidasi (lihat docs/configuration.md). File konfigurasi tooling di root
  // (next.config.ts, vitest/playwright config nanti) dikecualikan. Aturan ini sintaktis:
  // alias seperti `const p = process; p.env` tidak terdeteksi.
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    ignores: ['src/config/**', '*.config.{ts,mts,cts}'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'process', property: 'env', message: ENV_ACCESS_MESSAGE },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "ImportDeclaration[source.value=/^(node:)?process$/] > ImportSpecifier[imported.name='env']",
          message: ENV_ACCESS_MESSAGE,
        },
        {
          selector:
            'ImportDeclaration[source.value=/^(node:)?process$/] > ImportNamespaceSpecifier',
          message: ENV_ACCESS_MESSAGE,
        },
        {
          selector: "MemberExpression[object.name='globalThis'][property.name='process']",
          message: ENV_ACCESS_MESSAGE,
        },
        {
          selector: "MemberExpression[object.name='process'][computed=true]",
          message: ENV_ACCESS_MESSAGE,
        },
      ],
    },
  },

  // Komponen hasil generate shadcn/ui tidak diedit manual (lihat docs/ui.md). Pola
  // `import * as React from 'react'` yang hanya dipakai sebagai tipe diizinkan di sini.
  {
    files: ['src/components/ui/**/*.tsx'],
    rules: {
      '@typescript-eslint/consistent-type-imports': 'off',
      // Gaya kode field.tsx bawaan shadcn.
      '@typescript-eslint/array-type': 'off',
      '@typescript-eslint/no-unnecessary-condition': 'off',
    },
  },

  // File konfigurasi JavaScript tidak ikut type-checked linting.
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // Matikan aturan gaya yang bertabrakan dengan Prettier (harus paling akhir).
  prettierConfig,
]);
