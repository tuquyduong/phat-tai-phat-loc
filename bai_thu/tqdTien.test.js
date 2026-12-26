import { describe, it, expect } from 'vitest'
import { tienMat, taiKhoan, soDu, doiSoat } from '../src/lib/tqdTien'
const t = (ngay, ho, cach, o) => ({ ngay, ho, cach, ban: 0, nap: 0, san_ve: 0, tra_ra: 0, ...o })
const so = {
  tien: [t('2026-12-10', 1, 'tien_mat', { ban: 900, nap: 200, tra_ra: 50 }), t('2026-12-11', 1, 'tien_mat', { ban: 700 }),
    t('2026-12-10', 1, 'chuyen_khoan', { ban: 1000 }), t('2026-12-11', 1, 'chuyen_khoan', { ban: 400, nap: 100, san_ve: 60, tra_ra: 30 }), t('2026-12-11', 2, 'chuyen_khoan', { ban: 80 })],
  ket: [{ ngay: '2026-12-10', dau_ngay: 500, so_theo_so: 1550, so_dem: 1540, chenh: -10, de_lai: 500 }, { ngay: '2026-12-11', dau_ngay: 500, so_theo_so: 1200, so_dem: null, chenh: null, de_lai: null }],
}
describe('Tiền mặt', () => {
  it('đã đếm két: trong két là số để lại, phần còn lại là tiền lấy ra; lệch giữ đúng dấu', () => {
    expect(tienMat(so, '2026-12-10', '2026-12-10')).toMatchObject({ rong: 1050, trongKet: 500, layRa: 1040, lech: -10, soNgayLech: 1, chuaDem: [] })
  })
  it('chưa đếm két: dùng số theo sổ và nói rõ ngày chưa đếm', () => {
    expect(tienMat(so, '2026-12-10', '2026-12-11')).toMatchObject({ rong: 1750, trongKet: 1200, layRa: 1040, chuaDem: ['2026-12-11'] })
  })
  it('chưa có số nào thì để trống, không phải 0', () => expect(tienMat({ tien: [], ket: [] }, '2026-12-01', '2026-12-31').trongKet).toBeNull())
})
describe('Tài khoản', () => {
  const L = (n, g) => `${n}T${g}:00.000Z`
  const moc = [{ id: 'm1', ho: 1, ngay: '2026-12-10', luc: L('2026-12-10', '05:00'), so_du: 5000, da_vao: 600, chenh: null }]
  const g = (ngay, gio, chieu, n, ho = 1) => ({ id: ngay + gio, ho, ngay, luc: L(ngay, gio), chieu, so: n, viec: 'Nhập hàng', ghi_chu: '' })
  it('số dư = số đối soát gần nhất + tiền khách vào sau đó, không cộng hai lần phần đã có lúc đối soát', () => {
    expect(soDu(so, { moc, ghi: [] }, 1, '2026-12-10').so_du).toBe(5400)
    expect(soDu(so, { moc, ghi: [] }, 1, '2026-12-11').so_du).toBe(5930)
  })
  it('khoản bạn ghi: sau lần đối soát thì đổi số dư, trước đó thì không', () => {
    const ghi = [g('2026-12-10', '04:00', 'di', 999), g('2026-12-09', '23:00', 'di', 999), g('2026-12-10', '06:00', 'di', 300), g('2026-12-11', '01:00', 'vao', 50), g('2026-12-11', '01:00', 'di', 7, 2)]
    expect(soDu(so, { moc, ghi }, 1, '2026-12-11')).toMatchObject({ so_du: 5680, di: 300, vao: 50, khach: 930 })
    expect(taiKhoan(so, { moc, ghi }, '2026-12-11', '2026-12-11')).toMatchObject({ di: 7, vaoThem: 50 })
  })
  it('còn một tài khoản chưa đối soát lần nào thì không cộng tổng', () => {
    const r = taiKhoan(so, { moc, ghi: [] }, '2026-12-11', '2026-12-11')
    expect([r.rong, r.tongDu, r.ho[1].du]).toEqual([610, null, null])
  })
  it('đối soát: báo đúng phần thiếu; nói rõ việc gì thì ghi luôn thành khoản, số dư sau đó đúng bằng số thật (không trừ hai lần)', () => {
    const r = doiSoat(so, { moc, ghi: [] }, 1, '2026-12-11', 3930, L('2026-12-11', '08:00'), 'Tiền nhà')
    expect(r.moc.chenh).toBe(-2000)
    expect(r.ghi).toMatchObject({ chieu: 'di', so: 2000, viec: 'Tiền nhà' })
    expect(soDu(so, { moc: [...moc, r.moc], ghi: [r.ghi] }, 1, '2026-12-11').so_du).toBe(3930)
  })
  it('đối soát khớp hoặc lần đầu: không tự đẻ ra khoản nào', () => {
    expect(doiSoat(so, { moc, ghi: [] }, 1, '2026-12-11', 5930, L('2026-12-11', '08:00'), 'Khác')).toMatchObject({ moc: { chenh: 0 }, ghi: null })
    expect(doiSoat(so, { moc: [], ghi: [] }, 2, '2026-12-11', 9, L('2026-12-11', '08:00'), 'Khác')).toMatchObject({ moc: { chenh: null }, ghi: null })
  })
  it('đối soát hai lần một ngày: lấy lần sau', () => {
    const a = doiSoat(so, { moc, ghi: [] }, 1, '2026-12-11', 4000, L('2026-12-11', '08:00')), b = doiSoat(so, { moc: [...moc, a.moc], ghi: [] }, 1, '2026-12-11', 3500, L('2026-12-11', '09:00'))
    expect([b.moc.chenh, soDu(so, { moc: [b.moc, a.moc, ...moc], ghi: [] }, 1, '2026-12-11').so_du]).toEqual([-500, 3500])
  })
})
