/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        fintech: {
          bg: '#0B132B',
          card: '#1C2541',
          surface: '#1E293B',
          border: '#334155',
          primary: '#3B82F6',
          accent: '#60A5FA',
          danger: '#EF4444',
          warning: '#F59E0B',
          success: '#10B981',
          info: '#06B6D4'
        }
      }
    },
  },
  plugins: [],
}
