import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/* v41 PERF:
   - target es2020: transpilasi lebih tipis (optional chaining dkk. native)
   - assetsInlineLimit 8KB tetap (ikon kecil inline, foto tetap file terpisah)
   - modulePreload polyfill dimatikan (browser modern tidak butuh)

   v47 PERF (revisi user: "super ringan, jangan pangkas apapun — optimalkan
   teknologinya") — nol perubahan fitur/visual, hanya mesin build:
   - minify TERSER (passes 2): hasil ±3-5% lebih kecil dari esbuild
   - drop_console + drop_debugger: log debug tidak ikut ke produksi
   - manualChunks vendor: react / framer-motion / lenis dipisah — cache
     browser jangka panjang (kode app berubah, vendor tetap ter-cache),
     unduhan paralel lebih efisien */
export default defineConfig({
  plugins: [react()],
  css: {
    postcss: { plugins: [] },
  },
  build: {
    target: "es2020",
    assetsInlineLimit: 8192,
    modulePreload: { polyfill: false },
    minify: "terser",
    terserOptions: {
      compress: {
        passes: 2,
        drop_console: true,
        drop_debugger: true,
      },
      format: { comments: false },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("/node_modules/react/") ||
            id.includes("/node_modules/react-dom/")
          ) {
            return "react-vendor";
          }
          if (id.includes("/node_modules/framer-motion/")) {
            return "motion-vendor";
          }
          if (id.includes("/node_modules/lenis/")) {
            return "lenis-vendor";
          }
        },
      },
    },
  },
});
