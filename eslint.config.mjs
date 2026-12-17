import js from '@eslint/js';
import globals from 'globals';

export default [
    {ignores: ['dist/']},
    js.configs.recommended,
    {
        files: ['**/*.js'],
        languageOptions: {ecmaVersion: 2024, sourceType: 'module', globals: {...globals.browser}},
        rules: {
            'no-var': 'error',
            'prefer-const': 'error',
            eqeqeq: ['error', 'always', {null: 'ignore'}],
            'no-unused-vars': ['error', {argsIgnorePattern: '^_', ignoreRestSiblings: true}],
        },
    },
    {files: ['scripts/**', 'test/**'], languageOptions: {globals: {...globals.node}}},
];
