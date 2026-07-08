/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#14231F",
        canvas: "#F6F5F0",
        panel: "#FFFFFF",
        forest: "#1F5C4F",
        forestDark: "#153F37",
        amber: "#D97B29",
        clay: "#B5482B",
        mist: "#E4E7E1",
        line: "#D8DAD2",
      },
      fontFamily: {
        display: ["'Fraunces'", "serif"],
        body: ["'Inter'", "sans-serif"],
      },
      boxShadow: {
        soft: "0 2px 16px rgba(20, 35, 31, 0.06)",
      },
    },
  },
  plugins: [],
};
