import type { Config } from "tailwindcss";

// Design tokens: "candidate dossier".
// Cool paper, ink text, one ledger-blue accent; semantic green/orange only for fit and risk.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#161A23", soft: "#4A5160", mute: "#7A8191" },
        paper: "#F5F6F8",
        panel: "#FFFFFF",
        line: "#E2E5EB",
        brand: { DEFAULT: "#2B4DD8", deep: "#1F3AA8", wash: "#EEF2FF" },
        good: { DEFAULT: "#1E8E5A", wash: "#E6F4EC" },
        warn: { DEFAULT: "#C2620E", wash: "#FCEFE2" },
        bad: { DEFAULT: "#B42318", wash: "#FDECEA" },
      },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
      borderRadius: { card: "14px" },
    },
  },
  plugins: [],
};
export default config;
