// @ts-check
import eslint from '@eslint/js';
import nextVitals from 'eslint-config-next/core-web-vitals';
import prettierConfig from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['.next/', 'out/', 'build/', 'coverage/', 'node_modules/', 'next-env.d.ts']),

  eslint.configs.recommended,
  // Aturan Next.js, React, React Hooks, jsx-a11y, dan import.
  ...nextVitals,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,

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

  // Komponen hasil generate shadcn/ui tidak diedit manual (lihat docs/ui.md). Pola
  // `import * as React from 'react'` yang hanya dipakai sebagai tipe diizinkan di sini.
  {
    files: ['src/components/ui/**/*.tsx'],
    rules: {
      '@typescript-eslint/consistent-type-imports': 'off',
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
