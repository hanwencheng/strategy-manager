/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#F1B90A',
        secondary: '#E6A800',
        accent: '#FDB400',
        warning: '#FF8C00',
        danger: '#DA373B',
        success: '#91F4B5',
        light: '#FFFFFF',
        dark: {
          100: '#1a1a1a',
          200: '#2a2a2a',
          300: '#3a3a3a',
          400: '#4a4a4a',
          500: '#5a5a5a',
        }
      },
      fontFamily: {
        'poppins': ['Poppins', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #F1B90A 0%, #E6A800 100%)',
        'gradient-accent': 'linear-gradient(135deg, #FDB400 0%, #FF8C00 100%)',
      }
    },
  },
  plugins: [],
}