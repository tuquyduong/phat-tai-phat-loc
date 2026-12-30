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
/* ── Bộ hạnh phúc (f–j) ── */
const tim = (x, y, s, c, q = 0, o = 1) => `<path transform="translate(${x} ${y}) rotate(${q}) scale(${s})" d="M0 7C-9 1-10-4-10-6.500a5.300 5.300 0 0 1 10-2.400A5.300 5.300 0 0 1 10-6.500C10-4 9 1 0 7z" fill="${c}" opacity="${o}"/>`
const timNoi = (x, y, s, a, b, q = 0) => { const [d, f] = lg([a, b]); return [d, `<g transform="translate(${x} ${y}) rotate(${q}) scale(${s})" filter="url(#s1)"><path d="M0 7C-9 1-10-4-10-6.500a5.300 5.300 0 0 1 10-2.400A5.300 5.300 0 0 1 10-6.500C10-4 9 1 0 7z" fill="${f}"/><path d="M-7.200-7.200c.6-1.700 2-2.300 3.400-2.100" stroke="#fff" stroke-width="1.300" stroke-linecap="round" fill="none" opacity=".75"/></g>`] }
const lap = (x, y, s, c = '#fff', o = .95) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-6C.8-1.600 1.600-.8 6 0 1.600.8.8 1.600 0 6-.8 1.600-1.600.8-6 0-1.600-.8-.8-1.600 0-6z" fill="${c}" opacity="${o}"/>`
const CAM = ['#fff3e6', '#ffb08a', '#d8433b'], TIMHOA = ['#ffffff', '#d9c8ff', '#7a4ff0'], NGOC = ['#ffffff', '#ffd98a', '#f06a3c']

