/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{jsx,js,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        sans: ['"DM Sans"', 'sans-serif'],
      },
      colors: {
        brand: { DEFAULT: '#f59e0b', light: '#fbbf24', dark: '#d97706' },
        s900: '#09090b',
        s800: '#111113',
        s700: '#18181b',
        s600: '#27272a',
        s500: '#3f3f46',
      },
      keyframes: {
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.97)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'translateX(-50%) translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateX(-50%) translateY(0)' },
        },
      },
      animation: {
        'slide-up': 'slide-up 0.35s cubic-bezier(0.34,1.56,0.64,1)',
        'pop-in': 'pop-in 0.35s cubic-bezier(0.34,1.56,0.64,1)',
      },
    },
  },
  plugins: [],
}
