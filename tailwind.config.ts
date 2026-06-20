import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        grass: "#2F7D46",
        fjord: "#1D5C63",
        ink: "#17211B",
        paper: "#F6F4EE",
        line: "#DDD8CB",
        sun: "#F2B84B",
        brick: "#B94E48"
      },
      boxShadow: {
        soft: "0 10px 30px rgba(23, 33, 27, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
