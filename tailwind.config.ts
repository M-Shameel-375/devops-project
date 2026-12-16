import type { Config } from "tailwindcss";

const config: Config = {
    darkMode: "class",
    content: [
        "./pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                body: ["var(--font-body)", "system-ui", "sans-serif"],
                heading: ["var(--font-heading)", "system-ui", "sans-serif"],
                // An editorial serif for the odd emphasised word, and a handwriting face for small notes.
                serif: ["var(--font-serif)", "Georgia", "serif"],
                hand: ["var(--font-hand)", "cursive"],
            },
        },
    },
    plugins: [],
};

export default config;