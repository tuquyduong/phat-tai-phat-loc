// Sinh biến màu cho ba phương án → dep.css phần đầu. Chạy: node demo/dep/mau.mjs
import { writeFileSync } from 'node:fs'
const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), tron = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const T = [255, 255, 255], D = [8, 14, 14], NAC = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900], W = [.945, .885, .76, .56, .3, .1, 0, -.2, -.38, -.54]
const thang = goc => Object.fromEntries(NAC.map((n, i) => [n, W[i] >= 0 ? tron(h(goc), T, W[i]) : tron(h(goc), D, -W[i])]))
const ds = a => Object.fromEntries(NAC.map((n, i) => [n, h(a[i])]))
const khoi = (chon, nhom) => `${chon}{${Object.entries(nhom).flatMap(([t, s]) => Object.entries(s).map(([n, v]) => `--${t}-${n}:${v.join(' ')}`)).join(';')}}\n`
const PA = {
  A: { n: ds(['#f5f7f5', '#ebefec', '#dde4df', '#c2ccc6', '#6e7b75', '#56625c', '#424d48', '#313b37', '#1a2521', '#101815']), p: thang('#0c5140'), g: thang('#14794b'), b: thang('#28607a'), r: thang('#b3362a'), v: thang('#8f6610'), k: thang('#a63d5c') },
  B: { n: ds(['#faf6f3', '#f3ece7', '#e8ddd6', '#d3c3ba', '#857268', '#6b5a51', '#54453e', '#3f332d', '#2a1d18', '#1a110e']), p: thang('#a3161a'), g: thang('#2c6e46'), b: thang('#7a5a1c'), r: thang('#b5281e'), v: thang('#8a5f0e'), k: thang('#a63d5c') },
  C: { n: ds(['#fff8f3', '#fdeee5', '#f8dfd2', '#ebc4b2', '#8d6f63', '#735a50', '#5a463e', '#46352f', '#3a2722', '#241612']), p: thang('#cf4632'), g: thang('#1b7d5c'), b: thang('#b0562a'), r: thang('#c03538'), v: thang('#96600c'), k: thang('#b8406a') },
}
let o = '/* Sinh từ mau.mjs, đừng sửa tay */\n' + Object.entries(PA).map(([k, v]) => khoi(`[data-gd=${k}]`, v)).join('')
writeFileSync(new URL('./mau.css', import.meta.url), o)
