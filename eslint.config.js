import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettier from 'eslint-config-prettier';

export default [
  {
    // `**/` prefixes matter: nested checkouts (e.g. .claude/worktrees/*) carry
    // their own dist/ and would otherwise be linted as project source.
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      'coverage/**',
      '.lighthouseci/**',
      '.claude/**'
    ]
  },

  js.configs.recommended,

  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } }
    },
    settings: {
      // Preact speaks JSX with the automatic runtime; the React plugin is only
      // here for its JSX-aware rules (keys, variables used in JSX, ...).
      react: { version: '18.3' }
    },
    plugins: {
      react,
      'react-hooks': reactHooks,
      'jsx-a11y': jsxA11y
    },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      ...jsxA11y.configs.recommended.rules,

      // Safari/VoiceOver drops list semantics from lists styled with
      // list-style: none, so the explicit role is deliberate, not redundant.
      'jsx-a11y/no-redundant-roles': ['error', { ul: ['list'], ol: ['list'] }],

      // Preact uses real DOM attribute names: `class`, `stroke-width`.
      'react/no-unknown-property': 'off',
      'react/prop-types': 'off',
      'react/display-name': 'off',

      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'smart'],
      'prefer-const': 'error',
      'object-shorthand': 'warn'
    }
  },

  // Unit tests and Node-side config run under Node, never in a browser.
  {
    files: ['vite.config.js', 'eslint.config.js', 'scripts/**/*.{js,mjs}', '**/*.test.js'],
    languageOptions: {
      globals: { ...globals.node }
    },
    rules: {
      'no-console': 'off'
    }
  },

  // Must stay last: switches off every rule Prettier already handles.
  prettier
];
