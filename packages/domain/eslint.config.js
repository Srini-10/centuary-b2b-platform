import { library } from '@cz/config/eslint';

export default [...library, { files: ['scripts/**', 'test/**'], rules: { '@typescript-eslint/no-explicit-any': 'off' } }];
