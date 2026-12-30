// Mọi chữ hiện trên màn đi qua đây: gặp emoji thì thay bằng hình của Linh Mai (không đụng dữ liệu, không đụng chỗ gọi).
import * as R from 'react/jsx-runtime'
import { HINH, CHU, CHAM, NET, bo, kieu } from '../bang'
const E = '(?:\\p{Extended_Pictographic}|[\\u2190-\\u21FF\\u2300-\\u23FF\\u25A0-\\u27BF\\u2B00-\\u2BFF])'
const M = '(?:\\uFE0F|\\p{Emoji_Modifier})?'                                    // chữ hình có màu da thì đi liền một khối
const RE = new RegExp(`${E}${M}(?:\\u200D${E}${M})*`, 'gu'), CO = new RegExp(E, 'u')
const BO_QUA = new Set(['option', 'textarea', 'title', 'style', 'script', 'text', 'tspan'])
const NUT_MAU = /\bbg-(green|emerald|purple|red|blue|gray|amber)-(500|600|700|800|900)\b|\btext-white\b/
const mot = (m, k, net) => {
  const e = bo(m)
  if (CHAM[e]) return R.jsx('i', { className: 'cham', style: { background: CHAM[e] }, 'aria-hidden': true }, k)
  if (HINH[e] && !(NET.has(e) && CHU[e])) return R.jsx('i', { className: net ? 'bt khung' : 'bt', style: kieu(HINH[e]), 'aria-hidden': true }, k)
  return CHU[e] ? R.jsx('i', { className: 'bn', 'aria-hidden': true, children: CHU[e] }, k) : m
}
const tach = (s, net) => {
  const r = []; let i = 0
  for (const m of s.matchAll(RE)) { if (m.index > i) r.push(s.slice(i, m.index)); r.push(mot(m[0], 'e' + m.index, net)); i = m.index + m[0].length }
  if (i < s.length) r.push(s.slice(i))
  return r
}
const doi = (t, p) => {
  if (typeof t !== 'string' || !p) return p
  const c = p.children, ph = typeof p.placeholder === 'string' && CO.test(p.placeholder)
  if (ph) p = { ...p, placeholder: p.placeholder.replace(RE, '').trim() }
  if (t === 'option' && typeof c === 'string' && CO.test(c)) return { ...p, value: p.value === undefined ? c : p.value, children: c.replace(RE, m => /[\u2190-\u21FF]/.test(m) ? m : '').trim() }   // ô chọn của điện thoại không hiện được hình
  if (BO_QUA.has(t)) return p
  const net = NUT_MAU.test(p.className || '')
  if (typeof c === 'string') return CO.test(c) ? { ...p, children: tach(c, net) } : p
  if (Array.isArray(c) && c.some(x => typeof x === 'string' && CO.test(x))) return { ...p, children: c.map((x, i) => typeof x === 'string' && CO.test(x) ? R.jsx(R.Fragment, { children: tach(x, net) }, 't' + i) : x) }
  return p
}
export const Fragment = R.Fragment
export const jsx = (t, p, k) => { const q = doi(t, p); return Array.isArray(q?.children) && q !== p ? R.jsxs(t, q, k) : R.jsx(t, q, k) }
export const jsxs = (t, p, k) => R.jsxs(t, doi(t, p), k)
