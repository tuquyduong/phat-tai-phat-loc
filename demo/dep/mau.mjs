// Sinh biến màu cho app → dep.css phần đầu. Chạy: node demo/dep/mau.mjs
import { writeFileSync } from 'node:fs'
const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), tron = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const T = [255, 255, 255], D = [8, 14, 14], NAC = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900], W = [.945, .885, .76, .56, .3, .1, 0, -.2, -.38, -.54]
const thang = goc => Object.fromEntries(NAC.map((n, i) => [n, W[i] >= 0 ? tron(h(goc), T, W[i]) : tron(h(goc), D, -W[i])]))
const ds = a => Object.fromEntries(NAC.map((n, i) => [n, h(a[i])]))
const khoi = (chon, nhom) => `${chon}{${Object.entries(nhom).flatMap(([t, s]) => Object.entries(s).map(([n, v]) => `--${t}-${n}:${v.join(' ')}`)).join(';')}}\n`
const PA = {
  a: { n: ds(['#fffaf1','#fbf1e3','#f1e2cd','#dcc6aa','#8b7462','#745e4e','#5a473a','#44352b','#30241d','#201712']), p: thang('#d4491c'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#b45309'), v: thang('#b45309'), k: thang('#c2410c') },
  b: { n: ds(['#f4fbf6','#e8f4ec','#d5e7db','#b7cfc0','#6a7f73','#56695f','#42534a','#31403a','#212d28','#141d19']), p: thang('#0b8259'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#0f766e'), v: thang('#a16207'), k: thang('#be185d') },
  c: { n: ds(['#f3f8ff','#e7f0fb','#d3e0f1','#b4c6dd','#697a92','#55657b','#414f63','#303c4e','#1f2937','#121a26']), p: thang('#1268dc'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#1268dc'), v: thang('#b45309'), k: thang('#c81e63') },
  d: { n: ds(['#fff8fb','#fbedf3','#f1dbe5','#dcc0cd','#8a6f7b','#735a66','#59434e','#43313b','#2e2028','#1e131a']), p: thang('#cf2463'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#7a34e0'), v: thang('#b45309'), k: thang('#cf2463') },
  e: { n: ds(['#fff9f4','#fbefe6','#f0dfd3','#dcc5b6','#89716a','#725b55','#584441','#433230','#2f2120','#1f1514']), p: thang('#d01c2c'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#b45309'), v: thang('#b45309'), k: thang('#c81e63') },
}
let o = '/* Sinh từ mau.mjs, đừng sửa tay */\n' + Object.entries(PA).map(([k, v]) => khoi(k === 'a' ? ':root' : `html[data-m=${k}]`, v)).join('')
writeFileSync(new URL('./mau.css', import.meta.url), o)
