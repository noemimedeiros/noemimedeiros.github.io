import { defineConfig } from "vite";

export default defineConfig({
    // Repositório de usuário (noemimedeiros.github.io): o GitHub Pages publica na raiz do endereço
    base: "/",

    server: {
        port: 5173,
    },

    build: {
        target: "es2022",
        assetsInlineLimit: 0,
    },
});
