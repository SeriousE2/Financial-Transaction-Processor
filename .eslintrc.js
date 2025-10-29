module.exports = {
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  extends: [
    'eslint:recommended'
  ],
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module'
  },
  rules: {
    '@typescript-eslint/no-unused-vars': 'error',
    '@typescript-eslint/no-explicit-any': 'error',
    'no-console': 'off', // Allow console statements for CLI
    'prefer-const': 'warn', // Changed from 'error' to 'warn'
    'no-var': 'error'
  },
  env: {
    node: true,
    es6: true,
    jest: true
  }
};
