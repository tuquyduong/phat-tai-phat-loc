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
  f: { n: ds(['#fff8f3','#fbeee6','#f1ddd1','#dec3b4','#8b7067','#745b53','#5a4540','#442f2b','#30201e','#201413']), p: thang('#cf3d35'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#cf3d35'), v: thang('#b45309'), k: thang('#cf2f69') },
  g: { n: ds(['#fff7f9','#fbecf0','#f1dae1','#ddbfc9','#8b6e78','#735964','#59434d','#432f39','#2f1f28','#1f131a']), p: thang('#cf2f69'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#cf2f69'), v: thang('#b45309'), k: thang('#cf2f69') },
  h: { n: ds(['#f2fbfa','#e5f3f2','#cfe5e3','#aecbc8','#657e7d','#526967','#3e5150','#2d3d3d','#1e2b2b','#131c1c']), p: thang('#08777e'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#08777e'), v: thang('#b45309'), k: thang('#cf2f69') },
  i: { n: ds(['#f9f7ff','#f0ecfb','#dfd8f1','#c4bada','#776e8c','#625975','#4b4360','#383148','#262033','#191522']), p: thang('#6440da'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#6440da'), v: thang('#b45309'), k: thang('#cf2f69') },
  j: { n: ds(['#fffdf0','#f6f4e0','#e8e4c6','#cfc9a3','#79755b','#646048','#4c4936','#393728','#28271b','#1a1911']), p: thang('#2b7a2e'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#2b7a2e'), v: thang('#b45309'), k: thang('#cf2f69') },
  k: { n: ds(['#f6faff','#eaf1fa','#d8e3f1','#b8c8dc','#687a93','#54647c','#404e64','#2f3b4e','#1e2838','#121a27']), p: thang('#1c56b0'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#1c56b0'), v: thang('#a2690a'), k: thang('#b8327f') },
  l: { n: ds(['#f4fbf8','#e6f3ee','#d0e4dc','#b0cac0','#647c73','#516860','#3e524b','#2e3e39','#1f2b27','#131c19']), p: thang('#08705a'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#a2690a'), v: thang('#a2690a'), k: thang('#b8327f') },
  m: { n: ds(['#fff8fc','#faedf5','#efdbe8','#d9bfd0','#866f80','#6f5a69','#564452','#40313d','#2d212b','#1d141b']), p: thang('#a92c7d'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#a92c7d'), v: thang('#a2690a'), k: thang('#b8327f') },
  n: { n: ds(['#fffaf3','#faf0e3','#eedfcb','#d9c4aa','#86725c','#6f5d4b','#574839','#42362b','#2e251e','#1e1712']), p: thang('#b41c30'), g: thang('#0e8a56'), r: thang('#d4333f'), b: thang('#a2690a'), v: thang('#a2690a'), k: thang('#b8327f') },
}
let o = '/* Sinh từ mau.mjs, đừng sửa tay */\n' + Object.entries(PA).map(([k, v]) => khoi(k === 'a' ? ':root' : `html[data-m=${k}]`, v)).join('')
writeFileSync(new URL('./mau.css', import.meta.url), o)
