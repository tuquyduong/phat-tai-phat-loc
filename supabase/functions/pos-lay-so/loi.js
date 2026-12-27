// Phần quyết định của hàm pos-lay-so: lấy cửa nào, khoảng nào, ghép trang, đổi lỗi thành lời. Không đụng Supabase để thử được bằng POS giả.
// Theo HOP_DONG_CHI_MAI.md (kho POS): 500 dòng / trang, ≤ 366 ngày / lần, 60 lần / phút, THAY cả khoảng theo ma.
export const POS = 'https://www.pos-tuquyduong.io.vn/api/chimai'
export const NGAY_DAU = '2026-10-01'                                      // trước phiếu kho đầu tiên của quán
const THEO_NGAY = ['/tieu-hao', '/pha-che', '/ban', '/doanh-thu', '/goi', '/phieu-nhap', '/vi'], TIEN = ['/doanh-thu', '/goi', '/vi', '/tien']
const BAN_3 = ['/tien', '/mon-bo']                                        // có từ hợp đồng bản 3; POS chưa lên bản đó thì bỏ qua, lên rồi thì tự lấy từ đầu

export class LoiLay extends Error {}
export const themNgay = (n, k) => new Date(Date.parse(n + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10)
export const ngayVN = ms => new Date(ms + 7 * 36e5).toISOString().slice(0, 10)

// Lần đầu: lấy hết. Sau đó: từ 6 ngày trước lần lấy gần nhất (nghỉ lâu không bấm cũng không hở ngày). Mỗi tháng một lần lấy lại hết các cửa tiền.
export function keHoach(lanLay, homNay) {
  const dau = !lanLay?.ngay, gan = dau ? NGAY_DAU : themNgay(lanLay.ngay < homNay ? lanLay.ngay : homNay, -6)
  const hetThang = !dau && (lanLay.het || '').slice(0, 7) !== homNay.slice(0, 7)
  const viec = [{ cua: '/nguyen-lieu', tu: null, den: null }]
  const them = (cua, tu, khongBat) => { for (let t = tu; t <= homNay; t = themNgay(t, 366)) { const c = themNgay(t, 365); viec.push({ cua, tu: t, den: c < homNay ? c : homNay, ...(khongBat && { khongBat }) }) } }
  for (const c of THEO_NGAY) them(c, hetThang && TIEN.includes(c) ? NGAY_DAU : gan)
  for (const c of BAN_3) them(c, lanLay?.ban3 && !(hetThang && TIEN.includes(c)) ? gan : NGAY_DAU, true)
  viec.push({ cua: '/giu-khach', tu: null, den: null, khongBat: true, giuNgayCu: true })
  return { viec, lanLay: { ngay: homNay, het: dau || hetThang ? homNay : lanLay.het } }
}

const LOI = { 401: 'POS không nhận khoá. Vào POS tạo khoá mới rồi dán lại vào Supabase.', 429: 'POS đang bận, đợi một phút rồi bấm lại.', 503: 'POS đang mất kết nối kho dữ liệu, thử lại sau vài phút.' }
export async function layCua({ cua, tu, den, khongBat, giuNgayCu }, { khoa, goi = fetch, nghi = ms => new Promise(r => setTimeout(r, ms)) }) {
  const dong = []
  for (let trang = 1, thu = 0; ;) {
    const q = new URLSearchParams({ ...(tu && { tu, den }), trang: String(trang) })
    let r, b = null
    try { r = await goi(`${POS}${cua}?${q}`, { headers: { Authorization: 'Bearer ' + khoa }, redirect: 'error', signal: AbortSignal.timeout(25000) }); b = await r.json().catch(() => null) }
    catch { if (thu++ < 1) { await nghi(2000); continue } throw new LoiLay('POS không trả lời, thử lại sau vài phút.') }
    if (r.status === 404 && khongBat) return null
    if (r.status === 429 && thu++ < 3) { await nghi(21000); continue }
    if (!r.ok) throw new LoiLay(LOI[r.status] || `POS báo lỗi ở phần ${cua.slice(1)} (${r.status}).`)
    if (b?.success !== true || !Array.isArray(b.data)) throw new LoiLay(`POS trả lời lạ ở phần ${cua.slice(1)}.`)
    for (const d of b.data) if (typeof d?.ma !== 'string' || (tu && !(d.ngay >= tu && d.ngay <= den))) throw new LoiLay(`Số POS gửi ở phần ${cua.slice(1)} không đúng khuôn.`)
    dong.push(...b.data)
    if (!b.con_nua) break
    if (!b.data.length || ++trang > 200) throw new LoiLay(`POS trả lời lạ ở phần ${cua.slice(1)}.`)
    thu = 0
  }
  if (giuNgayCu) { const n = dong[0]?.ngay; if (dong.length !== 1 || !/^\d{4}-\d\d-\d\d$/.test(n)) throw new LoiLay(`Số POS gửi ở phần ${cua.slice(1)} không đúng khuôn.`); tu = den = n }   // chỉ thay dòng của hôm nay, giữ các ngày cũ
  return { cua, tu, den, dong: [...new Map(dong.map(d => [d.ma, d])).values()] }   // có đơn mới giữa hai trang: một ma có thể lặp
}

export async function layHet(lanLay, homNay, mt) {
  const kh = keHoach(lanLay, homNay), goi = []
  for (const v of kh.viec) { const k = await layCua(v, mt); if (k) goi.push(k) }    // lần lượt, để không chạm trần 60 lần / phút
  return { goi, lanLay: { ...kh.lanLay, ban3: BAN_3.every(c => goi.some(g => g.cua === c)) } }
}
