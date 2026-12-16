import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'playwright-report', 'test-results', 'node_modules', 'servidor', 'supabase'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.strict, jsxA11y.flatConfigs.recommended],
    languageOptions: { ecmaVersion: 2023, globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    // Camadas (ARQUITETURA seção 2): só services/ conversa com os adaptadores.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/services/**', 'src/adapters/**', 'src/**/*.test.{ts,tsx}', 'src/tests/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['@/adapters', '@/adapters/*'], message: 'Use um serviço de src/services em vez do adaptador.' }] },
      ],
    },
  },
);
