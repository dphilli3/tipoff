import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Themeable colors — read from CSS variables so light/dark mode works.
        // Format: space-separated RGB channels → enables Tailwind opacity modifiers
        // e.g. bg-bg/50 → rgb(var(--color-bg) / 0.5)
        bg:          'rgb(var(--color-bg) / <alpha-value>)',
        surface:     'rgb(var(--color-surface) / <alpha-value>)',
        'surface-2': 'rgb(var(--color-surface-2) / <alpha-value>)',
        border:      'rgb(var(--color-border) / <alpha-value>)',
        'border-2':  'rgb(var(--color-border-2) / <alpha-value>)',
        text: {
          DEFAULT:   'rgb(var(--color-text) / <alpha-value>)',
          secondary: 'rgb(var(--color-text-secondary) / <alpha-value>)',
          muted:     'rgb(var(--color-text-muted) / <alpha-value>)',
        },
        // Brand colors — fixed across themes
        accent: {
          DEFAULT: '#ff4d2e',
          hover:   '#ff3a18',
          muted:   'rgba(255, 77, 46, 0.15)',
        },
        gold: {
          DEFAULT: '#fbbf24',
          muted:   'rgba(251, 191, 36, 0.15)',
        },
        success: '#22c55e',
        warning: '#f59e0b',
        error:   '#ef4444',
        info:    '#3b82f6',
      },
      fontFamily: {
        display: ['var(--font-bebas)', 'Impact', 'sans-serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'monospace'],
      },
      spacing: {
        'safe-bottom': 'env(safe-area-inset-bottom)',
        'safe-top': 'env(safe-area-inset-top)',
      },
      minHeight: {
        touch: '44px',
        'touch-lg': '60px',
      },
      animation: {
        'pulse-dot': 'pulse-dot 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-up': 'fade-up 0.5s ease-out forwards',
        'fade-in': 'fade-in 0.3s ease-out forwards',
        'slide-up': 'slide-up 0.4s ease-out forwards',
        shimmer: 'shimmer 2s linear infinite',
      },
      keyframes: {
        'pulse-dot': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.3' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'accent-glow': 'radial-gradient(ellipse at center, rgba(255,77,46,0.15) 0%, transparent 70%)',
        shimmer: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.05), transparent)',
      },
      boxShadow: {
        'accent-sm': '0 0 10px rgba(255, 77, 46, 0.3)',
        accent: '0 0 20px rgba(255, 77, 46, 0.4)',
        'accent-lg': '0 0 40px rgba(255, 77, 46, 0.5)',
        'gold-sm': '0 0 10px rgba(251, 191, 36, 0.3)',
      },
    },
  },
  plugins: [],
}

export default config
