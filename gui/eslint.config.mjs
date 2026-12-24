import angular from 'angular-eslint';
import {defineConfig} from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
  {
    files: ['**/*.ts'],
    extends: [angular.configs.tsRecommended],
    languageOptions: {parser: tseslint.parser},
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/component-selector': ['error', {prefix: 'app', style: 'kebab-case', type: 'element'}],
      '@angular-eslint/directive-selector': ['error', {prefix: 'app', style: 'camelCase', type: 'attribute'}],
      // the app is built on NgModules and constructor injection
      '@angular-eslint/prefer-standalone': 'off',
      '@angular-eslint/prefer-inject': 'off',
      // the components change plain fields in subscriptions, OnPush would not notice
      '@angular-eslint/prefer-on-push-component-change-detection': 'off',
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended],
  },
]);
