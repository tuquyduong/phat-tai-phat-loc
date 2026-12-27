// Báo cáo Tứ Quý Đường: mỗi luật tiền một ca. Số nhỏ, tính tay được.
import { describe, it, expect } from 'vitest'
import { baoCao, lanNhap, giaBinhQuan, vonMonLamSan, dangGiu, hangCho, ngayLech, khoTrongKy, dungTungNgay, homNayVN, gioVN } from '../src/lib/tqd'

const N = '2026-12-10'
const dt = o => ({ ngay: N, ho: 1, so_don: 1, don_huy: 0, doanh_thu: 0, giam: 0, phi_ship: 0, hoan: 0, tien_mat: 0, chuyen_khoan: 0, tru_tai_khoan: 0, san: 0, phi_giao_that: 0, phi_huy_giao: 0, giam_san: 0, tien_goi: 0, ...o })
const rong = () => ({ nguyenLieu: [{ ma_nl: 1, ten: 'Trà', don_vi_luu: 'g' }, { ma_nl: 2, ten: 'Cam', don_vi_luu: 'g' }], tieuHao: [], ban: [], doanhThu: [], phieuNhap: [], phaChe: [], goi: [], vi: [], giuKhach: [], monBo: [], congThuc: [] })
const nhap = (ma, ma_nl, ngay, so_luong, gia) => ({ ma, ma_nl, ngay, so_luong, gia })
const bc = (so, them = {}, tu = N, den = N, homNay = '2026-12-31') => baoCao({ ...rong(), ...so }, them, tu, den, homNay)

describe('Doanh thu', () => {
  it('trừ hoàn khách; tiền gói bán trước chưa phải doanh thu, giao lượt nào tính lượt đó; gộp hai hộ', () => {
    const r = bc({ doanhThu: [dt({ doanh_thu: 1000000, tien_goi: 600000, hoan: 50000 }), dt({ ho: 2, doanh_thu: 200000 })], goi: [{ ngay: N, ho: 2, ho_ban: 1, loai: 'giao', gia_tri: 20000 }, { ngay: N, ho: 1, ho_ban: 1, loai: 'tra_lai', gia_tri: 99000 }] })
    expect(r.doanhThu).toBe(400000 - 50000 + 200000 + 20000)
    expect(r.chiTietThu.ho.map(h => h.tien)).toEqual([350000, 220000])
  })
  it('khách nạp ví không phải doanh thu', () => {
    const r = bc({ vi: [{ ngay: N, ho: 1, nap: 1100000, tieu: 0, vao_that: 1000000, ra_that: 0 }] })
    expect(r.doanhThu).toBe(0)
    expect(r.khach.nap).toBe(1000000)
  })
  it('chỉ lấy đúng khoảng ngày', () => {
    expect(bc({ doanhThu: [dt({ doanh_thu: 1 }), dt({ ngay: '2026-12-09', doanh_thu: 100 }), dt({ ngay: '2026-12-11', doanh_thu: 100 })] }).doanhThu).toBe(1)
  })
})

describe('Giá nhập', () => {
  it('bình quân theo lượng nhập', () => {
    const l = lanNhap([nhap('a', 1, '2026-12-01', 2000, 1000), nhap('b', 1, '2026-12-05', 1000, 1300)], {})
    expect(giaBinhQuan(l.get(1))).toBe(1100)
  })
  it('đã ghi giá thật thì lần nhập SAU dùng giá đó và nhắc xem lại; lần TRƯỚC giữ giá POS', () => {
    const l = lanNhap([nhap('c', 1, '2026-12-09', 1, 9999), nhap('a', 1, '2026-12-01', 1, 1000), nhap('b', 1, '2026-12-05', 1, 9999)], { b: 700 }).get(1)
    expect(l.map(x => [x.ma, x.dung, x.nguon])).toEqual([['a', 1000, 'pos'], ['b', 700, 'ban'], ['c', 700, 'nhac']])
  })
  it('chưa có giá thì báo thiếu, không tính là 0', () => {
    const r = bc({ phieuNhap: [nhap('a', 2, '2026-12-01', 1000, null)], tieuHao: [{ ngay: N, ma_nl: 2, loai: 'ban', luong: 500 }] })
    expect(giaBinhQuan([])).toBeNull()
    expect(r.thieuGia).toEqual([2])
    expect(r.chiTietChi.nguyenLieu).toBe(0)
  })
})

