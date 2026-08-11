/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border: "hsl(240 6% 16%)",
        input: "hsl(240 6% 16%)",
        ring: "hsl(256 90% 66%)",
        background: "hsl(240 10% 4%)",
        foreground: "hsl(0 0% 98%)",
        muted: { DEFAULT: "hsl(240 5% 12%)", foreground: "hsl(240 5% 65%)" },
        card: { DEFAULT: "hsl(240 8% 7%)", foreground: "hsl(0 0% 98%)" },
        popover: { DEFAULT: "hsl(240 8% 8%)", foreground: "hsl(0 0% 98%)" },
        primary: {
          DEFAULT: "hsl(256 90% 66%)",
          foreground: "hsl(0 0% 100%)",
        },
        accent: {
          DEFAULT: "hsl(190 90% 55%)",
          foreground: "hsl(240 10% 4%)",
        },
        success: "hsl(142 70% 45%)",
        warning: "hsl(38 92% 55%)",
        danger: "hsl(0 75% 60%)",
      },
      borderRadius: {
        lg: "0.85rem",
        md: "0.6rem",
        sm: "0.4rem",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.4s ease-out both",
        shimmer: "shimmer 1.5s infinite",
      },
    },
  },
  plugins: [],
};
