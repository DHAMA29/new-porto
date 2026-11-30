import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/* v41 PERF:
   - target es2020: transpilasi lebih tipis (optional chaining dkk. native)
   - assetsInlineLimit 8KB tetap (ikon kecil inline, foto tetap file terpisah)
   - modulePreload polyfill dimatikan (browser modern tidak butuh)
   Tidak mengubah output visual sama sekali. */
export default defineConfig({
  plugins: [react()],
  css: {
    postcss: { plugins: [] }
  },
  build: {
    target: 'es2020',
    assetsInlineLimit: 8192,
    modulePreload: { polyfill: false }
  }
})
