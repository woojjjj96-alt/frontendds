import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#f2f2f7",
        surface: "#ffffff",
        "surface-secondary": "#f9f9fb",
        "surface-tertiary": "#efeff4",

        "text-primary": "#1d1d1f",
        "text-secondary": "#48484a",
        "text-muted": "#8e8e93",
        "text-placeholder": "#aeaeb2",

        accent: {
          DEFAULT: "#0A84FF",
          light: "#409CFF",
          dark: "#0071E3",
          subtle: "rgba(10, 132, 255, 0.08)",
        },

        status: {
          safe: "#30D158",
          "safe-bg": "rgba(48, 209, 88, 0.10)",
          caution: "#FF9F0A",
          "caution-bg": "rgba(255, 159, 10, 0.10)",
          danger: "#FF453A",
          "danger-bg": "rgba(255, 69, 58, 0.10)",
        },

        border: {
          DEFAULT: "rgba(0, 0, 0, 0.06)",
          strong: "rgba(0, 0, 0, 0.12)",
        },

        separator: "rgba(60, 60, 67, 0.12)",
      },
      fontFamily: {
        sans: [
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          '"Helvetica Neue"',
          "Arial",
          "sans-serif",
        ],
      },
      fontSize: {
        "display": ["2.5rem", { lineHeight: "1.1", fontWeight: "700", letterSpacing: "-0.025em" }],
        "title-1": ["1.75rem", { lineHeight: "1.2", fontWeight: "700", letterSpacing: "-0.02em" }],
        "title-2": ["1.375rem", { lineHeight: "1.25", fontWeight: "600", letterSpacing: "-0.015em" }],
        "title-3": ["1.125rem", { lineHeight: "1.3", fontWeight: "600", letterSpacing: "-0.01em" }],
        "body-lg": ["1rem", { lineHeight: "1.5", fontWeight: "400" }],
        "body": ["0.9375rem", { lineHeight: "1.5", fontWeight: "400" }],
        "body-sm": ["0.8125rem", { lineHeight: "1.45", fontWeight: "400" }],
        "caption": ["0.75rem", { lineHeight: "1.4", fontWeight: "400" }],
      },
      spacing: {
        "0.5": "4px",
        "1": "8px",
        "1.5": "12px",
        "2": "16px",
        "2.5": "20px",
        "3": "24px",
        "4": "32px",
        "5": "40px",
        "6": "48px",
        "8": "64px",
        "10": "80px",
        "12": "96px",
      },
      borderRadius: {
        "sm": "8px",
        "DEFAULT": "12px",
        "md": "12px",
        "lg": "16px",
        "xl": "20px",
        "2xl": "24px",
        "3xl": "32px",
      },
      boxShadow: {
        "card": "0 2px 12px rgba(0, 0, 0, 0.08)",
        "card-hover": "0 4px 20px rgba(0, 0, 0, 0.12)",
        "elevated": "0 8px 32px rgba(0, 0, 0, 0.12)",
        "sheet": "0 -4px 24px rgba(0, 0, 0, 0.08)",
        "button": "0 1px 4px rgba(0, 0, 0, 0.06)",
        "inset": "inset 0 1px 2px rgba(0, 0, 0, 0.06)",
      },
      backdropBlur: {
        "glass": "20px",
      },
      animation: {
        "fade-in": "fadeIn 0.3s ease-out",
        "slide-up": "slideUp 0.35s ease-out",
        "scale-in": "scaleIn 0.2s ease-out",
        "pulse-soft": "pulseSoft 2s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        scaleIn: {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.6" },
        },
      },
      transitionTimingFunction: {
        "apple": "cubic-bezier(0.25, 0.1, 0.25, 1)",
      },
      transitionDuration: {
        "250": "250ms",
        "350": "350ms",
      },
    },
  },
  plugins: [],
};

export default config;
