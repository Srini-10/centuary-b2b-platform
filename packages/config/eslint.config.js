import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export const ignores = { ignores: ['**/dist/**', '**/.next/**', '**/next-env.d.ts', '**/*.gen.ts', '**/generated/**'] };

const unused = {
  rules: {
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true }],
  },
};

export const node = [
  ignores,
  js.configs.recommended,
  ...tseslint.configs.recommended,
  unused,
  { languageOptions: { globals: globals.node } },
];

export const library = [ignores, js.configs.recommended, ...tseslint.configs.recommended, unused];