describe('Chi phí', () => {
  const gia = [nhap('a', 1, '2026-12-01', 1000, 10)]
  it('cộng bán, hao hụt, kiểm kê (dư thì trừ); không lấy pha chế và hàng xuất sang Chi Mai', () => {
    const t = (loai, luong) => ({ ngay: N, ma_nl: 1, loai, luong })
    const r = bc({ phieuNhap: gia, tieuHao: [t('ban', 100), t('hao_hut', 10), t('kiem_ke', -5), t('pha_che', 1000), t('xuat_chi_mai', 5000)] })
    expect(r.chiTietChi.nguyenLieu).toBe(1050)
  })
  it('phí giao là tiền thật trả Ahamove, không phải ship khách trả', () => {
    expect(bc({ doanhThu: [dt({ doanh_thu: 50000, phi_ship: 15000, phi_giao_that: 22000, phi_huy_giao: 3000 })] }).conLai).toBe(25000)
  })
  it('chi phí cố định chia đều theo ngày, tháng đang chạy chỉ tính ngày đã qua', () => {
    const coDinh = { '2026-12': [{ ten: 'Nhà', thang: 3100000 }], '2027-02': [{ ten: 'Nhà', thang: 5600000 }] }
    expect(bc({}, { coDinh }).chiPhi).toBeCloseTo(100000, 6)
    expect(bc({}, { coDinh }, '2026-12-01', '2026-12-31', '2026-12-10').chiPhi).toBeCloseTo(1000000, 6)
    expect(bc({}, { coDinh }, '2026-12-01', '2026-12-31', '2027-01-05').chiPhi).toBeCloseTo(3100000, 6)
    expect(bc({}, { coDinh, tuNgay: '2026-12-06' }, '2026-12-01', '2026-12-31', '2026-12-10').chiPhi).toBeCloseTo(500000, 6)
    expect(bc({}, { coDinh }, '2027-01-01', '2027-01-31', '2027-03-01').chiPhi).toBeCloseTo(3100000, 6)      // tháng 1 chưa ghi: theo tháng 12
    expect(bc({}, { coDinh }, '2027-02-01', '2027-02-28', '2027-03-01').chiPhi).toBeCloseTo(5600000, 6)
  })
})

describe('Theo tháng', () => {
  it('cộng từng ngày bằng đúng số của cả tháng (số mẫu của demo)', async () => {
    const { taiSo } = await import('../demo/nguonMau.js'), d = await taiSo(), het = d.so.doanhThu.map(x => x.ngay).sort().at(-1)
    const ca = baoCao(d.so, d, '2026-12-01', '2026-12-31', het), tung = []
    for (let i = 1; i <= 31; i++) { const n = `2026-12-${String(i).padStart(2, '0')}`; if (n >= d.tuNgay && n <= het) tung.push(baoCao(d.so, d, n, n, het)) }
    for (const k of ['doanhThu', 'chiPhi', 'conLai']) expect(tung.reduce((s, x) => s + x[k], 0)).toBeCloseTo(ca[k], 3)
    expect(ngayLech(d.so)).toEqual([])
  })
})

