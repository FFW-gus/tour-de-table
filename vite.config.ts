import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "./",
  plugins: [
    VitePWA({
      registerType: "prompt",
      includeAssets: ["icon180.png"],
      workbox: {
        globPatterns: ["**/*.{html,js,css,woff2,png,svg,webp}"],
        navigateFallback: "index.html",
      },
      manifest: {
        name: "Tour de Table",
        short_name: "Tour de Table",
        lang: "fr",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#faf7ef",
        theme_color: "#104f40",
        icons: [192, 512].map((n) => ({
          src: "icon" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
    }),
  ],
});
