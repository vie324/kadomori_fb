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
        // 高級感のあるゴールドパレット
        gold: {
          50: "#fbf8ef",
          100: "#f6efd8",
          200: "#ecdcab",
          300: "#e0c478",
          400: "#d4af37", // メタリックゴールド
          500: "#c9a227",
          600: "#b8860b", // ダークゴールド
          700: "#946a13",
          800: "#7a5616",
          900: "#674917",
        },
        // ダークチャコール（ナビ・ヘッダー用）
        charcoal: {
          700: "#2a2620",
          800: "#211d17",
          900: "#17140f",
        },
        cream: {
          50: "#fdfbf6",
          100: "#faf7f0",
          200: "#f3ecdf",
        },
      },
      fontFamily: {
        serif: ['"Noto Serif JP"', "serif"],
        sans: ['"Noto Sans JP"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        gold: "0 4px 20px -4px rgba(184, 134, 11, 0.25)",
        "gold-lg": "0 12px 36px -8px rgba(184, 134, 11, 0.3)",
        soft: "0 2px 12px -2px rgba(23, 20, 15, 0.08)",
      },
      backgroundImage: {
        "gold-gradient":
          "linear-gradient(135deg, #d4af37 0%, #c9a227 45%, #b8860b 100%)",
        "gold-sheen":
          "linear-gradient(120deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.45) 50%, rgba(255,255,255,0) 70%)",
        "charcoal-gradient":
          "linear-gradient(180deg, #211d17 0%, #17140f 100%)",
      },
      keyframes: {
        "fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        sheen: {
          "0%": { transform: "translateX(-120%)" },
          "100%": { transform: "translateX(120%)" },
        },
        "count-pop": {
          "0%": { transform: "scale(0.8)", opacity: "0" },
          "60%": { transform: "scale(1.05)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
      },
      animation: {
        "fade-in-up": "fade-in-up 0.5s ease-out both",
        "fade-in": "fade-in 0.4s ease-out both",
        sheen: "sheen 1.1s ease-in-out",
        "count-pop": "count-pop 0.5s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
