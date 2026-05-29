/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Acentos (pode ajustar depois se quiser outra cor principal)
        primary: {
          DEFAULT: '#15803D',   // verde principal (botões / destaques)
          dark: '#15803D',      // hover
          light: '#272727',
        },
        success: '#16A34A',
        danger: '#F97373',
        warning: '#EAB308',

        // Tema dark com fundo #040404
        layout: '#080808',      // fundo geral
        sidebar: '#000000',     // sidebar igual ao fundo
        surface: '#121212',     // cards / painéis (um pouco mais claro)

        text: {
          primary: '#FFFFFF',   // texto principal branco
          secondary: '#E0E0E0', // texto secundário branco suave
        },

        border: {
          DEFAULT: '#2E2E2E',   // bordas em cinza escuro
        },
      },
      borderRadius: {
        xl: '18px',
      },
      boxShadow: {
        card: '0 18px 45px rgba(0, 0, 0, 0.8)', // sombra forte para destacar cards
      },
    },
  },
  plugins: [],
};