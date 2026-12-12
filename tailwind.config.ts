import type { Config } from "tailwindcss";

/**
 * Rupa Feeds UI palette: primary #0504AA (pond-700) with lighter / darker
 * shades, plus white. Every page reads from here. The homepage 3D pond does
 * NOT use these tokens — its water, light and fog colours live in
 * src/components/3d and are independent of the site theme.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0E1A17",
        pond: {
          950: "#020250",
          900: "#030378",
          800: "#04048F",
          700: "#0504AA",
          500: "#2F2EE0",
          300: "#A8A7F7",
          100: "#E9E9FE",
        },
        /** Accent taken from the gold crown in the Rupa logo — use sparingly. */
        gold: {
          200: "#F3E6C4",
          300: "#E8CF8E",
          400: "#D8B565",
          500: "#C39A42",
          600: "#9E7A2E",
        },
        /**
         * Dashboard accent, themed with CSS variables (globals.css): navy in the
         * admin, neutral charcoal inside `.theme-billing`. Shared dashboard UI
         * uses `dash-*` so one component set serves both.
         */
        dash: {
          ...Object.fromEntries([50, 100, 300, 500, 600, 700, 800, 900, 950].map((n) => [n, `rgb(var(--dash-${n}) / <alpha-value>)`])),
          /** Small uppercase kickers above page titles. */
          kicker: "rgb(var(--dash-kicker) / <alpha-value>)",
        },
        mist: "#F4F1EA",
        sand: "#E8E1D2",
      },
      fontFamily: {
        display: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
        sans: ["Manrope", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        /** Dashboards (admin + billing): Inter, loaded with next/font in their layouts. */
        ui: ["var(--font-ui)", "Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      letterSpacing: { brand: "0.32em" },
      /** Content width for every section and the navbar/footer. */
      maxWidth: { site: "1440px" },
    },
  },
  plugins: [],
};
export default config;
