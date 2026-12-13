/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F7F4EC',
        card: '#FCFBF7',
        ink: '#1C201D',
        muted: '#5B625D',
        rule: '#DCD5C7',
        forest: {
          DEFAULT: '#1D4D3C',
          hover: '#153A2D',
          soft: '#EAF1ED',
        },
        danger: {
          DEFAULT: '#8C2D2D',
          soft: '#F8ECEC',
        },
      },
      fontFamily: {
        serif: ['Newsreader', 'Georgia', 'Cambria', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
