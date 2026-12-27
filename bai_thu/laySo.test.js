// @vitest-environment node
// Nút "Lấy số" thử với POS giả nói đúng khuôn HOP_DONG_CHI_MAI.md
import { describe, it, expect } from 'vitest'
import { keHoach, layCua, layHet, themNgay, ngayVN, NGAY_DAU } from '../supabase/functions/pos-lay-so/loi.js'
import { dungSo } from '../src/lib/tqdNguon'

const nghi = async () => {}
function posGia({ dong = {}, chan = () => null } = {}) {
  const goi = []
  return { goi, fetch: async (url, o) => {
    const u = new URL(url), cua = u.pathname.replace('/api/chimai', ''), p = Object.fromEntries(u.searchParams); goi.push({ cua, ...p, khoa: o.headers.Authorization })
    const c = chan(cua, p, goi.length); if (c instanceof Error) throw c; if (c) return new Response(JSON.stringify(c.b ?? { error: 'x', code: 'Y' }), { status: c.s ?? 200 })
    if (['/tien', '/mon-bo', '/giu-khach'].includes(cua) && !dong[cua]) return new Response('{"error":"x","code":"KHONG_CO_CUA"}', { status: 404 })
    const ds = (dong[cua] || []).filter(d => !p.tu || (d.ngay >= p.tu && d.ngay <= p.den)), t = +p.trang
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
  it('bấm trong tháng: 7 ngày; nghỉ lâu không bấm: lấy bù cả quãng nghỉ', () => {
    const l = { ngay: '2027-01-20', het: '2027-01-02', ban3: true }
    expect(keHoach(l, '2027-01-20').viec.filter(v => v.tu).every(v => v.tu === '2027-01-14')).toBe(true)
    expect(cua(keHoach(l, '2027-01-31'), '/ban')[0].tu).toBe('2027-01-14')
  })
  it('sang tháng mới: bốn cửa tiền lấy lại từ đầu, chỉ một lần', () => {
    const k = keHoach({ ngay: '2027-01-31', het: '2027-01-02', ban3: true }, '2027-02-01')
    expect(['/doanh-thu', '/goi', '/vi', '/tien'].map(c => cua(k, c)[0].tu)).toEqual(Array(4).fill(NGAY_DAU)); expect(cua(k, '/mon-bo')[0].tu).toBe('2027-01-25'); expect(cua(k, '/ban')[0].tu).toBe('2027-01-25')
    expect(cua(keHoach({ ...k.lanLay, ban3: true }, '2027-02-02'), '/vi')[0].tu).toBe('2027-01-26')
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
    const p = posGia({ chan: (c, q) => ({ b: { success: true, data: [{ ma: 'a', ngay: '2026-12-10', x: +q.trang }], con_nua: q.trang === '1' } }) })
    expect((await layCua(v, { khoa: 'K', goi: p.fetch, nghi })).dong).toEqual([{ ma: 'a', ngay: '2026-12-10', x: 2 }])
  })
  it('POS bận thì đợi rồi lấy tiếp; khoá sai, mất mạng, trả lời lạ thì dừng và nói rõ', async () => {
    const p = posGia({ dong: { '/ban': m(2) }, chan: (c, q, n) => n < 3 ? { s: 429 } : null }); expect((await layCua(v, { khoa: 'K', goi: p.fetch, nghi })).dong).toHaveLength(2)
    const loi = chan => layCua(v, { khoa: 'BIMAT', goi: posGia({ chan }).fetch, nghi }).then(() => 'không lỗi', e => e.message)
    const ds = [await loi(() => ({ s: 401 })), await loi(() => new Error('mạng')), await loi(() => ({ b: { success: true, data: {} } })), await loi(() => ({ b: { success: true, data: [{ ma: 'a', ngay: '2025-01-01' }] } })), await loi(() => ({ s: 500 }))]
    expect(ds[0]).toMatch(/không nhận khoá/); expect(ds[1]).toMatch(/không trả lời/); expect(ds[2]).toMatch(/lạ/); expect(ds[3]).toMatch(/không đúng khuôn/); expect(ds[4]).toMatch(/500/)
    expect(ds.join()).not.toMatch(/BIMAT|không lỗi/)
  })
  it('POS chưa mở phần tiền thì bỏ qua và ghi nhớ; một cửa hỏng thì cả lần lấy hỏng, không trả nửa vời', async () => {
    const p = posGia(), r = await layHet(null, '2026-12-26', { khoa: 'K', goi: p.fetch, nghi })
    expect([r.goi.length, r.lanLay.ban3]).toEqual([8, false])
    const p3 = posGia({ dong: { '/tien': [{ ma: 't', ngay: '2026-12-02' }], '/mon-bo': [], '/giu-khach': [{ ma: 'gk:2026-12-27', ngay: '2026-12-27', tien_nap: 5 }] } }); const r3 = await layHet(r.lanLay, '2026-12-27', { khoa: 'K', goi: p3.fetch, nghi }); expect(r3.lanLay.ban3).toBe(true)
    expect(r3.goi.find(g => g.cua === '/giu-khach')).toMatchObject({ tu: '2026-12-27', den: '2026-12-27' })      // giữ dòng các ngày cũ
    expect(p3.goi.find(g => g.cua === '/tien').tu).toBe(NGAY_DAU)                        // POS vừa mở: lấy từ đầu, không chỉ 7 ngày
    await expect(layHet(null, '2026-12-26', { khoa: 'K', goi: posGia({ chan: c => c === '/vi' ? { s: 503 } : null }).fetch, nghi })).rejects.toThrow(/mất kết nối/)
  })
})
describe('Đổ vào màn', () => {
  const d = { dong: { '/doanh-thu': [{ ngay: '2026-12-22', doanh_thu: 0 }, { ngay: '2026-12-23', doanh_thu: 5 }] }, cai_dat: {}, gia: {}, moc: [{ luc: '2026-12-26T01:00:00+00:00' }], ghi: [], nhan: {}, noi: {} }
  it('chưa lấy lần nào / chưa chọn ngày: không hỏng, ngày đầu là đơn đầu tiên', () => {
    expect(dungSo(d, [], '2026-12-26')).toMatchObject({ coTien: false, layLuc: '', tuNgay: '2026-12-23', daChonNgay: false, moc: [{ luc: '2026-12-26T01:00:00.000Z' }] })
    expect(dungSo({ ...d, dong: {} }, [], '2026-12-26').so.ban).toEqual([])
  })
})
