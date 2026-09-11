import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
    plugins: [
        vue(),
        VitePWA({
            registerType: "prompt",
            manifest: {
                name: "Fear",
                short_name: "Fear",
                description: "Personal finance management.",
                display: "standalone",
                start_url: ".",
                scope: ".",
                theme_color: "#2c6b55",
                background_color: "#f7f8f4",
                categories: ["finance"],
                icons: [
                    {
                        src: "pwa-192.png",
                        sizes: "192x192",
                        type: "image/png",
                    },
                    {
                        src: "pwa-512.png",
                        sizes: "512x512",
                        type: "image/png",
                    },
                    {
                        src: "pwa-512-maskable.png",
                        sizes: "512x512",
                        type: "image/png",
                        purpose: "maskable",
                    },
                ],
            },
            includeAssets: ["fear-icon.svg", "apple-touch-icon.png"],
            workbox: {
                navigateFallbackDenylist: [/^\/api\/v1(?:\/|$)/],
            },
        }),
    ],
    server: {
        port: 3000,
        strictPort: true,
        proxy: {
            "/api/v1": {
                target: "http://localhost:8080",
                changeOrigin: true,
            },
        },
    },
});
