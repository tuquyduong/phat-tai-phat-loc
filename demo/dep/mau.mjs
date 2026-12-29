// Sinh biến màu cho ba phương án → dep.css phần đầu. Chạy: node demo/dep/mau.mjs
import { writeFileSync } from 'node:fs'
const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), tron = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const T = [255, 255, 255], D = [8, 14, 14], NAC = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900], W = [.945, .885, .76, .56, .3, .1, 0, -.2, -.38, -.54]
const thang = goc => Object.fromEntries(NAC.map((n, i) => [n, W[i] >= 0 ? tron(h(goc), T, W[i]) : tron(h(goc), D, -W[i])]))
const ds = a => Object.fromEntries(NAC.map((n, i) => [n, h(a[i])]))
const khoi = (chon, nhom) => `${chon}{${Object.entries(nhom).flatMap(([t, s]) => Object.entries(s).map(([n, v]) => `--${t}-${n}:${v.join(' ')}`)).join(';')}}\n`
const PA = {
  A: { n: ds(['#f3f6f3', '#e8ede9', '#d8dfda', '#bcc7c0', '#6f7d76', '#57645e', '#434f49', '#323d38', '#1d2824', '#121a17']), p: thang('#0f5342'), g: thang('#1b7a4f'), b: thang('#2a6478'), r: thang('#b03a28'), v: thang('#93690f'), k: thang('#a63d5c') },
  B: { n: ds(['#f4f5f8', '#eaecf1', '#dde1e8', '#c1c7d1', '#707a89', '#566070', '#414a58', '#2e3541', '#141a24', '#0b0f16']), p: thang('#1f45a8'), g: thang('#0c7a55'), b: thang('#2067b8'), r: thang('#c22f3a'), v: thang('#94600a'), k: thang('#b03a74') },
  C: { n: ds(['#f5f5f4', '#ebebe9', '#dededb', '#c4c4c0', '#777771', '#5e5e59', '#484844', '#363633', '#21211f', '#141413']), p: thang('#36414f'), g: thang('#2c6b3f'), b: thang('#24407f'), r: thang('#b3302b'), v: thang('#8a6119'), k: thang('#a83c5e') },
}
let o = '/* Sinh từ mau.mjs, đừng sửa tay */\n' + Object.entries(PA).map(([k, v]) => khoi(`[data-gd=${k}]`, v)).join('')
for (const [khu, goc] of Object.entries({ expenses: '#2c6b3f', lab: '#24407f', jewelry: '#936710', tqd: '#ab2c28' })) o += khoi(`[data-gd=C][data-khu=${khu}],[data-gd=C] [data-k=${khu}]`, { p: thang(goc) })
writeFileSync(new URL('./mau.css', import.meta.url), o)
