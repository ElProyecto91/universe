export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      opacity: {
        '92': '0.92',
        '88': '0.88',
        '85': '0.85',
      },
      backgroundColor: {
        'page': '#080010',
      },
      fontFamily: {
        // Solo la portada la usa (se descarga desde nuestro propio dominio, no desde Google Fonts)
        display: ['"Cormorant Garamond"', 'Georgia', '"Times New Roman"', 'serif'],
      },
    },
  },
  plugins: [],
}
