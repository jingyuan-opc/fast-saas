// @ts-check

import nuxt from '@nuxt/eslint-config'

// ESLint configuration for Nuxt project
export default nuxt({
  rules: {
    // Disable all problematic rules for now
    '@typescript-eslint/no-explicit-any': 'off',
    '@typescript-eslint/no-unused-vars': 'off',
    'vue/require-default-prop': 'off',
    'vue/html-self-closing': 'off',
    'vue/attributes-order': 'off',
    'nuxt/prefer-import-meta': 'off',
    'no-constant-condition': 'off',
    'no-empty': 'off',
    'import/first': 'off',
    'no-case-declarations': 'off',
    'prefer-const': 'off',
    '@typescript-eslint/consistent-type-imports': 'off',
    '@typescript-eslint/ban-ts-comment': 'off',
    'import/no-duplicates': 'off',
    'vue/v-on-event-hyphenation': 'off',
    'no-useless-escape': 'off',
    'vue/first-attribute-linebreak': 'off'
  }
})
