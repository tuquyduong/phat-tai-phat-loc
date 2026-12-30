// Dựng demo: npx vite build -c demo/vite.config.js → demo_dist/ (không lên app thật)
// Cùng giao diện với app thật, chỉ thay Supabase bằng bản giả và số quán bằng số mẫu.
import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { thay, reactLM } from '../vite.config.js'
const o = p => resolve(__dirname, p)
export default defineConfig({
  root: o('.'), base: './',
  resolve: { alias: thay },
  plugins: [reactLM(), { name: 'nguon-mau', enforce: 'pre', resolveId: s => /\/tqdNguon$/.test(s) ? o('nguonMau.js') : s === '@supabase/supabase-js' ? o('supabaseMau.js') : null }],
  css: { postcss: o('..') },
  define: { 'import.meta.env.VITE_SUPABASE_URL': '"https://gia.invalid"', 'import.meta.env.VITE_SUPABASE_ANON_KEY': '"gia"' },
  build: { outDir: o('../demo_dist'), emptyOutDir: true, assetsInlineLimit: 0 },
})
