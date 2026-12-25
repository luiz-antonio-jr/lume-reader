const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      'dist/**',
      'screens/**',
      'tailwind.config.js',
      'src/infrastructure/epub/vendor-scripts.ts',
      'src/infrastructure/epub/sample-book-data.ts',
    ],
  },
]);
