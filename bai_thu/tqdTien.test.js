import { describe, it, expect } from 'vitest'
import { soTien, soDu, doiSoat, khoan, gioGhi, huong, VIEC } from '../src/lib/tqdTien'
const t = (ngay, ho, cach, o) => { const d = { ngay, ho, cach, ban: 0, thu_no: 0, nap: 0, tra_ra: 0, ...o }; return { ...d, rong: d.ban + d.thu_no + d.nap - d.tra_ra } }
const so = { tien: [
  t('2026-12-10', 1, 'tien_mat', { ban: 900, nap: 200, tra_ra: 50 }), t('2026-12-11', 1, 'tien_mat', { ban: 700 }), t('2026-12-11', 2, 'tien_mat', { ban: 40, thu_no: 60 }),
  t('2026-12-10', 1, 'chuyen_khoan', { ban: 1000 }), t('2026-12-11', 1, 'chuyen_khoan', { ban: 400, nap: 160, tra_ra: 30 }), t('2026-12-11', 2, 'chuyen_khoan', { ban: 80 })] }
const L = (n, g) => `${n}T${g}:00.000Z`
const m = (ho, ngay, gio, so_du, da_vao) => ({ id: ho + ngay + gio, ho, ngay, luc: L(ngay, gio), so_du, da_vao, chenh: null })
const moc = [m(1, '2026-12-10', '05:00', 5000, 600), m(0, '2026-12-10', '14:00', 500, 1050)]
const g = (ngay, gio, chieu, n, ho = 1, sang = null) => ({ id: ngay + gio + ho, ho, ngay, luc: L(ngay, gio), chieu, so: n, viec: 'x', ghi_chu: '', sang })

