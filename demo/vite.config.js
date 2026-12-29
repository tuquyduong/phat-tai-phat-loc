// Dựng demo: npx vite build -c demo/vite.config.js → demo_dist/ (không lên app thật)
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import tailwind from 'tailwindcss'
import autoprefixer from 'autoprefixer'
import tw from './dep/tailwind.config.js'
const o = p => resolve(__dirname, p)
// Đổi hình emoji trong mã thành ký tự của bộ biểu tượng nét (chimai-icon.woff2)
const E = JSON.parse(readFileSync(o('dep/emoji.json'), 'utf8')), goc = Object.keys(E).join('|')
const RE = new RegExp(`(${goc})\\uFE0F?(?:\\u200D(?:\\p{Extended_Pictographic})\\uFE0F?)*`, 'gu')
export default defineConfig({
  root: o('.'), base: './',
  plugins: [{ name: 'bieu-tuong', enforce: 'pre', transform: (s, id) => /\/(src|demo)\/.*\.jsx?$/.test(id) && !id.includes('node_modules') ? { code: s.replace(RE, (_, e) => E[e]), map: null } : null },
    react(), { name: 'nguon-mau', enforce: 'pre', resolveId: s => /\/tqdNguon$/.test(s) ? o('nguonMau.js') : s === 'lucide-react' ? o('dep/lucide.jsx') : s === '@supabase/supabase-js' ? o('supabaseMau.js') : null }],
  css: { postcss: { plugins: [tailwind(tw), autoprefixer()] } },
  define: { 'import.meta.env.VITE_SUPABASE_URL': '"https://gia.invalid"', 'import.meta.env.VITE_SUPABASE_ANON_KEY': '"gia"' },
  build: { outDir: o('../demo_dist'), emptyOutDir: true, assetsInlineLimit: f => /\.webp$/.test(f) && !/nen_/.test(f) },
})
