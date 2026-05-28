/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      animation: {
        'in': 'animate-in 0.2s ease-out',
        'fade-in': 'fade-in 0.15s ease-out',
        'zoom-in': 'zoom-in 0.15s ease-out',
      },
    },
  },
  plugins: [],
};
