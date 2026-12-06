/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        candle: { DEFAULT:'#d9973a', soft:'#f7e8cf' },
        nave: { DEFAULT:'#0a2233', 2:'#0f2d42', 3:'#163b55' },
        brand: { 50:'#eef6fa', 100:'#d6e9f3', 200:'#add2e6', 300:'#7cb6d4', 400:'#3f8fbb', 500:'#1474a6', 600:'#075f8f', 700:'#064f77', 800:'#063f5e', 900:'#0a2f45', 950:'#0a2233' },
        // Existing indigo utilities share the official Dobara blue scale.
        indigo: { 50:'#eef6fa', 100:'#d6e9f3', 200:'#add2e6', 300:'#7cb6d4', 400:'#3f8fbb', 500:'#1474a6', 600:'#075f8f', 700:'#064f77', 800:'#063f5e', 900:'#0a2f45', 950:'#0a2233' },
        slate: { 50:'#f4f5f2', 100:'#eaeeec', 200:'#d9dfe0', 300:'#bcc8cd', 400:'#74858f', 500:'#5c6d78', 600:'#4b5d69', 700:'#33464f', 800:'#1f323d', 900:'#13232f', 950:'#0a1822' },
        white: '#ffffff',
      },
      fontFamily: {
        display: ['"Bodoni Moda"', '"Bodoni 72"', 'Didot', 'Georgia', 'serif'],
        body: ['Figtree', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in':  'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.25s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'slide-up-sheet': 'slideUpSheet 0.3s cubic-bezier(0.32,0.72,0,1)',
      },
      keyframes: {
        fadeIn:       { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp:      { from: { transform: 'translateY(10px)', opacity: '0' }, to: { transform: 'translateY(0)', opacity: '1' } },
        scaleIn:      { from: { transform: 'scale(0.96)', opacity: '0' }, to: { transform: 'scale(1)', opacity: '1' } },
        slideUpSheet: { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.07), 0 1px 2px rgba(0,0,0,0.04)',
        'card-hover': '0 4px 16px rgba(0,0,0,0.09), 0 2px 6px rgba(0,0,0,0.05)',
        'modal': '0 20px 60px rgba(0,0,0,0.14), 0 8px 24px rgba(0,0,0,0.08)',
      },
    },
  },
  plugins: [],
}
