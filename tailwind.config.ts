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
        obsidian: {
          950: "#050811",
          900: "#090e1c",
          800: "#10182b",
          700: "#18233d",
          600: "#243354",
        },
        gold: {
          300: "#f7de94",
          400: "#ecc45e",
          500: "#d4a337",
          600: "#a87c1e",
        },
        blueTeam: {
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
        },
        redTeam: {
          400: "#fb7185",
          500: "#ef4444",
          600: "#dc2626",
        },
      },
      boxShadow: {
        "gold-glow": "0 0 24px rgba(212, 163, 55, 0.22)",
        "blue-glow": "0 0 20px rgba(59, 130, 246, 0.25)",
        "red-glow": "0 0 20px rgba(239, 68, 68, 0.25)",
      },
    },
  },
  plugins: [],
};

export default config;
