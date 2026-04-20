/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['IBM Plex Sans', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace'],
        display: ['Space Grotesk', 'sans-serif']
      },
      boxShadow: {
        panel: '0 10px 30px rgba(12, 19, 36, 0.12)',
        glow: '0 0 0 1px rgba(59,130,246,0.25), 0 16px 45px rgba(59,130,246,0.22)'
      },
      keyframes: {
        rise: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        }
      },
      animation: {
        rise: 'rise 360ms ease-out both'
      }
    }
  },
  plugins: []
};