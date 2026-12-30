// Sinh biến màu cho app → dep.css phần đầu. Chạy: node demo/dep/mau.mjs
import { writeFileSync } from 'node:fs'
const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), tron = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const T = [255, 255, 255], D = [8, 14, 14], NAC = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900], W = [.945, .885, .76, .56, .3, .1, 0, -.2, -.38, -.54]
const thang = goc => Object.fromEntries(NAC.map((n, i) => [n, W[i] >= 0 ? tron(h(goc), T, W[i]) : tron(h(goc), D, -W[i])]))
const ds = a => Object.fromEntries(NAC.map((n, i) => [n, h(a[i])]))
const khoi = (chon, nhom) => `${chon}{${Object.entries(nhom).flatMap(([t, s]) => Object.entries(s).map(([n, v]) => `--${t}-${n}:${v.join(' ')}`)).join(';')}}\n`
const PA = {
  o: { n: ds(['#f3f7fb','#e8eff7','#d5e0ec','#b4c4d6','#66778c','#536377','#3f4d60','#2e3a4a','#1d2735','#111925']), p: thang('#1a55bb'), g: thang('#0b7f5f'), r: thang('#c9242f'), b: thang('#1a55bb'), v: thang('#a35c00'), k: thang('#b91d2a') },
  p: { n: ds(['#f2f6fd','#e6edf9','#d2ddf0','#b2c2de','#657594','#52617e','#3e4b65','#2d384e','#1c2538','#111827']), p: thang('#1a55bb'), g: thang('#0b7f5f'), r: thang('#c9242f'), b: thang('#1a55bb'), v: thang('#a35c00'), k: thang('#b91d2a') },
  q: { n: ds(['#f1f8f5','#e4f0eb','#cee1d9','#aec8bd','#627a70','#4f665d','#3c5048','#2c3d37','#1d2a26','#121b18']), p: thang('#08745a'), g: thang('#0b7f5f'), r: thang('#c9242f'), b: thang('#08745a'), v: thang('#a35c00'), k: thang('#b91d2a') },
  r: { n: ds(['#fdf6f5','#f7ebe9','#ebd7d4','#d6bab6','#886c69','#705754','#584341','#433231','#2f2222','#1e1515']), p: thang('#b91d2a'), g: thang('#0b7f5f'), r: thang('#c9242f'), b: thang('#b91d2a'), v: thang('#a35c00'), k: thang('#b91d2a') },
  s: { n: ds(['#fdf9ef','#f7f0de','#eadfc3','#d3c39d','#837354','#6c5e44','#544934','#403827','#2d271b','#1d1911']), p: thang('#a35c00'), g: thang('#0b7f5f'), r: thang('#c9242f'), b: thang('#a35c00'), v: thang('#a35c00'), k: thang('#b91d2a') },
}
let o = '/* Sinh từ mau.mjs, đừng sửa tay */\n' + Object.entries(PA).map(([k, v]) => khoi(k === 'o' ? ':root' : `html[data-m=${k}]`, v)).join('')
writeFileSync(new URL('./mau.css', import.meta.url), o)
