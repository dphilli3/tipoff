import nextConfig from 'eslint-config-next'

export default [
  ...nextConfig,
  {
    rules: {
      // JSX copy with apostrophes and quotes doesn't need HTML entities
      'react/no-unescaped-entities': 'off',
    },
  },
]