{ // F · Tổ ấm
  const [g1, glow] = rg([[0, '#fff4c9', 1], [1, '#fff4c9', 0]])
  const [g2, h] = doi([['M0 192C70 172 130 186 200 178 280 168 330 160 390 156V250H0z', ['#ffb79a', '#ff9f86']], ['M0 220C90 196 170 212 240 200 310 190 350 184 390 186V250H0z', ['#ff8f78', '#f4705f']]])
  const [g3, mai] = lg(['#f2604f', '#d63f3c']), [g4, tuong] = lg(['#fffaf0', '#ffe9cf']), [g5, cs] = lg(['#fff6b8', '#ffc53a'])
  const [g6, tan] = lg(['#ff9db0', '#f0567a']), [g7, tan2] = lg(['#ffc3a0', '#ff8a5c'])
  const nha = `<g filter="url(#s)"><rect x="340" y="86" width="12" height="26" rx="2" fill="#c9553f"/><rect x="337" y="83" width="18" height="6" rx="2" fill="#a8432f"/><path d="M282 124h84v58a4 4 0 0 1-4 4h-76a4 4 0 0 1-4-4z" fill="${tuong}"/><path d="M318 80a8 8 0 0 1 12 0l48 42a5 5 0 0 1-3 9H273a5 5 0 0 1-3-9z" fill="${mai}"/></g>`
    + `<rect x="315" y="146" width="20" height="40" rx="10" fill="#b8553a"/><circle cx="330.500" cy="168" r="1.600" fill="#ffd86b"/>${tim(325, 157, .42, '#ffe3c2')}`
    + [[290, 142], [342, 142]].map(([x, y]) => `<rect x="${x}" y="${y}" width="17" height="19" rx="4" fill="${cs}" stroke="#c9774f" stroke-width="1.600"/><path d="M${x + 8.5} ${y}v19M${x} ${y + 9.5}h17" stroke="#c9774f" stroke-width="1.200"/><rect x="${x - 2}" y="${y + 19}" width="21" height="4" rx="2" fill="#e0785a"/>`).join('') + `<circle cx="324" cy="108" r="7.500" fill="${cs}" stroke="#c9774f" stroke-width="1.600"/>`
  const cay = `<g filter="url(#s1)"><path d="M255 190l2-34h4l2 34z" fill="#9a5638"/><circle cx="259" cy="140" r="19" fill="${tan}"/><circle cx="247" cy="150" r="12" fill="${tan}"/><circle cx="271" cy="150" r="12" fill="${tan}"/>${tim(252, 138, .4, '#ffe0e6')}${tim(265, 132, .34, '#ffe0e6')}${tim(262, 149, .36, '#ffe0e6')}</g><g filter="url(#s1)"><path d="M379 184l1.500-22h3l1.500 22z" fill="#9a5638"/><circle cx="381" cy="152" r="14" fill="${tan2}"/></g>`
  const [g8, k1] = gop([timNoi(347, 66, .8, '#ff9aa8', '#ee4a63', -10), timNoi(356, 42, 1.150, '#ff9aa8', '#ee4a63', 12), timNoi(343, 16, 1.550, '#ff9aa8', '#ee4a63', -8)])
  const [g9, hoa] = gop([[238, 206, 8, 0, CAM], [276, 202, 9, 20, VANG], [300, 200, 7, 10, TRANG], [352, 198, 9, 0, VANG], [374, 200, 8, 30, CAM]].map(a => bong(...a)))
  const chim = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-10-3c4-3 8-2 10 2 2-4 6-5 10-2" stroke="#b8553a" stroke-width="2" fill="none" stroke-linecap="round"/>`
  const ds = g1 + g2 + g3 + g4 + g5 + g6 + g7 + g8 + g9, vat = cay + nha + k1
  phu('f', ds, h + vat + hoa, may(300, 60, .8, .8) + may(40, 116, .6, .6) + chim(300, 130, .9) + chim(322, 118, .7), `<circle cx="324" cy="120" r="120" fill="${glow}"/>${vat}`, .56)
  viet('f', ds, `<circle cx="324" cy="120" r="130" fill="${glow}"/>${chim(258, 66, .8)}${chim(276, 54, .6)}${h}${vat}${hoa}`)
}
{ // G · Đôi chim
  const [g1, glow] = rg([[0, '#ffffff', .95], [1, '#ffffff', 0]])
  const con = (x, y, l, m) => { const [d, f] = lg([m[0], m[1]]), [d2, c] = lg([m[2], m[3]]); return [d + d2, `<g transform="translate(${x} ${y}) scale(${l} 1)" filter="url(#s)"><path d="M-14 14l-20 20c5 2 12 0 16-4l12-10z" fill="${c}"/><path d="M-20 6C-20-14-8-28 8-28 20-28 27-19 27-9 27 12 14 27-2 27-13 27-20 18-20 6z" fill="${f}"/><path d="M4 26C16 23 26 8 26-6 22 4 10 8 4 12 0 15-1 22 4 26z" fill="#fff" opacity=".55"/><path d="M-18 4C-10-6 4-4 8 6 4 18-8 20-16 14z" fill="${c}"/><path d="M-12 6c6-3 11-2 14 2M-10 12c4-1 7-1 9 1" stroke="#fff" stroke-width="1.400" stroke-linecap="round" fill="none" opacity=".6"/><path d="M26-14l9 4-9 5z" fill="#ffb01f"/><circle cx="16" cy="-14" r="3.200" fill="#3a1a24"/><circle cx="17.200" cy="-15.200" r="1" fill="#fff"/><ellipse cx="11" cy="-7" rx="4" ry="2.600" fill="#ff6f91" opacity=".55"/><path d="M0 26v7M7 25v8" stroke="#d98a2b" stroke-width="2" stroke-linecap="round"/></g>`] }
  const [g2, c] = gop([con(276, 104, 1, ['#ffd45c', '#ff9f2e', '#ff8a3c', '#f0632b']), con(352, 100, -1, ['#7fd0ff', '#3b8ff0', '#5b7bf5', '#3d55d8'])])
  const [g3, t] = gop([timNoi(314, 52, 1.700, '#ff8fb0', '#e8336f'), timNoi(292, 28, .75, '#ffb3c8', '#f25a88', -14), timNoi(340, 22, .95, '#ffb3c8', '#f25a88', 12)])
  const canh = `<g fill="none" stroke="#8a4a3a" stroke-linecap="round" filter="url(#s1)"><path d="M400 150C360 134 320 140 286 137 262 135 246 142 232 152" stroke-width="6"/><path d="M340 138c-8 14-20 22-34 28" stroke-width="3.400"/><path d="M372 142c-2 16 2 28 8 38" stroke-width="3.400"/></g>`
  const la = (x, y, q) => `<path transform="translate(${x} ${y}) rotate(${q})" d="M0 0C6-9 18-9 24 0 18 9 6 9 0 0z" fill="#5fc58a" filter="url(#s1)"/>`
  const [g4, b] = gop([[238, 152, 14, 10, HONG], [304, 166, 15, 30, HONG], [380, 178, 15, 0, TRANG], [322, 146, 10, 0, TRANG], [262, 144, 9, 20, TRANG], [370, 150, 11, 12, HONG]].map(a => bong(...a)))
  const ds = g1 + g2 + g3 + g4, vat = canh + la(250, 158, 40) + la(330, 156, 60) + la(384, 160, -20) + b + c + t, roi = canhHoa(228, 90, 30, .8, '#ff9dbb') + canhHoa(248, 190, -40, .8, '#ff9dbb') + canhHoa(222, 40, 60, .6, '#ffb7cc')
  phu('g', ds, '<g/>', `<g transform="translate(0 20)">${vat}${roi}</g>`, `<circle cx="314" cy="90" r="110" fill="${glow}"/>${vat}`, .56)
  const [e1, d2] = doi([['M0 214C80 196 160 214 240 204 310 196 350 192 390 196V250H0z', ['#ffa9c0', '#ff8aac']], ['M0 236C90 220 180 234 260 226 320 220 360 216 390 218V250H0z', ['#f76b97', '#e84a7f']]])
  const [e2, bh] = gop([[40, 214, 13, 0, TRANG], [92, 226, 10, 20, HONG], [300, 216, 12, 10, TRANG], [352, 212, 15, 30, HONG]].map(a => bong(...a)))
  tep('g_nen', ds + e1 + e2, d2 + bh)
  viet('g', ds + e1, `<circle cx="314" cy="90" r="130" fill="${glow}"/>${d2}${vat}${roi}`)
}
{ // H · Bóng bay
  const [g1, glow] = rg([[0, '#e9fff6', .75], [1, '#e9fff6', 0]])
  const qua = (x, y, r, a, b) => { const [d, f] = lg([a, b], .2, 0, .8, 1); return [d, `<g filter="url(#s)"><path d="M${x} ${y + r * 1.22}c${-r * 1.15} ${-r * .55} ${-r} ${-r * 1.1} ${-r} ${-r * 1.28}a${r} ${r} 0 0 1 ${2 * r} 0c0 ${r * .18} ${r * .15} ${r * .73} ${-r} ${r * 1.28}z" fill="${f}"/><path d="M${x - 3} ${y + r * 1.22 + 4}l3-5 3 5z" fill="${b}"/><ellipse cx="${x - r * .4}" cy="${y - r * .45}" rx="${r * .18}" ry="${r * .32}" transform="rotate(28 ${x - r * .4} ${y - r * .45})" fill="#fff" opacity=".6"/></g>`] }
  const Q = [[272, 78, 19, '#ffe27a', '#ffb21f'], [368, 76, 20, '#c9a4ff', '#8a55f0'], [296, 42, 20, '#ff9ec0', '#f04a86'], [346, 36, 20, '#ffb073', '#fb7032'], [322, 84, 23, '#ff8a86', '#e63950']]
  const [g2, q] = gop(Q.map(a => qua(...a))), day = Q.map(([x, y, r]) => `<path d="M${x} ${y + r * 1.22 + 4}Q${(x + 322) / 2 + (x < 322 ? 6 : -6)} 134 322 158" stroke="#fff" stroke-width="1.100" fill="none" opacity=".85"/>`).join('')
  const [g3, hop] = lg(['#ffffff', '#ffe9ee']), [g4, nap] = lg(['#ff7d95', '#ec3f63'])
  const quaTang = `<g filter="url(#s)"><rect x="294" y="164" width="56" height="42" rx="5" fill="${hop}"/><rect x="316" y="164" width="12" height="42" fill="#ff5f7e"/><rect x="288" y="154" width="68" height="15" rx="5" fill="${nap}"/><rect x="315" y="154" width="14" height="15" fill="#ffd45c"/><path d="M322 154c-6-14-22-14-21-4 1 6 12 6 21 4zM322 154c6-14 22-14 21-4-1 6-12 6-21 4z" fill="#ffd45c"/><circle cx="322" cy="153" r="4" fill="#ffb21f"/></g>`
  const giay = [[238, 60, 20, '#ffd45c'], [250, 112, -30, '#ff8fb0'], [226, 28, 50, '#fff'], [386, 122, 15, '#ffd45c'], [262, 20, -20, '#ffb073'], [384, 24, 40, '#fff'], [272, 142, 60, '#c9a4ff'], [376, 150, -40, '#ff8fb0']].map(([x, y, a, m]) => `<rect x="${x}" y="${y}" width="8" height="4" rx="1.500" transform="rotate(${a} ${x} ${y})" fill="${m}"/>`).join('') + [[232, 92, '#ff8fb0'], [246, 40, '#fff'], [390, 100, '#fff'], [258, 168, '#ffd45c']].map(([x, y, m]) => `<circle cx="${x}" cy="${y}" r="2.600" fill="${m}"/>`).join('')
  const [g5, h] = doi([['M0 212C80 194 170 210 240 202 310 194 350 192 390 192V250H0z', ['#5fd8c0', '#35bfa9']], ['M0 236C90 220 170 232 250 226 320 220 350 214 390 216V250H0z', ['#27ab9c', '#128f8b']]])
  const ds = g1 + g2 + g3 + g4 + g5, vat = day + q + quaTang
  phu('h', ds, h + vat, giay + `<g transform="translate(-190 60)">${giay}</g>`, `<circle cx="322" cy="90" r="110" fill="${glow}"/>${giay}${day}${q}`, .6)
  viet('h', ds, `<circle cx="322" cy="90" r="130" fill="${glow}"/>${giay}${h}${vat}`)
}
{ // I · Cầu vồng
  const [g1, glow] = rg([[0, '#fff3c4', .9], [1, '#fff3c4', 0]]), M7 = ['#ff6b81', '#ff9a4a', '#ffd84d', '#6fdc8c', '#58b8ff', '#b58bff']
  const cv = `<g fill="none" stroke-width="11" filter="url(#s1)">${M7.map((c, i) => `<path d="M${226 + i * 10.500} 190a${94 - i * 10.500} ${94 - i * 10.500} 0 0 1 ${188 - i * 21} 0" stroke="${c}"/>`).join('')}</g>`
  const [g2, t] = gop([timNoi(262, 48, 1.100, '#ffb0c4', '#f04a78', -14), timNoi(352, 36, 1.500, '#ffb0c4', '#f04a78', 10), timNoi(312, 66, .8, '#ffe08a', '#ffb21f', 0)])
  const dieu = `<g filter="url(#s1)"><path d="M380 60c-6 12 4 18-2 30" stroke="#fff" stroke-width="1.200" fill="none"/></g>`
  const sao = lap(236, 78, 1.100) + lap(296, 22, .9, '#ffe48a') + lap(384, 78, 1, '#ffe48a') + lap(226, 24, .7) + lap(330, 100, .7) + lap(250, 116, .6, '#ffe48a')
  const mayDuoi = may(190, 176, .95, 1) + may(340, 172, 1, 1), mayXa = may(272, 196, 1, .85) + may(84, 208, 1, .6) + may(-20, 200, 1.050, .5)
  const ds = g1 + g2
  phu('i', ds, cv + mayXa + mayDuoi + may(20, 214, 1.300, .8) + may(150, 220, 1.200, .9), `${t}${sao}` + may(30, 120, .7, .55), `<circle cx="320" cy="170" r="110" fill="${glow}"/><g transform="translate(0 -30)">${cv}</g>${lap(262, 40, 1)}${lap(300, 24, .8, '#ffe48a')}${t}`, .6)
  viet('i', ds, `<circle cx="320" cy="180" r="120" fill="${glow}"/>${cv}${t}${sao}${mayXa}${mayDuoi}`)
}
{ // J · Hướng dương
  const [g1, glow] = rg([[0, '#ffffff', .9], [1, '#ffffff', 0]]), [g2, c1] = lg(['#ffd21f', '#ff9f0a']), [g3, c2] = lg(['#ffe768', '#ffbe14']), [g4, nh] = rg([[0, '#a85a1e'], [.7, '#7a3a10'], [1, '#5e2a0a']])
  const hd = (x, y, s, q = 0) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${q})" filter="url(#s)">${[...Array(16)].map((_, i) => `<path transform="rotate(${i * 22.5})" d="M0-12C-7-20-6-32 0-38 6-32 7-20 0-12z" fill="${c1}"/>`).join('')}${[...Array(16)].map((_, i) => `<path transform="rotate(${i * 22.5 + 11})" d="M0-11C-6-18-5-27 0-32 5-27 6-18 0-11z" fill="${c2}"/>`).join('')}<circle r="15" fill="${nh}"/>${[...Array(12)].map((_, i) => { const a = i * 30 * Math.PI / 180; return `<circle cx="${(10 * Math.cos(a)).toFixed(1)}" cy="${(10 * Math.sin(a)).toFixed(1)}" r="1.200" fill="#ffc93c" opacity=".8"/>` }).join('')}${[...Array(6)].map((_, i) => { const a = i * 60 * Math.PI / 180; return `<circle cx="${(5 * Math.cos(a)).toFixed(1)}" cy="${(5 * Math.sin(a)).toFixed(1)}" r="1.100" fill="#ffc93c" opacity=".7"/>` }).join('')}</g>`
  const than = (x, y, y2, c = '#3f9b3f') => `<path d="M${x} ${y}C${x - 4} ${y + 30} ${x + 3} ${y2 - 20} ${x} ${y2}" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`
  const la = (x, y, q, s = 1) => `<g transform="translate(${x} ${y}) rotate(${q}) scale(${s})" filter="url(#s1)"><path d="M0 0C8-14 26-16 36-4 26 8 10 10 0 0z" fill="#58b848"/><path d="M3-1C14-4 24-5 33-4" stroke="#2f8a35" stroke-width="1.200" fill="none"/></g>`
  const [g5, h] = doi([['M0 200C70 182 140 194 210 186 290 176 330 166 390 162V250H0z', ['#cdeb8a', '#a8d95a']], ['M0 226C90 206 170 220 240 210 310 202 350 196 390 196V250H0z', ['#7cc74e', '#4aa63c']]])
  const ong = (x, y, s, q) => `<g transform="translate(${x} ${y}) rotate(${q}) scale(${s})" filter="url(#s1)"><ellipse cx="-3" cy="-8" rx="5" ry="8" transform="rotate(-24 -3 -8)" fill="#fff" opacity=".9"/><ellipse cx="5" cy="-8" rx="5" ry="8" transform="rotate(20 5 -8)" fill="#fff" opacity=".9"/><ellipse rx="11" ry="7.500" fill="#ffc21f"/><path d="M-3-7v14M3-7v14" stroke="#4a2a10" stroke-width="3"/><circle cx="8" cy="-1.500" r="1.300" fill="#3a1d08"/></g>`
  const bay = `<path d="M232 108c-10-10 4-20 10-10s-14 18-24 6" stroke="#c98a1a" stroke-width="1.400" stroke-dasharray="2 4" fill="none" stroke-linecap="round"/>${ong(246, 104, .85, -10)}`
  const [g6, t] = gop([timNoi(268, 34, 1, '#ff9aa8', '#ee4a63', -12), timNoi(290, 16, .7, '#ff9aa8', '#ee4a63', 10)])
  const ds = g1 + g2 + g3 + g4 + g5 + g6, vat = than(334, 96, 214) + than(282, 138, 214) + than(376, 140, 214) + la(334, 156, -150, .8) + la(335, 170, -20, .75) + la(282, 176, -160, .6) + hd(334, 80, 1.250) + hd(282, 134, .72, 8) + hd(378, 138, .8, 5)
  phu('j', ds, h + vat + than(40, 196, 236) + hd(40, 186, .6, 4) + than(74, 212, 240) + hd(74, 206, .42), t + bay + may(20, 96, .6, .9), `<circle cx="334" cy="80" r="110" fill="${glow}"/>${bay}${vat}${t}`, .56)
  viet('j', ds, `<circle cx="334" cy="80" r="130" fill="${glow}"/>${h}${bay}${vat}${t}`)
}
// Hai bông kề nhau: Linh và Mai
for (const [t, [a, b]] of Object.entries({ f: [VANG, CAM], g: [HONG, VANG], h: [NGOC, HONG], i: [TIMHOA, VANG], j: [VANG, TRANG] })) { const [d1, h1] = bong(50, 56, 40, -8, a), [d2, h2] = bong(88, 82, 27, 14, b); writeFileSync(new URL(`./canh/bong_${t}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs>${BONG}${d1}${d2}</defs>${h1}${h2}</svg>`) }
// Bông nhỏ cho màn mở, đăng nhập
for (const [t, c] of Object.entries({ a: VANG, b: HONG, c: VANG, d: TRANG, e: VANG })) { const [d, h] = bong(60, 62, 52, 0, c); writeFileSync(new URL(`./canh/bong_${t}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs>${BONG}${d}</defs>${h}</svg>`) }
{ const [d, h] = timNoi(12, 13.500, 1.050, '#ff8fa3', '#ea3a5e'); writeFileSync(new URL('./canh/tim.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs>${BONG}${d}</defs>${h}</svg>`) }

/* ── Bộ màu Quan Âm Tứ Thủ (k–n): chỉ lấy màu, sen, trăng, mây, hào quang, tràng pha lê; KHÔNG vẽ hình Ngài, không dùng chữ chân ngôn ── */
// Sen nhìn ngang: [gốc cánh, ngọn cánh, viền]
const sen = (x, y, s, [a, b, v]) => {
  const [d1, sau] = lg([b, a]), [d2, tr] = lg([b, a, a]), P = 'M0 2C-15-9-17-34 0-54 17-34 15-9 0 2z'
  const hang = (goc, k, f, o = 1) => goc.map(q => `<path transform="rotate(${q}) scale(${k})" d="${P}" fill="${f}" stroke="${v}" stroke-opacity=".55" stroke-width="${(.9 / k).toFixed(2)}" opacity="${o}"/>`).join('')
  return [d1 + d2, `<g transform="translate(${x} ${y}) scale(${s})" filter="url(#s)">${hang([-84, 84], .8, sau)}${hang([-58, 58, -30, 30, 0], 1, sau)}${hang([-72, 72, -44, 44, -15, 15], .9, tr)}${hang([-56, 56, -28, 28, 0], .68, tr)}<path d="M-26 3C-12 9 12 9 26 3 14 13-14 13-26 3z" fill="#3fae7c"/></g>`]
}
const TRANGSEN = ['#ffffff', '#ffc4da', '#e27aa6'], HONGSEN = ['#ffe3f0', '#e0569a', '#b0307c'], TIMSEN = ['#f6e6ff', '#b06ae0', '#7d3cb8']
const trang = (x, y, r, vien = '#e6b84a') => { const [d, f] = rg([[0, '#ffffff'], [.72, '#fdfeff'], [1, '#e3eefb']]); return [d, `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" filter="url(#s)"/><circle cx="${x}" cy="${y}" r="${r + 4.5}" fill="none" stroke="${vien}" stroke-width="1.600"/>`] }
const trangHat = (x, y, r, n, q = 3.6) => { const [d, f] = rg([[0, '#ffffff'], [.5, '#e6f4ff'], [1, '#9cc8ee']]); return [d, `<g filter="url(#s1)">${[...Array(n)].map((_, i) => { const t = i / n * 2 * Math.PI - Math.PI / 2; return `<circle cx="${(x + r * Math.cos(t)).toFixed(1)}" cy="${(y + r * Math.sin(t)).toFixed(1)}" r="${i ? q : q * 1.5}" fill="${i ? f : '#f0c04a'}"/>` }).join('')}</g>`] }
const tia = (x, y, r1, r2, n, c, w = 1) => `<g stroke="${c}" stroke-width="${w}" stroke-linecap="round">${[...Array(n)].map((_, i) => { const t = i / n * 2 * Math.PI, R = i % 2 ? r2 : (r1 + r2) / 2 + 2; return `<path d="M${(x + r1 * Math.cos(t)).toFixed(1)} ${(y + r1 * Math.sin(t)).toFixed(1)}L${(x + R * Math.cos(t)).toFixed(1)} ${(y + R * Math.sin(t)).toFixed(1)}"/>` }).join('')}</g>`
const laSen = (x, y, w, a = '#5cc493', b = '#2c9468') => { const [d, f] = lg([a, b]); return [d, `<g filter="url(#s1)"><ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * .27}" fill="${f}"/><path d="M${x - w * .8} ${y}q${w * .8} ${-w * .16} ${w * 1.6} 0M${x} ${y - w * .24}v${w * .48}" stroke="#fff" stroke-opacity=".35" stroke-width="1" fill="none"/></g>`] }
const lua = (p, w, a, b) => { const [d, f] = lg([a, b], 0, 0, 1, 1); return [d, `<path d="${p}" fill="none" stroke="#e8bd52" stroke-width="${w + 4}" stroke-linecap="round" filter="url(#s)"/><path d="${p}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round"/>`] }

{ // K · Nguyệt bạch: trắng trăng thu, trời lam, viền vàng
  const [g1, glow] = rg([[0, '#ffffff', 1], [1, '#ffffff', 0]]), [g2, tr] = trang(318, 86, 58), [g3, hat] = trangHat(318, 86, 72, 40), [g4, hoa] = sen(318, 150, 1.120, TRANGSEN), [g5, l] = gop([laSen(268, 190, 34), laSen(366, 192, 32)])
  const ds = g1 + g2 + g3 + g4 + g5, vat = tr + hat + may(222, 150, .52, .95) + hoa
  const mm = may(188, 184, .95, .95) + may(332, 176, .9, 1) + may(88, 206, 1, .85) + may(-22, 200, 1.080, .8)
  const [n2, n3] = sen(300, 206, 1, TRANGSEN), [n4, n5] = sen(58, 222, .62, HONGSEN)
  phu('k', ds + n2 + n4, mm + l + n3 + n5 + may(150, 222, 1.200, .95), `<g transform="translate(18 14) scale(.95)">${tr}${hat}</g>` + may(24, 96, .8, .85) + may(214, 128, .7, .95), `<circle cx="318" cy="90" r="118" fill="${glow}"/>${vat}`, .56)
  viet('k', ds, `<circle cx="318" cy="90" r="140" fill="${glow}"/>${vat}${mm}`)
}
{ // L · Hào quang: lam, đỏ, viền lục, trăng và sen ở giữa
  const cx = 316, cy = 104, V = [[77, '#ffd76a'], [75, '#1fb98f'], [67.5, '#ffe9b0'], [66, '#e8505a'], [56.500, '#ffe9b0'], [55, '#3f82ee'], [45, '#8fc4ff'], [42.500, '#ffe9b0']]
  const [g1, glow] = rg([[0, '#fff3c0', .85], [1, '#fff3c0', 0]]), [g2, tr] = trang(cx, cy, 36, '#ffd76a'), [g3, hoa] = sen(cx, 176, .98, TRANGSEN)
  const [g4, ngoc] = rg([[0, '#d9fbff'], [.55, '#4fc4e8'], [1, '#1f7fc4']])
  const [g5, cq] = lg(['#7fe6bf', '#16a37d']), quang = [...Array(24)].map((_, i) => `<path transform="translate(${cx} ${cy}) rotate(${i * 15})" d="M-10-74C-11-86-5-93 0-98 5-93 11-86 10-74z" fill="${cq}" stroke="#ffd76a" stroke-width="1.100"/>`).join('') + V.map(([r, c]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>`).join('')
  const mani = `<g transform="translate(${cx} 92)" filter="url(#s1)"><path d="M0-24C8-13 14-7 14 3A14 14 0 0 1-14 3C-14-7-8-13 0-24z" fill="url(#${ngoc.slice(5, -1)})" stroke="#f0c04a" stroke-width="2"/><path d="M-5-3c1-4 3-7 5-9" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/></g>`
  const ds = g1 + g2 + g3 + g4 + g5, vat = `<g filter="url(#s)">${quang}</g>${tr}${mani}${hoa}`
  const mm = may(196, 188, .85, .95) + may(338, 182, .85, 1) + may(92, 210, .95, .7) + may(-16, 204, 1, .6)
  phu('l', ds, `<g transform="translate(0 28)">${vat}</g>` + mm + may(160, 224, 1.200, .9), may(290, 40, .9, .85) + may(30, 86, .7, .6) + lap(120, 40, 1, '#ffe48a') + lap(236, 70, .8), `<circle cx="${cx}" cy="${cy}" r="130" fill="${glow}"/>${vat}`, .54)
  viet('l', ds, `<circle cx="${cx}" cy="${cy}" r="150" fill="${glow}"/>${vat}${mm}${lap(228, 36, .9, '#ffe48a')}${lap(232, 78, .6)}`)
}
{ // M · Toà sen: hồng tím, lá xanh, trăng
  const [g1, glow] = rg([[0, '#ffffff', 1], [1, '#ffffff', 0]]), [g2, tr] = trang(330, 58, 38), [g3, h1] = sen(322, 170, 1.480, HONGSEN), [g4, h2] = sen(254, 184, .72, TIMSEN), [g5, h3] = sen(380, 188, .7, TRANGSEN), [g6, l] = gop([laSen(286, 190, 44), laSen(364, 194, 40), laSen(236, 198, 30)])
  const [g7, n] = doi([['M0 208C60 198 120 210 190 204 270 198 330 200 390 196V250H0z', ['#cfeef2', '#a8dde6']], ['M0 230C80 220 160 232 240 226 310 222 350 220 390 220V250H0z', ['#8fd0dc', '#63b7c9']]])
  const ds = g1 + g2 + g3 + g4 + g5 + g6 + g7, vat = l + h2 + h3 + h1
  const nang = canhHoa(238, 72, 30, .8, '#f0a3cb') + canhHoa(262, 40, -40, .7, '#d9a6ee') + canhHoa(228, 118, 70, .7, '#f0a3cb') + canhHoa(384, 104, 20, .8, '#d9a6ee')
  phu('m', ds, n + vat, `<g transform="translate(6 34)">${tr}</g>` + may(262, 100, .7, .9) + may(26, 120, .7, .8) + canhHoa(238, 190, 30, .9, '#f0a3cb') + canhHoa(80, 210, -40, .8, '#d9a6ee') + canhHoa(190, 40, 60, .7, '#f0a3cb'), `<circle cx="322" cy="100" r="116" fill="${glow}"/>${tr}<g transform="translate(0 -8)">${vat}</g>${nang}`, .47)
  viet('m', ds, `<circle cx="322" cy="100" r="140" fill="${glow}"/>${tr}${may(214, 92, .5, .9)}${n}${vat}${nang}`)
}
{ // N · Thiên y: đỏ, dải lụa lục viền vàng, trăng sen
  const [g1, glow] = rg([[0, '#ffdf8a', .8], [1, '#ffdf8a', 0]]), [g2, tr] = trang(322, 84, 50, '#ffd76a'), [g3, hoa] = sen(322, 146, 1.040, TRANGSEN), [g4, hat] = trangHat(322, 84, 64, 36, 3.3)
  const LUA = ['M150 250C196 236 220 206 268 206 316 206 344 190 390 168V250z', 'M210 250C246 238 276 222 316 222 350 222 370 210 390 198V250z'], [g5, l1] = lg(['#35c493', '#0f8f68']), [g6, l2] = lg(['#23b083', '#0a7455']), lu = `<g filter="url(#s)"><path d="${LUA[0]}" fill="${l1}" stroke="#ffd76a" stroke-width="2"/><path d="${LUA[1]}" fill="${l2}" stroke="#ffd76a" stroke-width="1.600"/></g>`
  const [g7, h] = doi([['M0 218C90 200 170 214 240 206 310 198 350 196 390 196V250H0z', ['#d62f3d', '#b81d33']]])
  const ds = g1 + g2 + g3 + g4 + g5 + g6 + g7, vat = tia(322, 84, 72, 90, 44, '#ffd76a', 1.300) + tr + hat + lu + hoa
  phu('n', ds, h + `<g transform="translate(0 14)">${vat}</g><rect y="262" width="1" height="1" fill="none"/>`, lap(300, 44, 1.100, '#ffe48a') + lap(340, 90, .8) + lap(60, 70, .9, '#ffe48a') + may(26, 110, .7, .25) + may(268, 120, .7, .25), `<circle cx="322" cy="90" r="120" fill="${glow}"/>${tia(322, 84, 72, 90, 44, '#ffd76a', 1.300)}${tr}${hat}${hoa}`, .56)
  viet('n', ds, `<circle cx="322" cy="90" r="140" fill="${glow}"/>${h}${vat}${lap(232, 40, .9, '#ffe48a')}${lap(248, 96, .6)}`)
}
for (const [t, c] of Object.entries({ k: TRANGSEN, l: TRANGSEN, m: HONGSEN, n: TRANGSEN })) { const [d1, tr] = trang(60, 48, 34), [d2, h] = sen(60, 90, .92, c); writeFileSync(new URL(`./canh/bong_${t}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs>${BONG}${d1}${d2}</defs>${tr}${h}</svg>`) }
