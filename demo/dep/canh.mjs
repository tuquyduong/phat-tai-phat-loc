// Vẽ tranh nền đầu màn cho từng mẫu (SVG, khung 390×250). Chạy: node demo/dep/canh.mjs
import { writeFileSync, mkdirSync } from 'node:fs'
mkdirSync(new URL('./canh/', import.meta.url), { recursive: true })
let id = 0
const lg = (a, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => { const n = 'g' + id++; return [`<linearGradient id="${n}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${a.map((c, i) => `<stop offset="${i / (a.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`, `url(#${n})`] }
const rg = (a) => { const n = 'g' + id++; return [`<radialGradient id="${n}">${a.map(([o, c, p = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${p}"/>`).join('')}</radialGradient>`, `url(#${n})`] }
const BONG = '<filter id="s" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#5a1e00" flood-opacity=".2"/></filter><filter id="s1" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#5a1e00" flood-opacity=".25"/></filter>'
// nen = cảnh dưới chân màn mở (không quầng sáng, không cành) · tren = cành treo góc trên · the = vật nhỏ góc phải thẻ tiền
const tep = (ten, defs, than, w = 390, h = 250, neo = 'xMaxYMax slice') => writeFileSync(new URL(`./canh/${ten}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${neo}"><defs>${BONG}${defs}</defs>${than}</svg>`)
const phu = (ten, defs, nen, tren, the, tl = .55) => { tep(ten + '_nen', defs, nen); tep(ten + '_tren', defs, tren || '<g/>'); tep(ten + '_the', defs, `<g transform="translate(${390 * (1 - tl)} 0) scale(${tl})">${the}</g>`, 390, 210, 'xMaxYMin meet') }
const viet = (ten, defs, than) => writeFileSync(new URL(`./canh/${ten}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 250" preserveAspectRatio="xMaxYMax slice"><defs>${BONG}${defs}</defs>${than}</svg>`)
// Bông năm cánh: [cánh sáng, cánh đậm, nhuỵ]
const bong = (x, y, r, q, [a, b, n]) => {
  const [d, f] = lg([b, a])
  const canh = [...Array(5)].map((_, i) => `<path transform="rotate(${i * 72 + q})" d="M0 0C-7.6-3.6-9.4-13-4.4-17.2-2.6-18.8-.9-18.2 0-16.6.9-18.2 2.6-18.8 4.4-17.2 9.4-13 7.6-3.6 0 0z" fill="${f}"/>`).join('')
  const nh = [...Array(9)].map((_, i) => { const t = i * 40 * Math.PI / 180; return `<path d="M0 0L${(6.4 * Math.cos(t)).toFixed(1)} ${(6.4 * Math.sin(t)).toFixed(1)}" stroke="${n}" stroke-width=".7"/><circle cx="${(6.6 * Math.cos(t)).toFixed(1)}" cy="${(6.6 * Math.sin(t)).toFixed(1)}" r="1" fill="${n}"/>` }).join('')
  return [d, `<g transform="translate(${x} ${y}) scale(${r / 18})" filter="url(#s1)">${canh}${nh}<circle r="2.4" fill="${n}"/></g>`]
}
const nu = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .35}" fill="#fff" opacity=".55"/>`
const canhHoa = (x, y, q, s, c, o = .9) => `<path transform="translate(${x} ${y}) rotate(${q}) scale(${s})" d="M0 0C-5-3-5-10 0-13 5-10 5-3 0 0z" fill="${c}" opacity="${o}"/>`
const may = (x, y, s, o = 1, c = '#fff') => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}" filter="url(#s)"><path d="M12 40a16 16 0 0 1 2-32 24 24 0 0 1 44-6 20 20 0 0 1 32 8 15 15 0 0 1 2 30z" fill="${c}"/></g>`
const gop = a => [a.map(x => x[0]).join(''), a.map(x => x[1]).join('')]
const canhMai = (mau, hoa) => { // cành từ góc phải trên
  const [d, h] = gop([[332, 34, 21, 10], [290, 58, 16, 40], [366, 74, 18, -12], [312, 8, 13, 20], [262, 30, 10, 5], [384, 22, 15, 33]].map(a => bong(...a, hoa)))
  return [d, `<g fill="none" stroke="${mau}" stroke-linecap="round" filter="url(#s1)"><path d="M398 6C372 18 350 30 330 36 312 42 296 52 284 62" stroke-width="5"/><path d="M344 30C330 18 316 10 300 6" stroke-width="3"/><path d="M356 24c6 20 10 36 12 54" stroke-width="3"/><path d="M308 46C294 40 276 34 256 32" stroke-width="2.4"/></g>${nu(276, 70, 4, hoa[1])}${nu(247, 34, 3.4, hoa[1])}${nu(372, 98, 4, hoa[1])}${nu(294, 2, 3.4, hoa[1])}${h}`]
}
const doi = (ds) => gop(ds.map(([p, a]) => { const [d, f] = lg(a); return [d, `<path d="${p}" fill="${f}" filter="url(#s)"/>`] }))
const VANG = ['#ffe45c', '#ffbf0a', '#d86a00'], HONG = ['#ffd9e6', '#ff86b0', '#c81e63'], TRANG = ['#ffffff', '#ffd6e4', '#e0306f']

{ // A · Nắng mai
  const [g1, sun] = rg([[0, '#fffbe0'], [.55, '#ffe27a'], [1, '#ffc02e']]), [g2, glow] = rg([[0, '#fff3b0', .95], [1, '#fff3b0', 0]])
  const [g3, h] = doi([['M0 190C60 170 120 176 180 186 250 196 310 158 390 150V250H0z', ['#ffcf8f', '#ffb974']], ['M0 214C70 190 150 204 220 204 290 204 330 182 390 180V250H0z', ['#ffae6e', '#ff9457']], ['M0 236C90 212 170 232 240 226 310 220 350 208 390 212V250H0z', ['#ff8a5c', '#f76b45']]])
  const [g4, m] = canhMai('#8a4b22', VANG), ds = g1 + g2 + g3 + g4, mt = `<circle cx="288" cy="128" r="46" fill="${sun}"/>`
  phu('a', ds, mt + h, m, `<circle cx="288" cy="128" r="128" fill="${glow}"/>${mt}${m}${canhHoa(226, 100, -30, .8, '#ffc928')}`)
  viet('a', g1 + g2 + g3 + g4, `<circle cx="288" cy="128" r="128" fill="${glow}"/><circle cx="288" cy="128" r="46" fill="${sun}"/>${h}${m}${canhHoa(248, 92, 40, .8, '#ffc928')}${canhHoa(226, 128, -30, .7, '#ffd34d')}${canhHoa(352, 128, 70, .75, '#ffc928')}${canhHoa(204, 74, 15, .55, '#ffd34d')}`)
}
{ // B · Vườn xuân
  const [g2, glow] = rg([[0, '#fff2a8', 1], [1, '#fff2a8', 0]]), [g3, h] = doi([['M0 186C70 168 130 178 200 176 280 172 330 140 390 138V250H0z', ['#b9ecce', '#9fe2bd']], ['M0 212C80 190 150 204 220 198 300 190 340 172 390 172V250H0z', ['#74d5a2', '#4fc48a']]]), [g4, h2] = doi([['M0 236C90 214 170 230 250 220 320 212 350 204 390 206V250H0z', ['#2fb67c', '#149a63']]])
  const cay = (x, y, s, a, b) => { const [d, f] = lg([a, b]); return [d, `<g transform="translate(${x} ${y}) scale(${s})" filter="url(#s1)"><path d="M-2.5 0h5l-1-26h-3z" fill="#9a6a43"/><circle cx="0" cy="-40" r="21" fill="${f}"/><circle cx="-13" cy="-29" r="13" fill="${f}"/><circle cx="13" cy="-30" r="14" fill="${f}"/></g>`] }
  const [g5, t] = gop([cay(300, 172, 1, '#7fdca8', '#2fae76'), cay(352, 160, 1.35, '#a8e06a', '#58b83c'), cay(262, 184, .7, '#ffc2d8', '#ff86b0')])
  const [g6, f] = gop([[366, 206, 15, 8, HONG], [336, 214, 12, 30, VANG], [306, 210, 11, 0, TRANG], [386, 226, 13, 20, VANG], [276, 219, 9, 15, HONG], [246, 214, 7, 0, VANG]].map(a => bong(...a)))
  const buom = (x, y, s, q, c) => `<g transform="translate(${x} ${y}) rotate(${q}) scale(${s})" fill="${c}" filter="url(#s1)"><path d="M0 0C-4-12-16-13-15-4-14 2-6 3 0 0-7 4-9 11-4 11-1 11 0 5 0 0z"/><path d="M0 0C4-12 16-13 15-4 14 2 6 3 0 0 7 4 9 11 4 11 1 11 0 5 0 0z"/><path d="M0-4v10" stroke="#5b4636" stroke-width="1.4" stroke-linecap="round"/></g>`
  const troi = `<circle cx="326" cy="44" r="25" fill="#ffd23c"/>${may(330, 30, .62, .95)}${may(232, 22, .42, .85)}`, bb = buom(254, 104, .9, -18, '#ff9d3c') + buom(286, 78, .65, 20, '#ff86b0')
  phu('b', g2 + g3 + g4 + g5 + g6, h + t + h2 + f + bb, troi, `<circle cx="326" cy="44" r="110" fill="${glow}"/>${troi}${bb}<g transform="translate(0 -10)">${t}</g>`, .6)
  viet('b', g2 + g3 + g4 + g5 + g6, `<circle cx="326" cy="44" r="110" fill="${glow}"/><circle cx="326" cy="44" r="25" fill="#ffd23c"/>${may(330, 30, .62, .95)}${may(232, 22, .42, .85)}${h}${t}${h2}${f}${buom(254, 104, .9, -18, '#ff9d3c')}${buom(286, 78, .65, 20, '#ff86b0')}`)
}
{ // C · Trời xanh
  const [g2, glow] = rg([[0, '#fff6c4', .9], [1, '#fff6c4', 0]])
  const khi = (x, y, s, m) => { const [d, f] = lg([m[0], m[1]]); const n = 'c' + id++; return [d + `<clipPath id="${n}"><path d="M0-46C27-46 42-27 42-6 42 16 22 32 9 46H-9C-22 32-42 16-42-6-42-27-27-46 0-46z"/></clipPath>`, `<g transform="translate(${x} ${y}) scale(${s})" filter="url(#s)"><g clip-path="url(#${n})"><rect x="-44" y="-48" width="88" height="96" fill="${f}"/><path d="M0-48C-24-30-24 20-7 48H7C24 20 24-30 0-48z" fill="${m[2]}"/><path d="M0-48C-8-30-8 20-2.5 48H2.5C8 20 8-30 0-48z" fill="${m[3]}"/><ellipse cx="-20" cy="-24" rx="8" ry="15" transform="rotate(24 -20 -24)" fill="#fff" opacity=".35"/></g><path d="M-8 47l3 15M8 47l-3 15" stroke="#8a5a2c" stroke-width="1.4"/><rect x="-8" y="61" width="16" height="12" rx="3" fill="#c98544"/><rect x="-8" y="61" width="16" height="4" rx="2" fill="#a8672c"/></g>`] }
  const [g3, k] = gop([khi(322, 88, 1.12, ['#ff8a5c', '#f0483e', '#ffd23c', '#fff']), khi(252, 60, .5, ['#ffe27a', '#ffb400', '#fff', '#ff6f61'])])
  phu('c', g2 + g3, `${k}${may(296, 162, 1.1, .96)}${may(206, 186, .95, .9)}${may(-20, 204, 1.15, .55)}${may(96, 206, 1, .7)}`, may(300, 60, .9, .9) + may(30, 110, .7, .55), `${may(338, 20, .5, .8)}${k}`)
  viet('c', g2 + g3, `<circle cx="372" cy="16" r="130" fill="${glow}"/>${may(338, 20, .5, .8)}${k}${may(296, 162, 1.1, .96)}${may(206, 186, .95, .9)}${may(-20, 204, 1.15, .55)}${may(96, 206, 1, .7)}`)
}
{ // D · Ngũ sắc
  const dai = (p, a) => { const [d, f] = lg(a, 0, 0, 1, 1); return [d, `<path d="${p}" fill="${f}" filter="url(#s)"/>`] }
  const [g1, w] = gop([
    dai('M230 260C250 200 226 150 262 104 296 60 330 60 400-10V260z', ['#ff5a8a', '#d61f6e']),
    dai('M262 260C290 206 262 160 300 120 334 84 362 86 400 36V260z', ['#a45bff', '#7a34e0']),
    dai('M296 260C322 214 300 178 334 146 360 122 380 118 400 92V260z', ['#ff9a3c', '#ff6a2b']),
    dai('M330 260C346 226 338 204 362 182 378 168 390 166 400 150V260z', ['#ffe066', '#ffbf1f'])])
  const [g2, h] = gop([[300, 62, 17, 8, TRANG], [348, 34, 22, 30, ['#ffffff', '#ffc2d8', '#ff7a1a']], [372, 96, 15, 0, TRANG]].map(a => bong(...a)))
  const cham = [[252, 52, 3.6, '#ffd23c'], [240, 86, 3, '#fff'], [282, 22, 3.4, '#7ff0d8'], [322, 96, 3, '#ffd23c'], [382, 66, 3.4, '#fff'], [258, 20, 2.6, '#fff'], [310, 14, 2.6, '#ffd23c']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('')
  phu('d', g1 + g2, w + cham + h, '', w + cham + h, .85)
  viet('d', g1 + g2, w + cham + `<path d="M292 100l-6 6M270 74l5 5" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>` + h)
}
{ // E · Đỏ lộc
  const [g2, glow] = rg([[0, '#ffd86b', .75], [1, '#ffd86b', 0]]), [g4, m] = canhMai('#6d2410', VANG)
  const [g3, h] = doi([['M0 204C80 182 150 200 220 192 300 182 340 160 390 160V250H0z', ['#e8323a', '#d01c2c']], ['M0 232C90 208 170 228 250 216 320 206 350 196 390 198V250H0z', ['#c4142a', '#a80d22']]])
  const den = (x, y, s) => { const [d, f] = lg(['#ffdf6b', '#ffb21f']); return [d, `<g transform="translate(${x} ${y}) scale(${s})" filter="url(#s1)"><path d="M0-60v36" stroke="#ffd86b" stroke-width="1.4"/><rect x="-9" y="-25" width="18" height="5" rx="2" fill="#fff0b8"/><ellipse rx="22" ry="20" fill="${f}"/><path d="M0-20v40M-10-18c-7 11-7 25 0 36M10-18c7 11 7 25 0 36" fill="none" stroke="#f08a12" stroke-width="1.5"/><rect x="-9" y="19" width="18" height="5" rx="2" fill="#fff0b8"/><path d="M-4 24v15M0 24v19M4 24v15" stroke="#ffd86b" stroke-width="1.6" stroke-linecap="round"/></g>`] }
  const [g5, l] = gop([den(326, 134, 1), den(276, 112, .72)])
  phu('e', g2 + g3 + g4 + g5, h, m + l, `<circle cx="312" cy="112" r="140" fill="${glow}"/>${l}${m}`)
  viet('e', g2 + g3 + g4 + g5, `<circle cx="312" cy="112" r="140" fill="${glow}"/>${h}${l}${m}${canhHoa(240, 96, 40, .8, '#ffd23c')}${canhHoa(218, 132, -30, .7, '#ffe27a')}${canhHoa(204, 66, 15, .55, '#ffd23c')}`)
}
// Bông nhỏ cho màn mở, đăng nhập
for (const [t, c] of Object.entries({ a: VANG, b: HONG, c: VANG, d: TRANG, e: VANG })) { const [d, h] = bong(60, 62, 52, 0, c); writeFileSync(new URL(`./canh/bong_${t}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs>${BONG}${d}</defs>${h}</svg>`) }
