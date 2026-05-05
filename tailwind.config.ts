import type { Config } from "tailwindcss";
import { colorPalette } from "./src/assets/colorPalette";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/composedComponents/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  corePlugins: {
    preflight: false,
  },
  important: "#__next",
  theme: {
    extend: {
      colors: {
        primary: colorPalette.primary,
        secondary: colorPalette.secondary,
        neutral: colorPalette.neutral,
        success: colorPalette.success,
        warning: colorPalette.warning,
        danger: colorPalette.danger,
        surface: colorPalette.surface,
      },
    },
  },
  plugins: [],
};

export default config;
