import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        studio: {
          bg: "#070C14",
          card: "#0D1524",
          border: "#1E293B",
          emerald: "#10B981",
          gold: "#F5B82E",
        },
      },
    },
  },
  plugins: [],
};

export default config;
