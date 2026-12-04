import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

// Dependency rule (Architecture §5): views/ -> components/ -> domain/.
// domain/ imports nothing from the UI; components/ never import views/.
const UI_ONLY = {
  group: [
    'react',
    'react/*',
    'react-dom',
    'react-dom/*',
  ],
  message: 'src/domain/ must stay framework-free (Architecture §5, P4).',
};
const UI_LAYERS = {
  group: [
    '**/components',
    '**/components/**',
    '**/views',
    '**/views/**',
    '**/state',
    '**/state/**',
    '**/styles/**',
    '**/App',
    '**/main',
  ],
  message: 'src/domain/ must not import UI code (Architecture §5 dependency rule).',
};
const VIEWS = {
  group: ['**/views', '**/views/**'],
  message: 'components/ must not import views/ (Architecture §5 dependency rule).',
};

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'playwright-report', 'test-results'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: { ...reactHooks.configs.recommended.rules },
  },
  {
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [UI_ONLY, UI_LAYERS] }] },
  },
  {
    files: ['src/components/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [VIEWS] }] },
  },
);
