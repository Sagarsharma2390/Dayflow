/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#1e293b',
          800: '#334155',
        },
        primary: {
          500: '#3b82f6',
        }
      }
    },
  },
  plugins: [],
}
