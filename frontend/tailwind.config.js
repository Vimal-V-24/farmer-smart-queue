/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        field: {
          50: '#f4f7f2',
          100: '#e4ebde',
          200: '#c7d6bb',
          300: '#a2bd8d',
          400: '#7d9f66',
          500: '#5f8449',
          600: '#496737',
          700: '#39512c',
          800: '#1f4a3d',
          900: '#16332b',
          950: '#0d2019',
        },
        wheat: {
          50: '#fdf8ec',
          100: '#faedc9',
          200: '#f4da93',
          300: '#eec25c',
          400: '#e6a938',
          500: '#d6922a',
          600: '#b57221',
          700: '#8f551f',
          800: '#74441f',
          900: '#61391e',
        },
        earth: {
          50: '#fbf9f4',
          100: '#f3efe4',
          900: '#1c2620',
        },
      },
      fontFamily: {
        display: ['"Spectral"', 'serif'],
        body: ['"Manrope"', 'sans-serif'],
        token: ['"Space Mono"', 'monospace'],
      },
      boxShadow: {
        ticket: '0 1px 2px rgba(28,38,32,0.06), 0 8px 24px -8px rgba(28,38,32,0.18)',
      },
    },
  },
  plugins: [],
};
