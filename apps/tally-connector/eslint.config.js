import { library } from '@cz/config/eslint';

export default [...library, { ignores: ['release/', 'deliverable/', 'dist/'] }];