describe('Món làm sẵn', () => {
  const gia = [nhap('a', 1, '2026-12-01', 1000, 10)]
  const pc = (so_phieu, mon_id, so_ra, o) => ({ so_phieu, mon_id, mon: 'M' + mon_id, so_ra, ma_nl: null, tp_mon_id: null, ngay: N, ...o })
  it('tính theo phần đã BÁN; so_ra lặp ở mọi dòng chỉ tính một lần', () => {
    const phaChe = [pc('P1', 9, 10, { ma_nl: 1, luong: 60 }), pc('P1', 9, 10, { ma_nl: 1, luong: 40 })]
    const r = bc({ phieuNhap: gia, phaChe, ban: [{ ngay: N, ho: 1, mon_id: 9, mon: 'M9', so_ly: 3, doanh_thu: 90000 }] })
    expect(r.chiTietChi.nl.lam_san).toBe(300)
  })
  it('mẻ hỏng hết không chia cho 0; món làm từ món khác tính tiếp được; thiếu giá thì để trống', () => {
    const bq = new Map([[1, 10], [2, null]])
    const v = vonMonLamSan([pc('P1', 5, 0, { ma_nl: 1, luong: 9 }), pc('P2', 6, 10, { ma_nl: 1, luong: 100 }), pc('P3', 7, 2, { tp_mon_id: 6, luong: 4 }), pc('P4', 8, 1, { ma_nl: 2, luong: 1 })], bq).von
    expect([v.get(5), v.get(6), v.get(7), v.get(8)]).toEqual([null, 100, 200, null])
  })
})

describe('Tiền khách, hàng chờ, tự kiểm', () => {
  it('đang giữ = trong ví + gói chưa lấy, cộng dồn từ đầu', () => {
    const so = { ...rong(), vi: [{ ngay: '2026-12-01', vao_that: 1000, ra_that: 200 }, { ngay: N, vao_that: 0, ra_that: 300 }, { ngay: '2026-12-20', vao_that: 9, ra_that: 0 }], doanhThu: [dt({ tien_goi: 700 })], goi: [{ ngay: N, loai: 'giao', gia_tri: 100 }] }
    expect(dangGiu(so, N)).toEqual({ tach: false, trongVi: 500, theQua: 0, goiConLai: 600, tong: 1100 })
  })
  it('hàng đã nhập thì hết chờ, POS tăng thì hiện phần thêm, POS huỷ bớt thì ra số âm', () => {
    const h = (ma, luong) => ({ ma, ma_nl: 1, ngay: N, loai: 'xuat_chi_mai', luong })
    const r = hangCho({ ...rong(), tieuHao: [h('a', 500), h('b', 700), h('c', 100)] }, { a: 500, b: 500, c: 300 })
    expect(r.map(x => [x.ma, x.con])).toEqual([['b', 200], ['c', -200]])
  })
  it('chỉ ra ngày lệch', () => {
    const ban = [{ ngay: N, ho: 1, doanh_thu: 100 }]
    expect(ngayLech({ ...rong(), ban, doanhThu: [dt({ doanh_thu: 105, giam: 10, phi_ship: 15 })] })).toEqual([])
    expect(ngayLech({ ...rong(), ban, doanhThu: [dt({ doanh_thu: 90 })] })).toEqual([{ ngay: N, ho: 1, lech: 10 }])
  })
})

describe('Kho nguyên liệu trong kỳ', () => {
  const kho = {
    phieuNhap: [{ ngay: '2026-11-20', ma_nl: 1, so_luong: 1000 }, { ngay: '2026-12-05', ma_nl: 1, so_luong: 500 }, { ngay: '2027-01-02', ma_nl: 1, so_luong: 9 }],
    tieuHao: [{ ngay: '2026-11-25', ma_nl: 1, loai: 'ban', luong: 100 }, { ngay: '2026-12-06', ma_nl: 1, loai: 'ban', luong: 200 }, { ngay: '2026-12-06', ma_nl: 1, loai: 'pha_che', luong: 50 },
      { ngay: '2026-12-07', ma_nl: 1, loai: 'kiem_ke', luong: -10 }, { ngay: '2026-12-08', ma_nl: 1, loai: 'xuat_chi_mai', luong: 300 }, { ngay: '2027-01-03', ma_nl: 1, loai: 'ban', luong: 9 }],
  }
  it('đầu kỳ + nhập − dùng − xuất sang Chi Mai = còn; xuất sang Chi Mai không tính là quán dùng', () => {
    expect(khoTrongKy(kho, '2026-12-01', '2026-12-31')).toEqual([{ ma_nl: 1, dau: 900, nhap: 500, ban: 200, pha_che: 50, hao_hut: 0, kiem_ke: -10, xuat_chi_mai: 300, dung: 240, con: 860 }])
  })
  it('cuối tháng này = đầu tháng sau', () => {
    const [a] = khoTrongKy(kho, '2026-12-01', '2026-12-31'), [b] = khoTrongKy(kho, '2027-01-01', '2027-01-31')
    expect(b.dau).toBe(a.con)
  })
})

