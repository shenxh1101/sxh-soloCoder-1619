/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        rose: {
          50: "#FDF8F5",
          100: "#FAEDE8",
          200: "#F5D5CE",
          300: "#E8B4B8",
          400: "#D89A9E",
          500: "#C47A80",
        },
        leaf: {
          50: "#F4F8EF",
          100: "#E5EFDA",
          500: "#7BA05B",
          600: "#5E8244",
        },
        warm: {
          300: "#F0C6A8",
          500: "#E8A87C",
          600: "#D48A5C",
        },
        cream: "#FDF8F5",
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', "Georgia", "serif"],
        sans: ['"Noto Sans SC"', "-apple-system", "sans-serif"],
      },
      animation: {
        "pulse-soft": "pulse-soft 2s ease-in-out infinite",
      },
      keyframes: {
        "pulse-soft": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(232, 168, 124, 0.4)" },
          "50%": { boxShadow: "0 0 0 8px rgba(232, 168, 124, 0)" },
        },
      },
    },
  },
  plugins: [],
};
