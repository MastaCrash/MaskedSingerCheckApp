/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gray: {
          900: '#111827',
        },
        neon: {
          purple: '#b026ff', // Bright neon purple
          cyan: '#00ffff',   // Bright neon cyan
          pink: '#ff00ff',   // Bright neon pink
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        heading: ['Jost', 'sans-serif'],
      },
    },
  },
  plugins: [],
  darkMode: 'class',
}
