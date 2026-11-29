/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        midnight: {
          bg: "#09090B",
          surface: "#111113",
          hover: "#18181B",
          border: "rgba(255, 255, 255, 0.08)",
          borderHover: "rgba(255, 255, 255, 0.16)",
          borderSubtle: "rgba(255, 255, 255, 0.05)",
          primary: "#FAFAFA",
          secondary: "#A1A1AA",
          muted: "#71717A",
          violet: "#8B5CF6",
          violetDark: "#7C3AED",
          emerald: "#10B981",
          amber: "#F59E0B",
          rose: "#F43F5E",
        },
        // Keep hex & forensic mappings so existing views remain compatible
        hex: {
          canvas: "#09090B",
          sidebar: "#09090B",
          card: "#111113",
          hover: "#18181B",
          border: "rgba(255, 255, 255, 0.08)",
          borderLight: "rgba(255, 255, 255, 0.12)",
          primary: "#8B5CF6",
          emerald: "#10B981",
          amber: "#F59E0B",
          rose: "#F43F5E",
          muted: "#A1A1AA",
          subtle: "#71717A",
        },
        forensic: {
          bg: "#09090B",
          surface: "#111113",
          panel: "#111113",
          border: "rgba(255, 255, 255, 0.08)",
          borderLight: "rgba(255, 255, 255, 0.12)",
          hover: "#18181B",
          accent: "#8B5CF6",
          warning: "#F59E0B",
          danger: "#F43F5E",
          success: "#10B981",
          muted: "#71717A",
          highlight: "#F59E0B",
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
}
