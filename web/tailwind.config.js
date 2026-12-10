/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F4F6F2',
        line: '#E4E8E2',
        ink: { DEFAULT: '#0B1512', soft: '#16261F', muted: '#5C6B64' },
        lime: { DEFAULT: '#C9F26B', soft: '#EDFAD2', dark: '#9FD33F' },
        moss: { DEFAULT: '#0E9F6E', soft: '#E6F6EF' },
        amber: { DEFAULT: '#B4690B', soft: '#FCF0DE' },
        rose: { DEFAULT: '#C03A35', soft: '#FBEAE9' },
      },
      fontFamily: {
        sans: [
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(11, 21, 18, 0.04)',
        lift: '0 12px 32px -16px rgba(11, 21, 18, 0.22)',
      },
      borderRadius: { '2xl': '1rem', '3xl': '1.5rem' },
    },
  },
  plugins: [],
};
