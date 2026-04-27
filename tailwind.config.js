/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        app: {
          bg: '#faf7f0',
          surface: '#ffffff',
          'surface-2': '#f1ece1',
          border: '#e3ddcf',
          'border-strong': '#b6ae9c',
          text: '#1a1714',
          muted: '#6b6457',
          dim: '#a8a08f',
          accent: '#d4480a',
          'accent-soft': '#ff7a35',
          danger: '#bf3a22',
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
