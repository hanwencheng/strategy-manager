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
        primary: '#AEFEC3',
        secondary: '#91F4B5',
        accent: '#FEE45D',
        warning: '#FFFF49',
        danger: '#DA373B',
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
        'gradient-primary': 'linear-gradient(135deg, #AEFEC3 0%, #91F4B5 100%)',
        'gradient-accent': 'linear-gradient(135deg, #FEE45D 0%, #FFFF49 100%)',
      }
    },
  },
  plugins: [],
}