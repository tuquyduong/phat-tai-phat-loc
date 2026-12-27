// Đọc / ghi dữ liệu cho màn Tứ Quý Đường · Báo cáo. Bảng tqd_* và hàm máy chủ pos-lay-so (thư mục supabase/).
// Bản demo thay cả file này bằng demo/nguonMau.js.
import { supabase } from './supabase'
import { homNayVN, gioVN } from './tqd'

const CUA = { nguyenLieu: '/nguyen-lieu', congThuc: '/cong-thuc', tieuHao: '/tieu-hao', ban: '/ban', doanhThu: '/doanh-thu', phieuNhap: '/phieu-nhap', phaChe: '/pha-che', goi: '/goi', vi: '/vi', tien: '/tien', giuKhach: '/giu-khach', monBo: '/mon-bo' }
const TEN_CO_DINH = ['Tiền nhà', 'Lương nhân viên', 'Điện, nước, mạng', 'Khác'], CD = 'co_dinh:'
export const gioChu = iso => { if (!iso) return ''; const n = homNayVN(Date.parse(iso)); return `${gioVN(iso)} ${n === homNayVN() ? 'hôm nay' : `ngày ${n.slice(8)}/${n.slice(5, 7)}`}` }
const luc = d => ({ ...d, luc: new Date(d.luc).toISOString() })              // một dạng giờ duy nhất để so trước / sau
const xong = ({ data, error }) => { if (error) throw new Error(error.message || 'Chưa lưu được, thử lại.'); return data }

// Gói trả về của tqd_doc → đúng dạng màn cần (tách riêng để thử được)
export function dungSo(d, lab = [], homNay = homNayVN()) {
  const so = Object.fromEntries(Object.entries(CUA).map(([k, c]) => [k, d.dong[c] || []])), lay = d.cai_dat.lan_lay
  const ngayDau = so.doanhThu.reduce((m, x) => x.doanh_thu && x.ngay < m ? x.ngay : m, homNay)
  const coDinh = Object.fromEntries(Object.entries(d.cai_dat).filter(([k]) => k.startsWith(CD)).map(([k, v]) => [k.slice(CD.length), v]))
  return {
    so, coTien: !!lay?.ban3, layISO: lay?.luc || '', layLuc: gioChu(lay?.luc), tuNgay: d.cai_dat.tu_ngay || ngayDau, daChonNgay: !!d.cai_dat.tu_ngay,
    gia: d.gia, coDinh: Object.keys(coDinh).length ? coDinh : { [homNay.slice(0, 7)]: TEN_CO_DINH.map(ten => ({ ten, thang: 0 })) },
    moc: d.moc.map(luc), ghi: d.ghi.map(luc), daNhan: d.nhan, goiY: d.noi, lab,
  }
}
export async function taiSo() {
  const [d, lab] = await Promise.all([supabase.rpc('tqd_doc').then(xong), supabase.from('ingredients').select('id, name').eq('is_active', true).order('name').then(xong)])
  return dungSo(d, lab)
}
// Lấy số mới rồi trả luôn số vừa đọc. Đọc ra vẫn là số cũ (máy chủ lỗi, app trả bản nhớ trong máy) thì báo lỗi: đối soát với số cũ là sai tiền.
export async function laySo() {
  const { data, error } = await supabase.functions.invoke('pos-lay-so', { body: {} })
  if (error) throw new Error('Không gọi được máy chủ, kiểm tra mạng rồi thử lại.')
  if (data?.error || !data?.luc) throw new Error(data?.error || 'Máy chủ trả lời lạ, thử lại sau.')
  const d = await taiSo()
  if (!(d.layISO && Date.parse(d.layISO) >= Date.parse(data.luc))) throw new Error('Đã lấy số nhưng chưa đọc lại được, bấm Lấy số lần nữa.')
  return d
}
const caiDat = (khoa, gia_tri) => supabase.from('tqd_cai_dat').upsert({ khoa, gia_tri, sua_luc: new Date().toISOString() }).then(xong)
export const luuTuNgay = n => caiDat('tu_ngay', n)
export const luuCoDinh = (thang, ds) => caiDat(CD + thang, ds)                 // mỗi tháng một dòng: hai người sửa hai tháng không đè nhau
export const luuGia = v => supabase.from('tqd_gia').upsert(Object.entries(v).map(([ma, gia]) => ({ ma, gia, sua_luc: new Date().toISOString() }))).then(xong)
// id do màn sinh sẵn: gửi lại cùng một khoản (bấm đúp, mạng chập chờn, sửa số rồi lưu lại) thì thay, không thành hai khoản
export const themGhi = g => supabase.from('tqd_ghi').upsert(g, { onConflict: 'id' }).then(xong)
export const xoaGhi = id => supabase.from('tqd_ghi').delete().eq('id', id).then(xong)
export const luuDoiSoat = (moc, ghi, idGhi) => supabase.rpc('tqd_doi_soat', { p_moc: moc, p_ghi: ghi, p_id_ghi: idGhi }).then(xong)        // mốc + khoản: cùng được hoặc cùng không
export const nhanHang = (h, lab) => supabase.rpc('tqd_nhan_hang', { p_ma: h.ma, p_ing: !lab || lab === 'moi' ? null : lab }).then(xong)
