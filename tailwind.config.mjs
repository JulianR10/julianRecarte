/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}"],
  theme: {
    extend: {
      colors: {
        copy: "#1A1613",
        // Beige de la marca fijo: --bg-hex cambia con el tema; este no (texto de la hoja naranja de la v2).
        beige: "#E8E0D0",
        accent: {
          orange: "#FF5C2B",
          warm: "#FF7A4F",
          pastel: "#FFB088",
          // Naranja quemado fijo: el valor de accent-ink en claro, sin el cambio del tema (fondo de la hoja de la v2).
          burnt: "#B33A0E",
          // Tinta para texto (cambian con el tema vía globals.css: en oscuro = orange).
          ink: "var(--clr-accent-ink)",
          deep: "var(--clr-accent-deep)",
        },
        dark: {
          card: "#252525",
          copy: "#F0F0F0",
          muted: "#A8A8A8",
        },
      },
      // Sombras de tarjeta (Projects, Process): reposo + hover. Controles flotantes usan shadow-lg/md.
      boxShadow: {
        card: "0 4px 20px rgba(26, 22, 19, 0.05)",
        "card-hover": "0 24px 48px -16px rgba(26, 22, 19, 0.14)",
      },
    },
  },
  plugins: [],
};
