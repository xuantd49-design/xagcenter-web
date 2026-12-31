import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"], mono: ["JetBrains Mono", "monospace"] },
      colors: {
        ink: "#0a0e14", panel: "#111722", card: "#161e2b", line: "#243043",
        mut: "#8ea0b5", sky: "#5cc2f2", sky2: "#38bdf8",
        raise: "#1c2636",
        ok: "#34d399", warn: "#fbbf24", bad: "#f87171",
      },
    },
  },
  plugins: [],
} satisfies Config;