describe('Ngày bắt đầu bán thật', () => {
  it('tháng khai trương không cộng đơn thử trước ngày bắt đầu, ở cả doanh thu, món, khách nạp', async () => {
    const { taiSo } = await import('../demo/nguonMau')
    const d = await taiSo(), ca = baoCao(d.so, { ...d, tuNgay: '2026-12-21' }, '2026-12-01', '2026-12-31', '2026-12-26'), dung = baoCao(d.so, { ...d, tuNgay: '' }, '2026-12-21', '2026-12-31', '2026-12-26')
    expect([ca.doanhThu, ca.chiPhi, ca.khach.nap, ca.mon.length]).toEqual([dung.doanhThu, dung.chiPhi, dung.khach.nap, dung.mon.length])
    expect(ca.doanhThu).toBeLessThan(baoCao(d.so, { ...d, tuNgay: '' }, '2026-12-01', '2026-12-31', '2026-12-26').doanhThu)
  })
})

describe('Gói khách bỏ dở (CM13 = A)', () => {
  it('kết thúc gói KHÔNG hoàn: phần chưa lấy là doanh thu ngày kết thúc; có hoàn thì không. Cả đời gói cộng lại đúng bằng tiền khách trả', () => {
    const so = { doanhThu: [dt({ ngay: '2026-12-01', doanh_thu: 1350000, tien_goi: 1350000 })], goi: [{ ngay: '2026-12-05', ho: 1, ho_ban: 1, loai: 'giao', gia_tri: 900000 }, { ngay: N, ho: 1, ho_ban: 1, loai: 'het_quyen', gia_tri: 450000 }] }
    expect(bc(so).doanhThu).toBe(450000); expect(bc(so).chiTietThu.ho).toEqual([{ ho: 1, tien: 450000 }])
    expect(bc(so, {}, '2026-12-01', '2026-12-31').doanhThu).toBe(1350000)
    expect(bc({ goi: [{ ngay: N, ho: 1, loai: 'tra_lai', gia_tri: 450000 }] }).doanhThu).toBe(0)
  })
})
describe('Món làm sẵn bỏ đi', () => {
  const so = { phieuNhap: [nhap('a', 2, '2026-12-01', 1000, 50)], phaChe: [{ so_phieu: 'P', ngay: N, mon_id: 9, so_ra: 10, ma_nl: 2, tp_mon_id: null, luong: 1000 }] }
  it('hỏng tính vào hao hụt, kiểm kê thiếu / dư vào kiểm kê, theo tiền nguyên liệu mỗi phần', () => {
    const r = bc({ ...so, monBo: [{ ngay: N, mon_id: 9, loai: 'hong', so_phan: 2 }, { ngay: N, mon_id: 9, loai: 'kiem_ke', so_phan: -1 }] })
    expect(r.chiTietChi.nl).toMatchObject({ hao_hut: 10000, kiem_ke: -5000 })
  })
  it('nguyên liệu của món đó chưa có giá thì báo thiếu, không coi là 0', () => {
    expect(bc({ ...so, phieuNhap: [nhap('a', 2, '2026-12-01', 1000, null)], monBo: [{ ngay: N, mon_id: 9, loai: 'hong', so_phan: 2 }] }).thieuGia).toEqual([2])
  })
})
describe('Đang giữ của khách theo số POS chụp', () => {
  it('lấy dòng gần nhất rồi cộng phần thay đổi các ngày sau, không cộng lại phần đã có', () => {
    const so = { ...rong(), giuKhach: [{ ngay: '2026-12-08', tien_nap: 1000, gift_chua_nhap: 200, goi_chua_lay: 300, thuong_nap: 77, qua: 88 }], vi: [{ ngay: '2026-12-07', vao_that: 999, ra_that: 0 }, { ngay: '2026-12-09', vao_that: 50, ra_that: 20 }], doanhThu: [dt({ ngay: '2026-12-09', tien_goi: 500 })], goi: [{ ngay: '2026-12-09', loai: 'giao', gia_tri: 40 }] }
    expect(dangGiu(so, '2026-12-08').tong).toBe(1500)
    expect(dangGiu(so, '2026-12-09')).toMatchObject({ trongVi: 1030, theQua: 200, goiConLai: 760, tong: 1990 })
  })
})
it('dùng từng ngày: cộng lại bằng tổng đã dùng trong khoảng', () => {
  const h = (ngay, loai, luong) => ({ ngay, ma_nl: 1, loai, luong }), so = { phieuNhap: [], tieuHao: [h('2026-12-01', 'ban', 5), h('2026-12-01', 'hao_hut', 1), h('2026-12-02', 'xuat_chi_mai', 9), h('2026-12-03', 'pha_che', 4), h('2026-12-09', 'ban', 100)] }
  expect(dungTungNgay(so, 1, '2026-12-01', '2026-12-05')).toEqual([{ ngay: '2026-12-03', luong: 4 }, { ngay: '2026-12-01', luong: 6 }])
  expect(khoTrongKy(so, '2026-12-01', '2026-12-05')[0].dung).toBe(10)
})

