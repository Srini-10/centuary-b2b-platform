import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import { ignores } from './eslint.config.js';

// Screens only compose @cz/ui: no inline styling, raw colours or direct UI-library imports.
const uiBoundary = {
  files: ['src/app/**/*.tsx', 'src/features/**/*.tsx'],
  ignores: ['src/app/layout.tsx'],
  rules: {
    'react/forbid-dom-props': ['error', { forbid: ['style', 'className'] }],
    'react/forbid-component-props': ['error', { forbid: ['style', 'className'] }],
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          { group: ['lucide-react', 'recharts', 'radix-ui', '@radix-ui/*'], message: 'Use the @cz/ui components.' },
          { group: ['@cz/*/src/*'], message: 'Import from the package entry.' },
        ],
      },
    ],
    'no-restricted-syntax': [
      'error',
      { selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]', message: 'Colours come from the @cz/ui tokens.' },
      { selector: String.raw`Literal[value=/^\d+(\.\d+)?(px|rem)$/]`, message: 'Sizes come from the @cz/ui tokens.' },
    ],
  },
};

export const next = [ignores, ...nextVitals, ...nextTs, uiBoundary];
