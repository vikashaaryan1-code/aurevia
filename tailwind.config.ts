import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#041E42",
          900: "#02122B",
          800: "#041E42",
          700: "#0A2E66",
          600: "#14428A",
        },
        teal: {
          brand: "#073B4C",
          deep: "#042533",
          mid: "#0C546B",
          soft: "#EAF4F8",
        },
        emerald: {
          brand: "#127A4B",
          hover: "#0D5E39",
          light: "#E8F6EE",
          border: "#A7DFC0",
        },
        gold: {
          brand: "#D49B27",
          light: "#F3D37A",
          dark: "#9E7014",
          soft: "#FFF9E8",
          border: "#EED28A",
        },
        canvas: "#F7FAFF",
        ink: "#041E42",
      },
      fontFamily: {
        sans: [
          "Inter",
          "var(--font-inter)",
          "Noto Sans Devanagari",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 3px rgba(7, 26, 36, 0.06), 0 1px 2px rgba(7, 26, 36, 0.04)",
        elevated: "0 10px 30px -10px rgba(7, 26, 36, 0.14)",
        glass: "0 8px 32px rgba(7, 26, 36, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
