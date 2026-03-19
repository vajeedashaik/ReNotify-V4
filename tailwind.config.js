/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#0a0f1e',
          secondary: '#111827',
          tertiary: '#1a2235',
          card: '#1f2d45',
        },
        border: { DEFAULT: '#2a3a55', strong: '#3a4f70' },
        brand: {
          blue: '#4f8ef7',
          teal: '#2dd4bf',
          amber: '#f59e0b',
          purple: '#a78bfa',
        },
      },
      fontFamily: {
        display: ['Syne', 'sans-serif'],
        body: ['DM Sans', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
