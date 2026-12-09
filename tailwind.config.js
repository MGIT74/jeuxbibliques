/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#18191f',
          light: '#202128',
          dark: '#09090b',
        },
        parchment: {
          DEFAULT: '#f5f5f7',
          dim: '#e9e9ee',
        },
        gold: {
          DEFAULT: '#D4A537',
          bright: '#E6BE5A',
          dim: '#A9812A',
        },
        lapis: {
          DEFAULT: '#3b5ba5',
          bright: '#87b0ff',
          dim: '#2C4480',
        },
        coral: {
          DEFAULT: '#E8735C',
          bright: '#F08A72',
          dim: '#C55C47',
        },
      },
      fontFamily: {
        display: ['Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
        sans: ['Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
      },
      borderRadius: {
        seal: '999px',
        tile: '1.25rem',
      },
      boxShadow: {
        seal: '0 0 0 3px rgba(212,165,55,0.35), 0 8px 20px -6px rgba(26,35,51,0.45)',
        tile: '0 8px 26px -14px rgba(12,13,20,0.28)',
      },
      animation: {
        'bounce-slow': 'bounce 2s infinite',
        'pulse-slow': 'pulse 3s infinite',
        shimmer: 'shimmer 2.5s ease-in-out infinite',
      },
      keyframes: {
        shimmer: {
          '0%, 100%': { opacity: 0.55 },
          '50%': { opacity: 1 },
        },
      },
    },
  },
  plugins: [],
};
