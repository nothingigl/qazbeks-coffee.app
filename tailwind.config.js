/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        oat: "#FAF6F0",
        divider: "#E5D8C8",
        espresso: "#1E1613",
        "espresso-secondary": "#2B201B",
        caramel: "#C87D4B",
        "caramel-light": "#E09A64",
        evergreen: "#2D6A4F",
      },
    },
  },
  plugins: [],
};
