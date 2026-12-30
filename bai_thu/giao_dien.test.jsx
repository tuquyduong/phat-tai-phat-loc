// Giao diện gốm men Lục Tara và bộ thay emoji bằng hình: hình đủ, màu đủ, dữ liệu không bị đổi, tên app là Linh Mai.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import React from 'react'
import { renderToStaticMarkup as ve } from 'react-dom/server'
import { HINH, co, kieu } from '../src/bieu/bang'
import { EMOJI_GROUPS } from '../src/components/EmojiPick'
import Bieu from '../src/components/shared/Bieu'

const doc = f => readFileSync(f, 'utf8')
const css = doc('src/giao_dien/mau.css') + doc('src/giao_dien/giao_dien.css')
const moiTep = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? moiTep(join(d, e.name)) : /\.jsx?$/.test(e.name) ? [join(d, e.name)] : [])

describe('Màu và hình', () => {
  it('mọi biến màu đang dùng đều có giá trị', () => {
    const co = new Set([...css.matchAll(/(--[a-z0-9-]+):/g)].map(m => m[1]))
    const thieu = [...new Set([...(css + doc('src/index.css')).matchAll(/var\((--[a-z0-9-]+)\)/g)].map(m => m[1]))].filter(v => !co.has(v))
    expect(thieu).toEqual([])
    for (const k of 'npgrbvk') for (const n of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]) expect(co.has(`--${k}-${n}`), `--${k}-${n}`).toBe(true)
  })
  it('mọi tệp hình trong CSS đều có thật', () => {
    const ds = [...css.matchAll(/url\(([^)]+)\)/g)].map(m => join('src/giao_dien', m[1]))
    expect(ds.length).toBeGreaterThan(5); expect(ds.filter(f => !existsSync(f))).toEqual([])
  })
  it('mọi emoji trong bảng chọn và bảng đổi đều có hình', () => {
    const chon = EMOJI_GROUPS.flatMap(([, s]) => typeof s === 'string' ? s.split(' ') : s).filter(Boolean)
    expect(chon.length).toBeGreaterThan(50)
    expect([...new Set(chon)].filter(e => !ve(<Bieu e={e} />).includes('background-image'))).toEqual([])
    expect(Object.values(HINH).filter(k => !co(k))).toEqual([])
    for (const k of ['home', 'expenses', 'lab', 'jewelry', 'viec']) expect(kieu(k, true).backgroundSize).toBe('100% 100%')
  })
  const luat = ten => css.split('\n').filter(d => d.split('{')[0].split(',').includes(ten) && /background:/.test(d)).map(d => d.match(/background:([^;}]*)/)[1])
  const thuChi = doc('src/pages/Expenses.jsx')
  it('Thu xanh, Chi đỏ: màu nút không bị quy tắc khác đè', () => {
    for (const t of ['.vc-chi', 'button.bg-red-500', 'button.bg-red-600']) { expect(luat(t).at(-1)).toMatch(/#bf3f4a/); expect(luat(t).at(-1)).toContain('!important') }
    expect(luat('.vc-thu').at(-1)).toBe('var(--nut)!important')
  })
  it('Thu xanh, Chi đỏ: đúng nút, đúng lớp', () => {
    expect(thuChi).toMatch(/handleAddTx\('expense'\)} className="vc vc-chi">/); expect(thuChi).toMatch(/handleAddTx\('income'\)} className="vc vc-thu">/)
    expect(thuChi).toMatch(/formType==='expense'\?'bg-red-500 text-white[^>]*>💸 Chi</); expect(thuChi).toMatch(/formType==='income'\?'bg-green-500 text-white[^>]*>💰 Thu</)
    expect(thuChi).toContain("formType==='expense'?'bg-red-500':'bg-green-500'} text-white rounded-xl")
  })
  it('số tiền: vào xanh, ra đỏ, chuyển chỗ thì xám', () => {
    const f = thuChi.match(/const txColor = \(tx\) => \{[\s\S]*?\n  \}/)[0]
    const mau = new Function(`${f}; return txColor`)()
    expect(['income', 'expense', 'transfer', 'pay_credit', 'adjust'].map(type => mau({ type }))).toEqual(['text-green-600', 'text-red-600', 'text-gray-600', 'text-gray-600', 'text-gray-600'])
  })
  it('màu chính là xanh lá, màu báo là đỏ, không sót men đỏ cũ', () => {
    const bang = doc('src/giao_dien/mau.css'), so = k => bang.match(new RegExp(`--${k}:(\\d+) (\\d+) (\\d+)`)).slice(1).map(Number)
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), xanh = ([r, g, b]) => g > r && g > b, bien = k => hex(css.match(new RegExp(`--${k}:(#[0-9a-f]{6})`))[1])
    for (const n of [400, 500, 600, 700, 800, 900]) { expect(xanh(so(`p-${n}`))).toBe(true); expect(so(`r-${n}`)[0]).toBeGreaterThan(so(`r-${n}`)[1] * 1.5) }
    for (const k of ['do', 'do2', 'do3', 'troi']) expect(xanh(bien(k))).toBe(true)
    const mf = JSON.parse(doc('public/manifest.json')), tc = doc('index.html').match(/theme-color" content="(#[0-9a-f]{6})/)[1]
    for (const h of [mf.theme_color, mf.background_color, tc]) expect(xanh(hex(h))).toBe(true)
  })
  it('không dùng color-mix (iPhone đời cũ hiện nút trong suốt)', () => expect(css).not.toContain('color-mix'))
})

