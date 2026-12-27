// @vitest-environment node
// Nút "Lấy số" thử với POS giả nói đúng khuôn HOP_DONG_CHI_MAI.md
import { describe, it, expect } from 'vitest'
import { keHoach, layCua, layHet, themNgay, ngayVN, NGAY_DAU, TRUONG } from '../supabase/functions/pos-lay-so/loi.js'
import { dungSo } from '../src/lib/tqdNguon'

const nghi = async () => {}
const du = (cua, d) => ({ ...Object.fromEntries(TRUONG[cua].split(' ').map(k => [k, null])), ...d })       // đủ trường như hợp đồng
function posGia({ dong = {}, chan = () => null } = {}) {
  const goi = []
  return { goi, fetch: async (url, o) => {
    const u = new URL(url), cua = u.pathname.replace('/api/chimai', ''), p = Object.fromEntries(u.searchParams); goi.push({ cua, ...p, khoa: o.headers.Authorization })
    const c = chan(cua, p, goi.length); if (c instanceof Error) throw c; if (c) return new Response(JSON.stringify(c.b ?? { error: 'x', code: 'Y' }), { status: c.s ?? 200 })
    if (['/tien', '/mon-bo', '/giu-khach'].includes(cua) && !dong[cua]) return new Response('{"error":"x","code":"KHONG_CO_CUA"}', { status: 404 })
    const ds = (dong[cua] || []).map(d => du(cua, d)).filter(d => !p.tu || (d.ngay >= p.tu && d.ngay <= p.den)), t = +p.trang
    return new Response(JSON.stringify({ success: true, data: ds.slice((t - 1) * 500, t * 500), trang: t, con_nua: ds.length > t * 500 }))
  } }
}
const cua = (k, c) => k.viec.filter(v => v.cua === c)
describe('Lấy khoảng nào', () => {
  it('lần đầu lấy hết từ phiếu kho đầu tiên; quá 366 ngày thì chia, không hở, không chồng', () => {
    expect(cua(keHoach(null, '2026-12-26'), '/ban')).toEqual([{ cua: '/ban', tu: NGAY_DAU, den: '2026-12-26' }])
    const d = cua(keHoach(null, '2028-01-05'), '/vi')
    expect(d).toHaveLength(2); expect(d[1].tu).toBe(themNgay(d[0].den, 1)); expect((Date.parse(d[0].den) - Date.parse(d[0].tu)) / 864e5 + 1).toBe(366); expect(d[1].den).toBe('2028-01-05')
  })
  it('bấm trong tháng: 35 ngày, riêng phiếu nhập từ ngày đầu; nghỉ lâu không bấm: lấy bù cả quãng nghỉ', () => {
    const l = { ngay: '2027-01-20', het: '2027-01-02', ban3: true }
    expect(keHoach(l, '2027-01-20').viec.filter(v => v.tu && v.cua !== '/phieu-nhap').every(v => v.tu === '2026-12-17')).toBe(true)
    expect(cua(keHoach(l, '2027-01-20'), '/phieu-nhap')[0].tu).toBe(NGAY_DAU)
    expect(cua(keHoach(l, '2027-03-31'), '/ban').some(v => v.den === '2027-03-31')).toBe(true); expect(cua(keHoach({ ...l, het: '2027-03-01' }, '2027-03-31'), '/ban')[0].tu).toBe('2026-12-17')
  })
  it('sang tháng mới: cửa tiền lấy lại từ đầu ngay; bán và kho lấy lại dần, mỗi lần bấm một đoạn, đủ cả năm, không hở, không sót cửa nào', () => {
    let l = { ngay: '2028-05-31', het: '2028-05-01', ban3: true }, gan = null
    const qua = {}
    for (let lan = 0; lan < 30; lan++) {
      const k = keHoach(l, '2028-06-01'); expect(k.viec.length).toBeLessThan(20)
      for (const c of ['/doanh-thu', '/goi', '/vi', '/tien']) expect(cua(k, c)[0].tu).toBe(lan ? '2028-04-28' : NGAY_DAU)
      gan ??= cua(k, '/ban')[0].tu
      for (const v of k.viec.filter(v => ['/ban', '/tieu-hao', '/pha-che', '/mon-bo'].includes(v.cua) && v.den < gan)) (qua[v.cua] ||= []).push(v)
      l = { ...k.lanLay, ban3: true }; if (!l.cho.length) break
    }
    expect(l.cho).toEqual([]); expect(Object.keys(qua).sort()).toEqual(['/ban', '/mon-bo', '/pha-che', '/tieu-hao'])
    for (const ds of Object.values(qua)) { ds.sort((a, b) => a.tu.localeCompare(b.tu)); expect(ds[0].tu).toBe('2027-06-02'); expect(themNgay(ds.at(-1).den, 1)).toBe('2028-04-27'); ds.slice(1).forEach((v, i) => expect(v.tu).toBe(themNgay(ds[i].den, 1))) }
  })
  it('ngày tính theo giờ Việt Nam', () => expect([ngayVN(Date.UTC(2026, 11, 26, 16, 59)), ngayVN(Date.UTC(2026, 11, 26, 17, 0))]).toEqual(['2026-12-26', '2026-12-27']))
})
describe('Đọc POS', () => {
  const v = { cua: '/ban', tu: '2026-12-01', den: '2026-12-31' }, m = n => Array.from({ length: n }, (_, i) => ({ ma: 'b' + String(i).padStart(5, '0'), ngay: '2026-12-10' }))
  it('ghép đủ mọi trang, gửi khoá ở tiêu đề chứ không ở địa chỉ', async () => {
    const p = posGia({ dong: { '/ban': m(1203) } }), r = await layCua(v, { khoa: 'K', goi: p.fetch, nghi })
    expect([r.dong.length, p.goi.length, p.goi[0].khoa]).toEqual([1203, 3, 'Bearer K'])
  })
  it('một ma lặp ở hai trang chỉ giữ một', async () => {
    const p = posGia({ chan: (c, q) => ({ b: { success: true, data: [du('/ban', { ma: 'a', ngay: '2026-12-10', so_ly: +q.trang })], con_nua: q.trang === '1' } }) })
    expect((await layCua(v, { khoa: 'K', goi: p.fetch, nghi })).dong).toMatchObject([{ ma: 'a', so_ly: 2 }])
  })
  it('POS bận thì đợi rồi lấy tiếp; khoá sai, mất mạng, trả lời lạ thì dừng và nói rõ', async () => {
    const p = posGia({ dong: { '/ban': m(2) }, chan: (c, q, n) => n < 3 ? { s: 429 } : null }); expect((await layCua(v, { khoa: 'K', goi: p.fetch, nghi })).dong).toHaveLength(2)
    const loi = chan => layCua(v, { khoa: 'BIMAT', goi: posGia({ chan }).fetch, nghi }).then(() => 'không lỗi', e => e.message)
    const ds = [await loi(() => ({ s: 401 })), await loi(() => new Error('mạng')), await loi(() => ({ b: { success: true, data: {} } })), await loi(() => ({ b: { success: true, data: [du('/ban', { ma: 'a', ngay: '2025-01-01' })] } })), await loi(() => ({ s: 500 }))]
    expect(ds[0]).toMatch(/không nhận khoá/); expect(ds[1]).toMatch(/không trả lời/); expect(ds[2]).toMatch(/lạ/); expect(ds[3]).toMatch(/không đúng khuôn/); expect(ds[4]).toMatch(/500/)
    expect(ds.join()).not.toMatch(/BIMAT|không lỗi/)
  })
  it('POS chưa mở phần tiền thì bỏ qua và ghi nhớ; một cửa hỏng thì cả lần lấy hỏng, không trả nửa vời', async () => {
    const p = posGia(), r = await layHet(null, '2026-12-26', { khoa: 'K', goi: p.fetch, nghi })
    expect([r.goi.length, r.lanLay.ban3]).toEqual([9, false])
    const p3 = posGia({ dong: { '/tien': [{ ma: 't', ngay: '2026-12-02' }], '/mon-bo': [], '/giu-khach': [{ ma: 'gk:2026-12-27', ngay: '2026-12-27', tien_nap: 5 }] } }); const r3 = await layHet(r.lanLay, '2026-12-27', { khoa: 'K', goi: p3.fetch, nghi }); expect(r3.lanLay.ban3).toBe(true)
    expect(r3.goi.find(g => g.cua === '/giu-khach')).toMatchObject({ tu: '2026-12-27', den: '2026-12-27' })      // giữ dòng các ngày cũ
    expect(p3.goi.find(g => g.cua === '/tien').tu).toBe(NGAY_DAU)                        // POS vừa mở: lấy từ đầu, không chỉ 7 ngày
    await expect(layHet(null, '2026-12-26', { khoa: 'K', goi: posGia({ chan: c => c === '/vi' ? { s: 503 } : null }).fetch, nghi })).rejects.toThrow(/mất kết nối/)
  })
})
describe('POS đổi số cũ', () => {
  const ap = (kho, r) => { for (const g of r.goi) { kho[g.cua] = (kho[g.cua] || []).filter(d => g.giu || g.tu && !(d.ngay >= g.tu && d.ngay <= g.den)); kho[g.cua].push(...g.dong) } return r.lanLay }     // y như hàm tqd_thay
  it('sửa phiếu nhập cũ (huỷ phiếu cũ, phiếu mới ghi ngày sửa): không đếm hai lần, kể cả sau nhiều tháng', async () => {
    const kho = {}, lay = async (l, ngay, dong) => ap(kho, await layHet(l, ngay, { khoa: 'K', goi: posGia({ dong }).fetch, nghi })), ton = () => kho['/phieu-nhap'].reduce((a, p) => a + p.so_luong, 0)
    let l = await lay(null, '2026-12-05', { '/phieu-nhap': [{ ma: 'pn:1', ngay: '2026-12-01', ma_nl: 1, so_luong: 10000 }] }); expect(ton()).toBe(10000)
    l = await lay(l, '2027-03-20', { '/phieu-nhap': [{ ma: 'pn:2', ngay: '2027-03-20', ma_nl: 1, so_luong: 8000 }] }); expect(ton()).toBe(8000)
  })
  it('huỷ đơn cũ: món đã bán mất theo, không chỉ doanh thu', async () => {
    const kho = {}, d = { '/ban': [{ ma: 'b', ngay: '2026-12-02', so_ly: 4 }] }
    let l = ap(kho, await layHet(null, '2026-12-05', { khoa: 'K', goi: posGia({ dong: d }).fetch, nghi })); expect(kho['/ban']).toHaveLength(1)
    ap(kho, await layHet(l, '2026-12-28', { khoa: 'K', goi: posGia().fetch, nghi })); expect(kho['/ban']).toHaveLength(0)
  })
  it('POS đổi tên một trường thì dừng và báo, không thành 0đ', async () => {
    const { hoan, ...thieu } = du('/doanh-thu', { ma: 'dt', ngay: '2026-12-10' })
    await expect(layCua({ cua: '/doanh-thu', tu: '2026-12-01', den: '2026-12-31' }, { khoa: 'K', goi: posGia({ chan: () => ({ b: { success: true, data: [thieu], con_nua: false } }) }).fetch, nghi })).rejects.toThrow(/không đúng khuôn/)
  })
})
describe('Đổ vào màn', () => {
  const d = { dong: { '/doanh-thu': [{ ngay: '2026-12-22', doanh_thu: 0 }, { ngay: '2026-12-23', doanh_thu: 5 }] }, cai_dat: {}, gia: {}, moc: [{ luc: '2026-12-26T01:00:00+00:00' }], ghi: [], nhan: {}, noi: {} }
  it('chưa lấy lần nào / chưa chọn ngày: không hỏng, ngày đầu là đơn đầu tiên', () => {
    expect(dungSo(d, [], '2026-12-26')).toMatchObject({ coTien: false, layLuc: '', tuNgay: '2026-12-23', daChonNgay: false, layISO: '', moc: [{ luc: '2026-12-26T01:00:00.000Z' }] })
    expect(dungSo({ ...d, cai_dat: { 'co_dinh:2026-12': [1], 'co_dinh:2027-01': [2] } }, [], '2027-01-05').coDinh).toEqual({ '2026-12': [1], '2027-01': [2] })
    expect(dungSo({ ...d, dong: {} }, [], '2026-12-26').so.ban).toEqual([])
  })
})
