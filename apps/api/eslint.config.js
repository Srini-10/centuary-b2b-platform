import { node } from '@cz/config/eslint';

export default [
  ...node,
  { ignores: ['openapi.json'] },
  {
    files: ['src/database/seed.ts', 'test/**', 'src/**/*.test.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },
];
