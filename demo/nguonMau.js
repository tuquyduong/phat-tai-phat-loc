// Số MẪU cho bản demo, đúng dạng 9 cửa của HOP_DONG_CHI_MAI.md bản 2. Không có số thật nào ở đây.
import { congNgay } from '../src/lib/tqd'
import { getTodayString } from '../src/lib/helpers'

const TU = '2026-12-05', NAY = getTodayString() < TU ? '2026-12-26' : getTodayString()
const ngau = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296 }
const NL = [[1, 'Trà phổ nhĩ', 'g'], [2, 'Trà lục bảo', 'g'], [3, 'Cà phê hạt', 'g'], [4, 'Sữa tươi', 'ml'], [5, 'Chanh tươi', 'g'], [6, 'Đường phèn', 'g'], [7, 'Táo đỏ', 'g'], [8, 'Cam sành', 'g'], [9, 'Cần tây', 'g'], [10, 'Đậu nành', 'g'], [11, 'Ly 500 ml', 'cái']]
const MON = [[101, 'Trà Sữa Phổ Nhĩ', 45000, 12, { 1: 6, 4: 150, 6: 15, 11: 1 }], [102, 'Trà Lục Bảo', 42000, 13, { 2: 6, 11: 1 }], [103, 'Trà Phổ Nhĩ', 39000, 10, { 1: 6, 11: 1 }], [104, 'Cà Phê Đen', 19000, 16, { 3: 16, 6: 10, 11: 1 }],
  [105, 'Nước Chanh Táo Đỏ', 35000, 7, { 5: 60, 6: 25, 7: 8, 11: 1 }], [201, 'Nước Ép Cần Tây Cam', 49000, 6], [202, 'Tàu Hũ', 25000, 9]]
const ME = { 201: { 8: 180, 9: 130, 11: 1 }, 202: { 10: 40, 6: 18 } }