describe('Tiền phải có', () => {
  it('tài khoản: số đối soát gần nhất + tiền khách vào sau đó, không cộng hai lần phần đã có lúc đối soát', () => {
    expect(soDu(so, { moc, ghi: [] }, 1, '2026-12-10').so_du).toBe(5400)
    expect(soDu(so, { moc, ghi: [] }, 1, '2026-12-11').so_du).toBe(5930)
  })
  it('tiền mặt: gộp hai két, không lẫn chuyển khoản', () => {
    expect(soDu(so, { moc, ghi: [] }, 0, '2026-12-11')).toMatchObject({ so_du: 500 + 700 + 100, khach: 800 })
    expect(soTien(so, { moc, ghi: [] }, [0], '2026-12-11', '2026-12-11')).toMatchObject({ ban: 740, thu_no: 60, rong: 800, tongDu: 1300 })
  })
  it('khoản bạn ghi: sau lần đối soát thì đổi số, trước đó thì không', () => {
    const ghi = [g('2026-12-10', '04:00', 'di', 999), g('2026-12-09', '23:00', 'di', 999), g('2026-12-10', '06:00', 'di', 300), g('2026-12-11', '01:00', 'vao', 50), g('2026-12-11', '01:00', 'di', 7, 2)]
    expect(soDu(so, { moc, ghi }, 1, '2026-12-11')).toMatchObject({ so_du: 5680, di: 300, vao: 50, khach: 930 })
    expect(soTien(so, { moc, ghi }, [1, 2], '2026-12-11', '2026-12-11')).toMatchObject({ di: 7, vaoThem: 50 })
  })
  it('còn một tài khoản chưa đối soát lần nào thì không cộng tổng', () => {
    const r = soTien(so, { moc, ghi: [] }, [1, 2], '2026-12-11', '2026-12-11')
    expect([r.rong, r.tongDu, r.noi[1].du]).toEqual([610, null, null])
  })
})
describe('Nộp tiền mặt vào tài khoản', () => {
  it('một khoản: két bớt, tài khoản thêm, tổng tiền không đổi; ghi từ két hay từ tài khoản ra cùng một khoản', () => {
    expect(khoan(0, 'di', 'Nộp vào TK Tứ Quý Đường')).toEqual(khoan(1, 'vao', 'Nộp tiền mặt'))
    const k = { ...khoan(0, 'di', 'Nộp vào TK Tứ Quý Đường'), id: 'k', ngay: '2026-12-11', luc: L('2026-12-11', '03:00'), so: 600, ghi_chu: '' }
    const truoc = [0, 1].map(n => soDu(so, { moc, ghi: [] }, n, '2026-12-11').so_du), sau = [0, 1].map(n => soDu(so, { moc, ghi: [k] }, n, '2026-12-11').so_du)
    expect(sau).toEqual([truoc[0] - 600, truoc[1] + 600])
    expect([huong(k, [0]), huong(k, [1, 2]), huong(k, [0, 1, 2]), huong(k, [2])]).toEqual([-1, 1, 0, 0])
    expect([soTien(so, { moc, ghi: [k] }, [0], '2026-12-11', '2026-12-11').di, soTien(so, { moc, ghi: [k] }, [1, 2], '2026-12-11', '2026-12-11').vaoThem]).toEqual([600, 600])
  })
  it('mọi việc trong danh sách đều ra khoản hợp lệ, đúng chiều với nơi đang đứng', () => {
    for (const [nhom, noi] of [['tm', 0], ['tk', 1], ['tk', 2]]) for (const chieu of ['di', 'vao']) for (const v of VIEC[nhom][chieu]) expect(huong(khoan(noi, chieu, v), [noi]), v).toBe(chieu === 'di' ? -1 : 1)
  })
})
describe('Đối soát', () => {
  it('thiếu: báo đúng; nói rõ việc gì thì ghi luôn, sau đó số máy bằng đúng số thật (không trừ hai lần)', () => {
    for (const [noi, that, thieu] of [[1, 3930, 2000], [0, 1000, 300]]) {
      const r = doiSoat(so, { moc, ghi: [] }, noi, '2026-12-11', that, L('2026-12-11', '08:00'), 'Nhập hàng')
      expect([r.moc.chenh, r.ghi.so, r.ghi.chieu]).toEqual([-thieu, thieu, 'di'])
      expect(soDu(so, { moc: [...moc, r.moc], ghi: [r.ghi] }, noi, '2026-12-11').so_du).toBe(that)
    }
  })
  it('két thiếu vì đã nộp vào tài khoản: két khớp số đếm, tài khoản tăng đúng phần đó', () => {
    const r = doiSoat(so, { moc, ghi: [] }, 0, '2026-12-11', 300, L('2026-12-11', '08:00'), 'Nộp vào TK Tứ Quý Đường'), tk = { moc: [...moc, r.moc], ghi: [r.ghi] }
    expect([soDu(so, tk, 0, '2026-12-11').so_du, soDu(so, tk, 1, '2026-12-11').so_du]).toEqual([300, 5930 + 1000])
  })
  it('khớp hoặc lần đầu: không tự đẻ ra khoản nào', () => {
    expect(doiSoat(so, { moc, ghi: [] }, 1, '2026-12-11', 5930, L('2026-12-11', '08:00'), 'Khác')).toMatchObject({ moc: { chenh: 0 }, ghi: null })
    expect(doiSoat(so, { moc: [], ghi: [] }, 2, '2026-12-11', 9, L('2026-12-11', '08:00'), 'Khác')).toMatchObject({ moc: { chenh: null }, ghi: null })
  })
  it('việc đã chọn không hợp chiều (chọn lúc thiếu, sau đó thành thừa): không ghi bừa', () => {
    expect(doiSoat(so, { moc, ghi: [] }, 0, '2026-12-11', 1500, L('2026-12-11', '08:00'), 'Nhập hàng')).toMatchObject({ moc: { chenh: 200 }, ghi: null })
  })
  it('hai lần một ngày: lấy lần sau', () => {
    const a = doiSoat(so, { moc, ghi: [] }, 1, '2026-12-11', 4000, L('2026-12-11', '08:00')), b = doiSoat(so, { moc: [...moc, a.moc], ghi: [] }, 1, '2026-12-11', 3500, L('2026-12-11', '09:00'))
    expect([b.moc.chenh, soDu(so, { moc: [b.moc, a.moc, ...moc], ghi: [] }, 1, '2026-12-11').so_du]).toEqual([-500, 3500])
  })
  it('ghi khoản cùng ngày đã đối soát: trước thì số không đổi, sau thì đổi', () => {
    const N = '2026-12-10', bay = L(N, '15:00'), lam = cho => soDu(so, { moc, ghi: [{ ...g(N, '00:00', 'di', 100, 0), luc: gioGhi(moc, [0], N, N, cho, bay) }] }, 0, N).so_du
    expect([lam(0), lam(1)]).toEqual([500, 400])
    expect(gioGhi(moc, [0], N, '2026-12-12', undefined, L('2026-12-12', '01:00')) > L(N, '14:00')).toBe(true)      // ghi bù hôm sau, vẫn nằm sau lần đối soát hôm đó
  })
  it('nộp tiền giữa hai lần đối soát cùng ngày (đếm két trước, xem tài khoản sau): cả hai nơi đều đúng', () => {
    const N = '2026-12-12', ms = [m(0, N, '05:00', 5000000, 0), m(1, N, '09:00', 3000000, 0)]
    const k = cho => { const ghi = [{ ...khoan(0, 'di', 'Nộp vào TK Tứ Quý Đường'), id: 'k', ngay: N, luc: gioGhi(ms, [0, 1], N, N, cho, L(N, '10:00')), so: 3000000, ghi_chu: '' }]; return [0, 1].map(n => soDu({ tien: [] }, { moc: ms, ghi }, n, N).so_du) }
    expect(k(1)).toEqual([2000000, 3000000]); expect(k(0)).toEqual([5000000, 3000000]); expect(k(2)).toEqual([2000000, 6000000])
  })
})
