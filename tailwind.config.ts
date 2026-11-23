import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      colors: {
        // All colors reference CSS variables so dark/light themes work automatically
        background: "var(--color-background)",
        sidebar:    "var(--color-sidebar)",
        card:       "var(--color-card)",
        elevated:   "var(--color-elevated)",
        border:     "var(--color-border)",
        accent: {
          DEFAULT: "var(--color-accent)",
          light:   "var(--color-accent-light)",
          hover:   "var(--color-accent-hover)",
          muted:   "var(--color-accent-muted)",
        },
        text: {
          primary:   "var(--color-text-primary)",
          secondary: "var(--color-text-secondary)",
          muted:     "var(--color-text-muted)",
        },
        surface:    "var(--color-surface)",
        sunken:     "var(--color-sunken)",
        ink:        "var(--color-ink)",
        inverse:    "var(--color-inverse)",
        tile: {
          lavender: "var(--tile-lavender)",
          mint:     "var(--tile-mint)",
          butter:   "var(--tile-butter)",
          peach:    "var(--tile-peach)",
          sky:      "var(--tile-sky)",
          rose:     "var(--tile-rose)",
          stone:    "var(--tile-stone)",
        },
        success:          "var(--color-success)",
        "success-muted":  "var(--color-online-muted)",
        warning:          "var(--color-warning)",
        "warning-muted":  "var(--color-break-muted)",
        error:            "var(--color-error)",
        "error-muted":    "var(--color-destructive-muted)",
      },
      borderRadius: {
        DEFAULT: "14px",
        sm:  "10px",
        md:  "14px",
        lg:  "20px",
        xl:  "24px",
        "2xl": "28px",
      },
      boxShadow: {
        card:     "var(--shadow-card)",
        elevated: "var(--shadow-float)",
        focus:    "0 0 0 2px var(--color-ring)",
      },
      animation: {
        "fade-in":       "fadeIn 0.2s ease-out",
        "slide-up":      "slideUp 0.3s ease-out",
        "slide-in-right":"slideInRight 0.3s ease-out",
        "pulse-soft":    "pulseSoft 2s ease-in-out infinite",
        "spin-slow":     "spin 3s linear infinite",
      },
      keyframes: {
        fadeIn: {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%":   { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideInRight: {
          "0%":   { opacity: "0", transform: "translateX(16px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%":      { opacity: "0.6" },
        },
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
