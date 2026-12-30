import { writeFileSync } from 'node:fs'
const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), tron = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const T=[255,255,255],D=[8,14,14],NAC=[50,100,200,300,400,500,600,700,800,900],W=[.945,.885,.76,.56,.3,.1,0,-.2,-.38,-.54]
const thang = g => NAC.map((n,i)=>[n,W[i]>=0?tron(h(g),T,W[i]):tron(h(g),D,-W[i])]), ds = a => NAC.map((n,i)=>[n,h(a[i])])
const n = ds(['#f5f8f3','#eaf0e7','#d6e0d2','#b8c7b4','#64735f','#52604e','#3f4b3c','#2f392d','#1f271e','#141a13'])
const M = {
  t: ['tara', '#1d7543', '#4aa873', '#155f35', '#22804a', '#fff', '#eafaf0'],
  u: ['ngoc', '#2f7f55', '#66b088', '#26684a', '#d3eadb', '#123f28', '#2b5a41'],
  x: ['reu', '#386b51', '#6b9a81', '#2c5743', '#3d7257', '#fff', '#eaf4ee'],
}
let o = '/* Bản xem thử CM-MAU-1: ba sắc xanh của ngài Tara (Lục Độ Mẫu). Chỉ dùng trong demo, chọn xong thì đưa một bộ vào src/giao_dien/ */\n'
for (const [k, [ten, c, c2, c3, troi, chu, chu2]] of Object.entries(M)) {
  const p = thang(c), nhom = { n, p, b: p, k: thang('#b3434d') }
  const v = Object.entries(nhom).flatMap(([t, s]) => s.map(([m, x]) => `--${t}-${m}:${x.join(' ')}`)).join(';')
  o += `html[data-m=${k}]{${v};--canh:url(./gom/${ten}_dau.webp);--canh-the:url(./gom/${ten}_the.webp);--canh-mo:url(./gom/${ten}_mo.webp);--troi:${troi};--chu-hd:${chu};--chu-hd2:${chu2};--do:${c};--do2:${c2};--do3:${c3}}\n`
}
writeFileSync('demo/mau_thu.css', o)
