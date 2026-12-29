/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bao: {
          orange: '#DA7A47',
          'orange-hover': '#C56837',
          charcoal: '#20201F',
          background: '#FEFEFE',
          cream: '#EDE7D4',
          surface: '#F4F4F3',
          border: '#C3BDB9',
          secondary: '#5D5B5A',
          muted: '#909192',
        },
        brand: {
          50: '#FDF5EF',
          100: '#F9E6D8',
          200: '#F2C9AE',
          300: '#E8A57D',
          400: '#E08C5E',
          500: '#DA7A47',
          600: '#C56837',
          700: '#A35229',
          800: '#824222',
          900: '#68361E',
          950: '#3D1E10',
        },
      },
    },
  },
  plugins: [],
};
