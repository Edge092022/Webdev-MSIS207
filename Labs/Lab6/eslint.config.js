// ESLint flat config for the whole Lab 6 folder (CI gate "Linting", Ex 3.1).
// Parsing only (no type-aware rules): `tsc --noEmit` in each package is the type gate.
// typescript@5.9 here is used by the parser only; the packages themselves build with TypeScript 7.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/playwright-report/**',
      '**/test-results/**',
      // Deliberately broken samples that the MCP audit tools must detect.
      'packages/mcp-audit-server/test/fixtures/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.node } },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Security boundary: no dynamic code execution.
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
    },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser } },
    plugins: { 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      // UI code must not log to the console (project-rules §3).
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    // The stdio MCP server must only write JSON-RPC to stdout.
    files: ['packages/mcp-audit-server/src/**/*.ts'],
    rules: { 'no-console': ['error', { allow: ['error'] }] },
  },
);