describe('Lỗi máy soát độc lập tìm ra 27.12', () => {
  const pc = (mon_id, so_ra, nl, tp = null) => ({ so_phieu: 'P' + mon_id, ngay: N, mon_id, mon: 'M' + mon_id, so_ra, ma_nl: nl, tp_mon_id: tp, luong: 10 }), ban = mon_id => ({ ngay: N, mon_id, mon: 'M' + mon_id, so_ly: 1, doanh_thu: 10 })
  it('món làm sẵn nằm trong món làm sẵn: thiếu giá ở tầng dưới vẫn báo', () => {
    expect(bc({ phaChe: [pc(8, 5, null, 9), pc(9, 5, 2)], ban: [ban(8)] }).thieuGia).toEqual([2])
  })
  it('phiếu chưa ghi số phần làm ra, món bỏ đi không có phiếu, món không có công thức: nêu tên món', () => {
    const r = bc({ phaChe: [pc(9, null, 2)], ban: [ban(9), ban(5), ban(6)], monBo: [{ ngay: N, mon_id: 7, mon: 'M7', loai: 'hong', so_phan: 1 }], congThuc: [{ mon_id: 6 }] })
    expect(r.chuaTinh.map(m => m.ten).sort()).toEqual(['M5', 'M7', 'M9'])
  })
  it('nguyên liệu chưa có phiếu nhập: dùng giá chung bạn gõ', () => {
    const so = { tieuHao: [{ ngay: N, ma_nl: 1, loai: 'ban', luong: 100 }] }
    expect(bc(so).thieuGia).toEqual([1]); expect(bc(so, { gia: { 'nl:1': 3 } })).toMatchObject({ thieuGia: [], chiPhi: 300 })
    expect(bc({ ...so, phieuNhap: [nhap('a', 1, '2026-12-01', 10, 5)] }, { gia: { 'nl:1': 3 } }).chiPhi).toBe(500)                  // có giá nhập thật thì giá thật thắng
  })
  it('đang giữ của khách ngày đã qua: tính cả tiền vào sau lần bấm cuối ngày đó', () => {
    const so = { ...rong(), giuKhach: [{ ngay: '2026-12-10', tien_nap: 1000, gift_chua_nhap: 0, goi_chua_lay: 0 }, { ngay: '2026-12-11', tien_nap: 1700, gift_chua_nhap: 0, goi_chua_lay: 0 }], vi: [{ ngay: '2026-12-10', vao_that: 1500, ra_that: 0 }, { ngay: '2026-12-11', vao_that: 200, ra_that: 0 }] }
    expect([dangGiu(so, '2026-12-10').tong, dangGiu(so, '2026-12-11').tong, dangGiu(so, '2026-12-09').tong]).toEqual([1500, 1700, 0])
  })
  it('đang giữ của khách ngày đã qua, có thẻ quà: bán thẻ hay nhập thẻ hôm sau không làm sai ngày trước', () => {
    const g = (tien_nap, gift_chua_nhap) => ({ ...rong(), giuKhach: [{ ngay: '2026-12-11', tien_nap, gift_chua_nhap, goi_chua_lay: 0 }] }), v = (ngay, vao_that) => ({ ngay, vao_that, ra_that: 0 })
    expect(dangGiu({ ...g(0, 500), vi: [v('2026-12-11', 500)] }, '2026-12-10').tong).toBe(0)                  // bán thẻ ngày 11
    expect(dangGiu({ ...g(500, 0), vi: [v('2026-12-09', 500)] }, '2026-12-10').tong).toBe(500)                 // bán ngày 9, khách nhập thẻ ngày 11
  })
  it('quán giảm hoặc huỷ phiếu xuất sau khi Lab đã nhập: báo Lab thừa', () => {
    const h = luong => ({ tieuHao: [{ ma: 'th:2026-12-22:-:7:xuat_chi_mai', ngay: '2026-12-22', ma_nl: 7, loai: 'xuat_chi_mai', luong }] }), nhan = { 'th:2026-12-22:-:7:xuat_chi_mai': 300 }
    expect(hangCho(h(100), nhan)[0].con).toBe(-200)
    expect(hangCho({ tieuHao: [] }, nhan)).toEqual([{ ma: 'th:2026-12-22:-:7:xuat_chi_mai', ma_nl: 7, ngay: '2026-12-22', con: -300 }])
    expect(hangCho({ tieuHao: [] }, { 'th:2026-12-22:-:7:xuat_chi_mai': 0 })).toEqual([])
  })
  it('hôm nay theo giờ Việt Nam', () => expect([homNayVN(Date.UTC(2026, 11, 26, 16, 59)), homNayVN(Date.UTC(2026, 11, 26, 17)), gioVN('2026-12-26T17:05:00.000Z')]).toEqual(['2026-12-26', '2026-12-27', '00:05']))
})