function dung() {
  const so = { nguyenLieu: NL.map(([ma_nl, ten, don_vi_luu]) => ({ ma: 'nl:' + ma_nl, ma_nl, ten, don_vi_luu, nhom: null, dang_dung: 1 })), tieuHao: [], ban: [], doanhThu: [], phieuNhap: [], phaChe: [], goi: [], vi: [], tien: [], ket: [] }
  const ngayDung = {}
  let trongKet = null
  for (let n = TU, i = 0; n <= NAY; n = congNgay(n, 1), i++) {
    const thu = new Date(n + 'T00:00:00').getDay(), dong = (thu === 0 || thu === 6 ? 1.45 : 1) * (0.82 + ngau(n) * 0.4), hao = {}, haiHo = n >= '2026-12-20'
    const them = (nl, loai, l, ho = null) => { const k = nl + '|' + loai + '|' + ho; hao[k] = (hao[k] || 0) + l }
    const dsHo = haiHo ? [[1, .62], [2, .38]] : [[1, 1]]
    for (const [ho, phan] of dsHo) {
      let tienMon = 0
      for (const [mon_id, mon, gia, sl, ct] of MON) {
        const q = Math.round(sl * dong * phan * (0.7 + ngau(n + mon + ho) * 0.6))
        if (!q) continue
        so.ban.push({ ma: `ban:${n}:${ho}:${mon_id}:-:QUAY`, ngay: n, ho, mon_id, mon, co: null, kenh: 'QUAY', so_ly: q, doanh_thu: q * gia })
        tienMon += q * gia
        if (ct) for (const [nl, l] of Object.entries(ct)) them(+nl, 'ban', l * q, ho)
        else (ngayDung[n] ||= {})[mon_id] = ((ngayDung[n] || {})[mon_id] || 0) + q
      }
      const goi = ho === 1 && ['2026-12-08', '2026-12-19'].includes(n) ? 1350000 : 0
      if (goi) so.ban.push({ ma: `ban:${n}:1:-3:-:QUAY`, ngay: n, ho, mon_id: -3, mon: 'Gói 30 ngày', co: null, kenh: 'QUAY', so_ly: 1, doanh_thu: goi })
      const giam = Math.round(tienMon * .04 / 1000) * 1000, chuyen = Math.round(ngau(n + 'ship' + ho) * 3 * phan), ship = chuyen * 15000
      const dt = tienMon + goi - giam + ship, tk = Math.round(tienMon * (.08 + ngau(n + 'tk' + ho) * .12) / 1000) * 1000, ck = Math.round((dt - tk) * .62 / 1000) * 1000
      so.doanhThu.push({ ma: `dt:${n}:${ho}`, ngay: n, ho, so_don: Math.round(tienMon / 62000), don_huy: 0, doanh_thu: dt, giam, phi_ship: ship, hoan: ngau(n + 'hoan') > .88 && ho === 1 ? 42000 : 0, tien_mat: dt - tk - ck, chuyen_khoan: ck, tru_tai_khoan: tk, san: 0, con_no: 0, lam_tron: 0, tien_thoi: 0, phi_giao_that: chuyen * 19000, phi_huy_giao: 0, giam_san: 0, tien_goi: goi })
      const nap = Math.round(ngau(n + 'nap' + ho) * 4) * 200000 + (ho === 1 ? 300000 : 0)
      const napTM = Math.round(nap * .4 / 100000) * 100000
      so.tien.push({ ngay: n, ho, cach: 'tien_mat', ban: dt - tk - ck, nap: napTM, san_ve: 0, tra_ra: ngau(n + 'hoan') > .88 && ho === 1 ? 42000 : 0 })
      so.tien.push({ ngay: n, ho, cach: 'chuyen_khoan', ban: ck, nap: nap - napTM, san_ve: 0, tra_ra: 0 })
      so.vi.push({ ma: `vi:${n}:${ho}`, ngay: n, ho, nap: nap * 1.1, tieu: tk, vao_that: nap, ra_that: Math.round(tk * .93 / 1000) * 1000 })
    }
    const vao = so.tien.filter(t => t.ngay === n && t.cach === 'tien_mat').reduce((x, t) => x + t.ban + t.nap - t.tra_ra, 0)
    const dau_ngay = i ? trongKet : 500000, so_theo_so = dau_ngay + vao, daDem = n < NAY && n !== '2026-12-15', chenh = !daDem ? null : n === '2026-12-23' ? -20000 : n === '2026-12-13' ? 5000 : 0
    so.ket.push({ ngay: n, dau_ngay, so_theo_so, so_dem: daDem ? so_theo_so + chenh : null, chenh, de_lai: daDem ? 500000 : null })
    trongKet = daDem ? 500000 : so_theo_so
    if (n > '2026-12-08') so.goi.push({ ma: `goi:${n}:1:1:giao`, ngay: n, ho: 1, ho_ban: 1, loai: 'giao', so_luot: 1, gia_tri: 45000 })
    for (const [mon_id, sl] of [[201, 8], [202, 12]]) {
      const ra = Math.max(ngayDung[n]?.[mon_id] || 0, Math.round(sl * dong)), mon = MON.find(m => m[0] === mon_id)[1]
      for (const [nl, l] of Object.entries(ME[mon_id])) { so.phaChe.push({ ma: `pc:${i}:${mon_id}:nl${nl}`, so_phieu: `PX-${n}-${mon_id}`, ngay: n, mon_id, mon, so_ra: ra, ma_nl: +nl, tp_mon_id: null, luong: l * ra }); them(+nl, 'pha_che', l * ra) }
    }
    if (ngau(n + 'hao') > .45) { them(4, 'hao_hut', 300); them(3, 'hao_hut', 32) }
    if (i % 7 === 6) them(1, 'kiem_ke', 12)
    if (n === '2026-12-22') them(1, 'xuat_chi_mai', 500)
    if (n === '2026-12-24') them(7, 'xuat_chi_mai', 300)
    for (const [k, luong] of Object.entries(hao)) { const [nl, loai, ho] = k.split('|'); so.tieuHao.push({ ma: `th:${n}:${ho === 'null' ? '-' : ho}:${nl}:${loai}`, ngay: n, ho: ho === 'null' ? null : +ho, ma_nl: +nl, loai, luong }) }
  }
  const nhap = (id, ngay, ma_nl, so_luong, gia) => ngay <= NAY && so.phieuNhap.push({ ma: 'pn:' + id, so_phieu: 'PN-' + id, ngay, ma_nl, so_luong, don_vi: NL.find(x => x[0] === ma_nl)[2], gia })
  nhap(1, '2026-12-05', 1, 3000, 1150); nhap(2, '2026-12-19', 1, 1500, 1250); nhap(3, '2026-12-05', 2, 3000, 780); nhap(4, '2026-12-05', 3, 9000, 320); nhap(5, '2026-12-05', 4, 40000, 33); nhap(6, '2026-12-17', 4, 24000, 34)
  nhap(7, '2026-12-05', 5, 8000, 28); nhap(8, '2026-12-18', 5, 8000, 30); nhap(9, '2026-12-05', 6, 25000, 26); nhap(10, '2026-12-05', 7, 3000, 165); nhap(11, '2026-12-10', 8, 45000, null); nhap(12, '2026-12-12', 9, 30000, 35)
  nhap(13, '2026-12-08', 10, 16000, 38); nhap(14, '2026-12-05', 11, 3000, 900); nhap(15, '2026-12-21', 2, 1500, 780)
  return so
}