describe('Emoji hiện thành hình, dữ liệu giữ nguyên', () => {
  it('chữ trên màn: thay emoji, giữ đủ chữ', () => {
    const h = ve(<p>💰 Tiền chợ 🥬 hôm nay</p>)
    expect(h.replace(/<[^>]+>/g, '')).toBe(' Tiền chợ  hôm nay'); expect(h.match(/class="bt"/g)).toHaveLength(2)
  })
  it('ô nhập, vùng gõ, ô chọn: không bị đụng vào giá trị', () => {
    expect(ve(<input defaultValue="🍜 Phở" />)).toContain('value="🍜 Phở"')
    expect(ve(<textarea defaultValue="🍜 Phở" />)).toContain('🍜 Phở')
    expect(ve(<select defaultValue="🍜"><option value="🍜">🍜 Ăn uống</option></select>)).toMatch(/value="🍜"[^>]*>Ăn uống</)
  })
  it('ô chọn không ghi value: giá trị vẫn là chữ gốc có emoji', () => expect(ve(<select><option>💍 Cưới</option></select>)).toMatch(/value="💍 Cưới"[^>]*>Cưới</))
  it('emoji có màu da, ghép nhiều hình: không vỡ', () => {
    expect(ve(<p>👍🏻 ok</p>)).toMatch(/^<p><i class="bt"[^>]*><\/i> ok<\/p>$/); expect(ve(<p>👩🏻‍🍳 bếp</p>)).toBe('<p>👩🏻‍🍳 bếp</p>')
  })
  it('emoji lạ chưa có hình thì hiện như cũ, số và dấu tiền không đổi', () => {
    expect(ve(<Bieu e="🦄" />)).toContain('🦄'); expect(ve(<b>1.234.567đ · −5% → 3</b>).replace(/<[^>]+>/g, '')).toMatch(/^1\.234\.567đ · −5% .? ?3$/)
  })
})

describe('Đáy màn trên iPhone', () => {
  it('có viewport-fit=cover, không thì iPhone báo vùng an toàn = 0 và thanh dưới dính sát mép', () => {
    expect(doc('index.html')).toMatch(/name="viewport"[^>]*viewport-fit=cover/)
    expect(css).toMatch(/--day:max\(7px,env\(safe-area-inset-bottom/); expect(css).toMatch(/\.thanh-tab\{padding-bottom:var\(--day\)/)
  })
})

describe('Tên app và màn mở', () => {
  it('trang gốc, manifest, thông báo: đều là Linh Mai, có màn mở', () => {
    const h = doc('index.html'), m = JSON.parse(doc('public/manifest.json'))
    expect(h).toContain('id="mo"'); expect(h).toContain('content="Linh Mai"'); expect(m.short_name).toBe('Linh Mai')
    for (const i of m.icons) expect(existsSync('public' + i.src), i.src).toBe(true)
    for (const f of ['index.html', 'public/manifest.json', 'public/sw.js']) expect(doc(f), f).not.toContain('Chi Mai')
  })
  it('không còn chữ Chi Mai hiện trên màn', () => {
    const con = moiTep('src').flatMap(f => doc(f).split('\n').filter(d => d.includes('Chi Mai') && !/^\s*(\/\/|\*|\{?\/\*)/.test(d) && !/\/\/.*Chi Mai/.test(d)).map(d => f + ': ' + d.trim().slice(0, 80)))
    expect(con).toEqual([])
  })
  it('main.jsx bỏ màn mở sau khi app dựng xong', () => expect(doc('src/main.jsx')).toMatch(/getElementById\('mo'\)[\s\S]*mo\.remove\(\)/))
})
