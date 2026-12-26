import { describe, it, expect } from 'vitest'
import { tienMat, taiKhoan, soDu, ghiSoDu } from '../src/lib/tqdTien'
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
  const moc = [{ ho: 1, ngay: '2026-12-10', so_du: 5000, da_vao: 600 }]
  it('số dư = số ghi gần nhất + tiền vào sau lúc ghi, không cộng hai lần phần đã có lúc ghi', () => {
    expect(soDu(so, moc, 1, '2026-12-10').so_du).toBe(5400)
    expect(soDu(so, moc, 1, '2026-12-11').so_du).toBe(5930)
  })
  it('còn một tài khoản chưa ghi số dư thì không cộng tổng', () => {
    const r = taiKhoan(so, moc, '2026-12-11', '2026-12-11')
    expect([r.rong, r.tongDu, r.ho[1].du]).toEqual([610, null, null])
  })
  it('ghi số dư thật: chênh âm = tiền đã chuyển đi; ghi lại cùng ngày thì thay, không thêm', () => {
    const a = ghiSoDu(so, moc, 1, '2026-12-11', 3930)
    expect(a.chenh).toBe(-2000)
    expect(soDu(so, a.moc, 1, '2026-12-11').so_du).toBe(3930)
    expect(ghiSoDu(so, a.moc, 1, '2026-12-11', 3900).moc).toHaveLength(2)
    expect(ghiSoDu(so, [], 2, '2026-12-11', 9).chenh).toBeNull()
  })
})
