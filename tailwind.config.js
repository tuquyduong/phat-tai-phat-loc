// Màu lấy từ biến ở src/giao_dien/mau.css (gốm men Lục Tara): đổi bảng màu ở đó là cả app đổi theo.
// Tên lớp cũ trong mã giữ nguyên: green / purple / blue của NÚT đều ra màu chính, green của CHỮ vẫn là xanh lục (tiền vào).
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const goc = dirname(fileURLToPath(import.meta.url))
const N = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]
const t = k => Object.fromEntries(N.map(n => [n, `rgb(var(--${k}-${n}) / <alpha-value>)`]))
const p = n => `rgb(var(--p-${n}) / <alpha-value>)`
const nut = { 500: p(600), 600: p(600), 700: p(700) }
const colors = {
  gray: t('n'), slate: t('n'), purple: t('p'), violet: t('p'), indigo: t('p'), primary: t('p'), green: t('g'), emerald: t('g'),
  blue: t('b'), sky: t('b'), red: t('r'), pink: t('k'), amber: t('v'), orange: t('v'), yellow: t('v'),
}
const r = k => `var(--bo-${k})`

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'].map(f => resolve(goc, f)),
  theme: {
    extend: {
      fontFamily: { sans: ['Be Vietnam Pro', 'sans-serif'] },
      colors: { ...colors, lam: '#2166e0', accent: { orange: '#f97316', red: '#ef4444', blue: '#3b82f6' } },
      backgroundColor: {
        green: { ...colors.green, ...nut }, emerald: { ...colors.emerald, 600: nut[600] }, purple: { ...colors.purple, ...nut },
        red: { ...colors.red, 500: colors.red[600] }, blue: { ...colors.blue, 500: colors.blue[600] },
      },
      borderColor: { green: { ...colors.green, 400: p(400), 500: nut[500], 600: nut[600] } },
      ringColor: { green: { ...colors.green, 500: nut[500] } },
      borderRadius: { lg: r('lg'), xl: r('xl'), '2xl': r('2xl'), '3xl': r('3xl') },
      boxShadow: {
        sm: 'var(--bong-sm)', md: 'var(--bong-md)', lg: 'var(--bong-lg)',
        card: '0 2px 8px -2px rgba(0, 0, 0, 0.1), 0 4px 12px -4px rgba(0, 0, 0, 0.05)',
        'card-hover': '0 8px 24px -8px rgba(0, 0, 0, 0.15), 0 12px 32px -12px rgba(0, 0, 0, 0.1)',
        modal: '0 24px 48px -12px rgba(0, 0, 0, 0.25)',
      },
    },
  },
  plugins: [],
}
