/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        azota: {
          50: '#f5f7ff',
          100: '#eef0fb',
          200: '#dbe3f6',
          300: '#8ea4e1',
          400: '#5c7ad1',
          500: '#3355bf',
          600: '#2b3ba6',
          700: '#1e3faf',
          800: '#1a3695',
          900: '#152b78',
        },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
