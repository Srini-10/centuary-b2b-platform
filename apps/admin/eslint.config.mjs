import { next } from '@cz/config/eslint-next';

// public/ holds the connector bundle, which esbuild writes; its require() calls are not this app's source.
const config = [...next, { ignores: ['public/**'] }];

export default config;
