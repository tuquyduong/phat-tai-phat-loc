// Dựng demo: npx vite build -c demo/vite.config.js → demo_dist/ (không lên app thật)
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import tailwind from 'tailwindcss'
import autoprefixer from 'autoprefixer'
import tw from './dep/tailwind.config.js'
const o = p => resolve(__dirname, p)
export default defineConfig({
  root: o('.'), base: './',
  resolve: { alias: { 'chimai-jsx': o('../src/bieu/jsx') } },
  plugins: [react({ jsxImportSource: 'chimai-jsx' }), { name: 'nguon-mau', enforce: 'pre', resolveId: s => /\/tqdNguon$/.test(s) ? o('nguonMau.js') : s === 'lucide-react' ? o('dep/lucide.jsx') : s === '@supabase/supabase-js' ? o('supabaseMau.js') : null }],
  css: { postcss: { plugins: [tailwind(tw), autoprefixer()] } },
  define: { 'import.meta.env.VITE_SUPABASE_URL': '"https://gia.invalid"', 'import.meta.env.VITE_SUPABASE_ANON_KEY': '"gia"' },
  build: { outDir: o('../demo_dist'), emptyOutDir: true, assetsInlineLimit: 0 },
})
