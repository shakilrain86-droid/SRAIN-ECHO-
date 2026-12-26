import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', '.playwright-cli/**/*', 'dev-dist/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
