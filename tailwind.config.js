/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#1B5E20", // Verde principal
          light: "#4CAF50",  // Variación clara
          dark: "#0D3D12",   // Variación oscura
        },
        accent: {
          DEFAULT: "#81C784",
          dark: "#388E3C"
        }
      },
    },
  },
  plugins: [],
};
