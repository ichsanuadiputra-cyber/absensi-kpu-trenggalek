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
        kpu: {
          maroon: "#8B1A1A",
          "maroon-dark": "#6B1111",
          "maroon-light": "#B91C1C",
          "maroon-soft": "#FEF2F2",
          dark: "#1F2937",
          charcoal: "#111827",
          slate: "#4B5563",
          muted: "#6B7280",
          border: "#E5E7EB",
          surface: "#F8FAFC",
        },
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 2px 12px -2px rgba(17, 24, 39, 0.06)",
        nav: "0 -4px 20px -4px rgba(17, 24, 39, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
