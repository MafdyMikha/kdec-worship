/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: { 50:'#eef6fa', 100:'#d6e9f3', 200:'#add2e6', 300:'#7cb6d4', 400:'#2f7aa3', 500:'#1474a6', 600:'#075f8f', 700:'#064f77', 800:'#063f5e', 900:'#0a2f45', 950:'#0a2233' },
        // Existing indigo utilities share the official Dobara blue scale.
        indigo: { 50:'#eef6fa', 100:'#d6e9f3', 200:'#add2e6', 300:'#7cb6d4', 400:'#2f7aa3', 500:'#1474a6', 600:'#075f8f', 700:'#064f77', 800:'#063f5e', 900:'#0a2f45', 950:'#0a2233' },
        slate: { 50:'#f5f6f7', 100:'#eef0f2', 200:'#e1e5e8', 300:'#c9d1d6', 400:'#61727d', 500:'#4f606c', 600:'#4b5d69', 700:'#33464f', 800:'#1f323d', 900:'#13232f', 950:'#0a1822' },
        white: '#ffffff',
      },
      fontFamily: {
        display: ['"IBM Plex Sans"', '"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        body: ['"IBM Plex Sans"', '"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'Menlo', 'Consolas', 'monospace'],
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