const kho = { so: dung(), gia: { 'pn:3': 850 }, coDinh: { '2026-12': [{ ten: 'Tiền nhà', thang: 8000000 }, { ten: 'Lương nhân viên', thang: 7000000 }, { ten: 'Điện, nước, mạng', thang: 1500000 }, { ten: 'Khác', thang: 0 }] }, daNhan: {}, moc: [{ id: 'a', ho: 1, ngay: '2026-12-20', luc: '2026-12-20T14:00:00.000Z', so_du: 38500000, da_vao: 0, chenh: -5000000 }, { id: 'b', ho: 2, ngay: '2026-12-20', luc: '2026-12-20T14:01:00.000Z', so_du: 6200000, da_vao: 0, chenh: 0 }],
  ghi: [{ id: 'g1', ho: 1, ngay: '2026-12-20', luc: '2026-12-20T13:59:59.999Z', chieu: 'di', so: 5000000, viec: 'Nhập hàng', ghi_chu: 'Ghi lúc đối soát' }, { id: 'g2', ho: 1, ngay: '2026-12-22', luc: '2026-12-22T03:00:00.000Z', chieu: 'di', so: 8000000, viec: 'Tiền nhà', ghi_chu: '' }, { id: 'g3', ho: 1, ngay: '2026-12-24', luc: '2026-12-24T03:00:00.000Z', chieu: 'di', so: 1450000, viec: 'Nhập hàng', ghi_chu: 'Trà phổ nhĩ' }], tuNgay: TU, goiY: { 1: 'l1' }, layLuc: '14:20 hôm nay' }
export const tinhHuong = { loi: false }
const cho = ms => new Promise(r => setTimeout(r, ms))
export const taiSo = async () => ({ ...kho, coTien: true, daChonNgay: true, gia: { ...kho.gia }, daNhan: { ...kho.daNhan }, moc: [...kho.moc], ghi: [...kho.ghi], lab: [{ id: 'l1', name: 'Trà phổ nhĩ chín' }, { id: 'l2', name: 'Táo đỏ Tân Cương' }, { id: 'l3', name: 'Kỷ tử' }, { id: 'l4', name: 'Hoa cúc' }] })
export const laySo = async () => { await cho(1400); if (tinhHuong.loi) throw new Error('POS không trả lời, thử lại sau vài phút.'); const d = new Date(); kho.layLuc = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} hôm nay` }
export const luuGia = async v => { Object.assign(kho.gia, v) }
export const luuCoDinh = async v => { kho.coDinh = v }
let dem = 0
export const luuDoiSoat = async (moc, ghi) => { kho.moc.push({ ...moc, id: 'm' + ++dem }); if (ghi) kho.ghi.push({ ...ghi, id: 'x' + ++dem }) }
export const themGhi = async g => { kho.ghi.push({ ...g, id: 'x' + ++dem }) }
export const xoaGhi = async id => { kho.ghi = kho.ghi.filter(g => g.id !== id) }
export const luuTuNgay = async n => { kho.tuNgay = n }
export const nhanHang = async h => { kho.daNhan[h.ma] = (kho.daNhan[h.ma] || 0) + h.con }
if (typeof window !== 'undefined') window.addEventListener('message', e => { if (e.data?.loai === 'tinh-huong') tinhHuong.loi = !!e.data.loi })
