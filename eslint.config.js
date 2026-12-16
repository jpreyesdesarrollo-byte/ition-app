import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

/**
 * Límites entre capas. La regla completa (incluidas las dependencias
 * circulares) también la verifica `src/test/arquitectura.test.ts`.
 *
 *   core     → no conoce domain, features, apps ni demo
 *   domain   → sin React, sin Supabase, sin core/features/apps
 *   features → no conoce apps ni demo
 *   lib      → utilidades genéricas: no conoce ninguna capa
 *   apps     → compone todo lo anterior
 */
const SUPABASE = '@supabase/supabase-js'
const MENSAJE_SUPABASE = 'Supabase se usa solo a través de @/core/supabase.'
const capa = (nombres) => nombres.flatMap((n) => [`@/${n}`, `@/${n}/*`])

const reglaImports = (patrones, mensaje, paquetes = []) => ({
  'no-restricted-imports': [
    'error',
    {
      paths: paquetes.map((name) => ({ name, message: name === SUPABASE ? MENSAJE_SUPABASE : mensaje })),
      patterns: [
        ...(patrones.length ? [{ group: patrones, message: mensaje }] : []),
        { group: ['../../*'], message: 'Entre carpetas, importá con el alias @/ para que se vean las capas.' },
        ...(paquetes.length ? [{ group: paquetes.map((p) => `${p}/*`), message: mensaje }] : []),
      ],
    },
  ],
})

export default tseslint.config(
  { ignores: ['dist', 'dist-pagina', 'dist-ios', 'ios', 'node_modules', 'playwright-report', 'test-results', 'coverage'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2023, globals: { ...globals.browser } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  // Supabase solo se importa desde core/supabase: el resto pide el cliente ahí.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/core/supabase/**'],
    rules: reglaImports([], 'Supabase se usa a través de @/core/supabase.', ['@supabase/supabase-js']),
  },
  {
    files: ['src/core/**/*.{ts,tsx}'],
    ignores: ['src/core/supabase/**'],
    rules: reglaImports(capa(['domain', 'features', 'apps', 'demo']), 'core no puede depender de domain, features, apps ni demo.', ['@supabase/supabase-js']),
  },
  {
    files: ['src/core/supabase/**/*.{ts,tsx}'],
    rules: reglaImports(capa(['domain', 'features', 'apps', 'demo']), 'core no puede depender de domain, features, apps ni demo.'),
  },
  {
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: reglaImports(
      capa(['core', 'features', 'apps', 'demo']),
      'domain contiene reglas de negocio puras: sin React, sin Supabase y sin otras capas.',
      ['react', 'react-dom', 'react-router', '@tanstack/react-query', '@supabase/supabase-js'],
    ),
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: reglaImports(capa(['apps', 'demo']), 'features no conoce las apps ni los datos de demostración.', ['@supabase/supabase-js']),
  },
  {
    files: ['src/lib/**/*.{ts,tsx}'],
    rules: reglaImports(capa(['core', 'domain', 'features', 'apps', 'demo']), 'lib son utilidades genéricas: no depende de ninguna capa.', ['@supabase/supabase-js']),
  },
  {
    files: ['src/demo/**/*.{ts,tsx}'],
    rules: reglaImports(capa(['apps']), 'demo no conoce las apps.', ['@supabase/supabase-js']),
  },
  {
    files: ['*.config.{js,ts}', 'tests/**/*.ts'],
    languageOptions: { globals: { ...globals.node } },
  },
)
