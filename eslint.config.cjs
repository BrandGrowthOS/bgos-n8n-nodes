const tsParser = require('@typescript-eslint/parser');

module.exports = [
  { ignores: ['node_modules/**', 'dist/**', 'gulpfile.js'] },
  {
    files: ['nodes/**/*.ts', 'credentials/**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: './tsconfig.json',
      },
    },
    rules: {},
  },
];
