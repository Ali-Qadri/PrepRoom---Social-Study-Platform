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
        sans: ["var(--font-manrope)", "system-ui", "sans-serif"],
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
        success:          "#4ADE80",
        "success-muted":  "#166534",
        warning:          "#FBBF24",
        "warning-muted":  "#92400E",
        error:            "#F87171",
        "error-muted":    "#7F1D1D",
      },
      borderRadius: {
        DEFAULT: "12px",
        sm:  "8px",
        md:  "12px",
        lg:  "16px",
        xl:  "20px",
      },
      boxShadow: {
        card:     "0 1px 3px rgba(0,0,0,0.3), 0 1px 2px rgba(0,0,0,0.2)",
        elevated: "0 4px 16px rgba(0,0,0,0.4)",
        focus:    "0 0 0 2px rgba(13,148,136,0.4)",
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
