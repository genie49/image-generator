/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        app: {
          bg: '#0d0d0c',
          surface: '#171513',
          'surface-2': '#1f1c19',
          border: '#2a2724',
          'border-strong': '#3a3631',
          text: '#f1ebe0',
          muted: '#867f74',
          dim: '#5a544c',
          accent: '#ff6a1a',
          'accent-soft': '#ffa56b',
          danger: '#e8553e',
        },
      },
      fontFamily: {
        display: ['Fraunces', 'ui-serif', 'Georgia', 'serif'],
        sans: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      letterSpacing: {
        label: '0.18em',
        slab: '0.22em',
      },
    },
  },
  plugins: [],
};
