/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      // Mapped to semantic CSS variables so Light (Sunset Orange + White)
      // and Dark (Jet Black + Cerulean + Neon Rose) switch instantaneously everywhere.
      colors: {
        jet: 'rgb(var(--ca-bg-rgb) / <alpha-value>)',
        deep: 'rgb(var(--ca-surface-rgb) / <alpha-value>)',
        obsidian: 'rgb(var(--ca-elevated-rgb) / <alpha-value>)',
        edge: {
          DEFAULT: 'rgb(var(--ca-border-rgb) / <alpha-value>)',
          strong: 'rgb(var(--ca-border-strong-rgb) / <alpha-value>)',
        },
        cerulean: {
          DEFAULT: 'rgb(var(--ca-accent-base-rgb) / <alpha-value>)',
          electric: 'rgb(var(--ca-accent-rgb) / <alpha-value>)',
          dim: 'var(--ca-accent-dim)',
        },
        neonRose: {
          DEFAULT: 'rgb(var(--ca-accent2-rgb) / <alpha-value>)',
          soft: 'rgb(var(--ca-accent2-soft-rgb) / <alpha-value>)',
          dim: 'var(--ca-accent2-dim)',
        },
        softWhite: 'rgb(var(--ca-ink-rgb) / <alpha-value>)',
        mutedGrey: 'rgb(var(--ca-muted-rgb) / <alpha-value>)',
      },
      boxShadow: {
        cyber: 'var(--ca-shadow-card)',
        glowBlue: 'var(--ca-shadow-accent)',
        glowRose: 'var(--ca-shadow-accent2)',
      },
      keyframes: {
        gradientShift: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        pulseSlow: {
          '0%, 100%': { opacity: '0.65' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        gradient: 'gradientShift 8s ease infinite',
        gradientSlow: 'gradientShift 12s ease infinite',
        pulseSlow: 'pulseSlow 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