describe('Chủ quán hỏi 27.12: gói bỏ dở có bị tính doanh thu hai lần không?', () => {
  // Khách nạp 1.350.000 → mua gói bằng tiền đã nạp → lấy 15 phần → bỏ, quán kết thúc không hoàn. Mua trả thẳng tiền mặt cũng vậy.
  const giao = Array.from({ length: 15 }, (_, i) => ({ ngay: `2026-12-${String(9 + i).padStart(2, '0')}`, ho: 1, ho_ban: 1, loai: 'giao', gia_tri: 45000 }))
  const doi = cach => ({
    vi: cach === 'vi' ? [{ ngay: '2026-12-07', ho: 1, vao_that: 1350000, ra_that: 0 }, { ngay: '2026-12-08', ho: 1, vao_that: 0, ra_that: 1350000 }] : [],
    doanhThu: [dt({ ngay: '2026-12-08', doanh_thu: 1350000, tien_goi: 1350000, [cach === 'vi' ? 'tru_tai_khoan' : 'tien_mat']: 1350000 })],
    goi: [...giao, { ngay: '2026-12-24', ho: 1, ho_ban: 1, loai: 'het_quyen', gia_tri: 675000 }],
  })
  for (const cach of ['vi', 'tien_mat']) it('trả bằng ' + cach + ': ngày nạp 0đ, ngày mua 0đ, mỗi lần lấy 45.000đ, ngày kết thúc 675.000đ, cả tháng đúng 1.350.000đ', () => {
    const so = doi(cach), ngay = n => bc(so, {}, n, n).doanhThu
    expect([ngay('2026-12-07'), ngay('2026-12-08'), ngay('2026-12-09'), ngay('2026-12-23'), ngay('2026-12-24')]).toEqual([0, 0, 45000, 45000, 675000])
    expect(bc(so, {}, '2026-12-01', '2026-12-31').doanhThu).toBe(1350000)
    expect(dangGiu({ ...rong(), ...so }, '2026-12-31').tong).toBe(0)
  })
})
