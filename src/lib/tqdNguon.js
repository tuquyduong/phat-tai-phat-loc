// Đọc / ghi dữ liệu cho màn Tứ Quý Đường · Báo cáo. Bảng tqd_* và hàm máy chủ pos-lay-so (thư mục supabase/).
// Bản demo thay cả file này bằng demo/nguonMau.js.
import { supabase } from './supabase'
import { getTodayString } from './helpers'

const CUA = { nguyenLieu: '/nguyen-lieu', tieuHao: '/tieu-hao', ban: '/ban', doanhThu: '/doanh-thu', phieuNhap: '/phieu-nhap', phaChe: '/pha-che', goi: '/goi', vi: '/vi', tien: '/tien', giuKhach: '/giu-khach', monBo: '/mon-bo' }
const TEN_CO_DINH = ['Tiền nhà', 'Lương nhân viên', 'Điện, nước, mạng', 'Khác']
const hai = n => String(n).padStart(2, '0')
const gioChu = iso => { if (!iso) return ''; const d = new Date(iso), n = `${d.getFullYear()}-${hai(d.getMonth() + 1)}-${hai(d.getDate())}`; return `${hai(d.getHours())}:${hai(d.getMinutes())} ${n === getTodayString() ? 'hôm nay' : `ngày ${hai(d.getDate())}/${hai(d.getMonth() + 1)}`}` }
const luc = d => ({ ...d, luc: new Date(d.luc).toISOString() })              // một dạng giờ duy nhất để so trước / sau
const xong = ({ data, error }) => { if (error) throw new Error(error.message || 'Chưa lưu được, thử lại.'); return data }

// Gói trả về của tqd_doc → đúng dạng màn cần (tách riêng để thử được)
export function dungSo(d, lab = [], homNay = getTodayString()) {
  const so = Object.fromEntries(Object.entries(CUA).map(([k, c]) => [k, d.dong[c] || []])), lay = d.cai_dat.lan_lay
  const ngayDau = so.doanhThu.reduce((m, x) => x.doanh_thu && x.ngay < m ? x.ngay : m, homNay)
  return {
    so, coTien: !!lay?.ban3, layLuc: gioChu(lay?.luc), tuNgay: d.cai_dat.tu_ngay || ngayDau, daChonNgay: !!d.cai_dat.tu_ngay,
    gia: d.gia, coDinh: d.cai_dat.co_dinh || { [homNay.slice(0, 7)]: TEN_CO_DINH.map(ten => ({ ten, thang: 0 })) },
    moc: d.moc.map(luc), ghi: d.ghi.map(luc), daNhan: d.nhan, goiY: d.noi, lab,
  }
}
export async function taiSo() {
  const [d, lab] = await Promise.all([supabase.rpc('tqd_doc').then(xong), supabase.from('ingredients').select('id, name').eq('is_active', true).order('name').then(xong)])
  return dungSo(d, lab)
}
export async function laySo() {
  const { data, error } = await supabase.functions.invoke('pos-lay-so', { body: {} })
  if (error) throw new Error('Không gọi được máy chủ, kiểm tra mạng rồi thử lại.')
  if (data?.error) throw new Error(data.error)
}
const caiDat = (khoa, gia_tri) => supabase.from('tqd_cai_dat').upsert({ khoa, gia_tri, sua_luc: new Date().toISOString() }).then(xong)
export const luuTuNgay = n => caiDat('tu_ngay', n)
export const luuCoDinh = v => caiDat('co_dinh', v)
export const luuGia = async v => { const ds = Object.entries(v).map(([ma, gia]) => ({ ma, gia, sua_luc: new Date().toISOString() })); if (ds.length) await supabase.from('tqd_gia').upsert(ds).then(xong) }
export const themGhi = g => supabase.from('tqd_ghi').insert(g).then(xong)
export const xoaGhi = id => supabase.from('tqd_ghi').delete().eq('id', id).then(xong)
export const luuDoiSoat = async (moc, ghi) => { if (ghi) await themGhi(ghi); await supabase.from('tqd_moc').insert(moc).then(xong) }   // ghi trước: hỏng giữa chừng thì chưa có mốc mới, số vẫn đúng
export const nhanHang = (h, lab) => supabase.rpc('tqd_nhan_hang', { p_ma: h.ma, p_ing: lab === 'moi' ? null : lab }).then(xong)
