// Sinh biến màu cho app → dep.css phần đầu. Chạy: node demo/dep/mau.mjs
import { writeFileSync } from 'node:fs'
const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), tron = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const T = [255, 255, 255], D = [8, 14, 14], NAC = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900], W = [.945, .885, .76, .56, .3, .1, 0, -.2, -.38, -.54]
const thang = goc => Object.fromEntries(NAC.map((n, i) => [n, W[i] >= 0 ? tron(h(goc), T, W[i]) : tron(h(goc), D, -W[i])]))
const ds = a => Object.fromEntries(NAC.map((n, i) => [n, h(a[i])]))
const khoi = (chon, nhom) => `${chon}{${Object.entries(nhom).flatMap(([t, s]) => Object.entries(s).map(([n, v]) => `--${t}-${n}:${v.join(' ')}`)).join(';')}}\n`
const PA = {
  do: { n: ds(['#fcf7ef', '#f6eee1', '#eadcc8', '#d8c3a8', '#836d5c', '#6b5647', '#553f34', '#432e26', '#301a15', '#1f0f0c']), p: thang('#9b1220'), g: thang('#2c6e46'), b: thang('#7a5a1c'), r: thang('#b5281e'), v: thang('#8a5f0e'), k: thang('#a63d5c') },
}
let o = '/* Sinh từ mau.mjs, đừng sửa tay */\n' + Object.entries(PA).map(([k, v]) => khoi(':root', v)).join('')
writeFileSync(new URL('./mau.css', import.meta.url), o)
