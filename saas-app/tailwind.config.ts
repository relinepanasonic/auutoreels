import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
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
