// ============================================
// TỨ QUÝ ĐƯỜNG · BÁO CÁO — mọi phép tính, ở MỘT chỗ. Chỉ tính, không đọc / ghi gì.
// Dữ liệu vào đúng dạng HOP_DONG_CHI_MAI.md bản 3 (kho POS): mỗi mảng là một cửa.
//   so = { nguyenLieu, tieuHao, ban, doanhThu, phieuNhap, phaChe, goi, vi, tien, giuKhach, monBo }
// Giá bên Chi Mai: gia = { [ma của dòng nhập]: giá thật / đơn vị lưu }
// Chi phí cố định: coDinh = { 'YYYY-MM': [{ ten, thang }] } — tiền mỗi tháng, chia đều cho số ngày của tháng. Tháng chưa ghi dùng số của tháng ghi gần nhất trước đó.
// Hai hộ tính gộp (chủ quán 26.12: "2 hộ là 1"), không bù trừ.
// ============================================
const tong = (ds, f) => ds.reduce((s, x) => s + (Number(f(x)) || 0), 0)
const trong = (ds, tu, den) => ds.filter(d => d.ngay >= tu && d.ngay <= den)

// Đơn vị cho người xem: POS lưu g / ml, hiện kg / lít
export const HIEN = { g: ['kg', 1000], ml: ['lít', 1000] }
export const donViHien = dv => HIEN[dv] || [dv, 1]

// Hôm nay theo giờ Việt Nam, dù điện thoại đang để múi giờ nào
export const homNayVN = (ms = Date.now()) => new Date(ms + 7 * 36e5).toISOString().slice(0, 10)
export const gioVN = iso => new Date(Date.parse(iso) + 7 * 36e5).toISOString().slice(11, 16)

export const soNgayThang = ngay => { const [y, m] = ngay.split('-').map(Number); return new Date(y, m, 0).getDate() }

// Các lần nhập của từng nguyên liệu, kèm giá đang dùng.
// Thứ tự: giá bạn ghi cho lần đó → giá thật gần nhất bạn từng ghi cho nguyên liệu này (nhắc xem lại) → giá POS → chưa có giá
export function lanNhap(phieuNhap, gia) {
  const theo = new Map()
  const xep = [...phieuNhap].sort((a, b) => a.ngay.localeCompare(b.ngay) || a.ma.localeCompare(b.ma))
  for (const p of xep) {
    const ds = theo.get(p.ma_nl) || theo.set(p.ma_nl, []).get(p.ma_nl)
    const cuaBan = gia[p.ma], truoc = [...ds].reverse().find(x => x.nguon === 'ban' || x.nguon === 'nhac')
    const [dung, nguon] = cuaBan != null ? [Number(cuaBan), 'ban'] : truoc ? [truoc.dung, 'nhac'] : p.gia != null ? [Number(p.gia), 'pos'] : [null, 'thieu']
    ds.push({ ...p, dung, nguon })
  }
  return theo
}

// Giá bình quân theo lượng nhập; chưa lần nào có giá → null (KHÔNG coi là 0)
export function giaBinhQuan(ds = []) {
  const co = ds.filter(x => x.dung != null && x.so_luong > 0), q = tong(co, x => x.so_luong)
  return q > 0 ? tong(co, x => x.so_luong * x.dung) / q : null
}

export function bangGia(so, gia) {
  const lan = lanNhap(so.phieuNhap, gia), bq = new Map()
  for (const n of so.nguyenLieu) bq.set(n.ma_nl, giaBinhQuan(lan.get(n.ma_nl)) ?? gia['nl:' + n.ma_nl] ?? null)      // chưa có lần nhập nào có giá: dùng giá chung bạn gõ
  return { lan, bq }
}

// Tiền nguyên liệu cho 1 phần món làm sẵn = tổng nguyên liệu các mẻ ÷ tổng số phần ra. Thiếu giá một thứ → null.
export function vonMonLamSan(phaChe, bq) {
  const me = new Map()                                                    // phiếu × món: so_ra lặp ở mọi dòng → chỉ lấy một lần
  for (const d of phaChe) {
    if (d.mon_id == null) continue
    const k = d.so_phieu + '|' + d.mon_id
    const m = me.get(k) || me.set(k, { mon: d.mon_id, ra: Number(d.so_ra) || 0, dong: [] }).get(k)
    m.dong.push(d)
  }
  const theoMon = new Map()
  for (const m of me.values()) { const t = theoMon.get(m.mon) || theoMon.set(m.mon, { ra: 0, dong: [] }).get(m.mon); t.ra += m.ra; t.dong.push(...m.dong) }
  const nho = new Map()
  const tinh = (id, dang = new Set()) => {
    if (nho.has(id)) return nho.get(id)
    const t = theoMon.get(id)
    if (!t || !(t.ra > 0) || dang.has(id)) return null
    const sau = new Set(dang).add(id)
    let von = 0
    for (const d of t.dong) {
      const g = d.ma_nl != null ? bq.get(d.ma_nl) ?? null : tinh(d.tp_mon_id, sau)
      if (g == null) { von = null; break }
      von += d.luong * g
    }
    const r = von == null ? null : von / t.ra
    nho.set(id, r)
    return r
  }
  // Vì sao một món chưa tính được: nguyên liệu nào thiếu giá (dò cả món làm sẵn nằm trong món), hay chưa có phiếu nào ghi số phần làm ra
  const viSao = (id, nl = new Set(), mon = new Set(), qua = new Set()) => {
    if (qua.has(id)) return { nl, mon }
    qua.add(id)
    const t = theoMon.get(id)
    if (!t || !(t.ra > 0)) { mon.add(id); return { nl, mon } }
    for (const d of t.dong) if (d.ma_nl == null) viSao(d.tp_mon_id, nl, mon, qua); else if (bq.get(d.ma_nl) == null) nl.add(d.ma_nl)
    return { nl, mon }
  }
  return { von: new Map([...theoMon.keys()].map(id => [id, tinh(id)])), lamSan: new Set(theoMon.keys()), viSao }
}

export const LOAI = { ban: 'Pha tại quầy', lam_san: 'Món làm sẵn đã bán', hao_hut: 'Hao hụt, hỏng, làm lại', kiem_ke: 'Kiểm kê lệch' }

// Đổi tiền nhà từ tháng này thì các tháng trước giữ số cũ
export function coDinhCua(coDinh, thang) {
  const k = Object.keys(coDinh).sort()
  return coDinh[k.filter(x => x <= thang).at(-1) ?? k[0]] || []
}

// Báo cáo một khoảng ngày (một ngày hoặc cả tháng)
export function baoCao(so, { gia = {}, coDinh = {}, tuNgay = '' }, tu, den, homNay = den) {
  if (tu < tuNgay) tu = tuNgay                                             // trước ngày bán thật: không tính (đơn thử)
  const { lan, bq } = bangGia(so, gia), ls = vonMonLamSan(so.phaChe, bq)
  const dt = trong(so.doanhThu, tu, den), goi = trong(so.goi, tu, den), vi = trong(so.vi, tu, den)
  const ban = trong(so.ban, tu, den), hao = trong(so.tieuHao, tu, den)

  // ── Doanh thu: tiền bán, bỏ tiền gói bán trước, cộng phần gói đã giao, cộng gói khách bỏ dở không hoàn (chủ quán chốt 27.12, CM13 = A:
  //    tính vào ngày kết thúc gói), trừ hoàn khách. Gói trả lại tiền (tra_lai) không phải doanh thu.
  const banHang = tong(dt, d => d.doanh_thu) - tong(dt, d => d.tien_goi)
  const goiGiao = tong(goi.filter(g => g.loai === 'giao'), g => g.gia_tri), hoan = tong(dt, d => d.hoan)
  const goiBo = tong(goi.filter(g => g.loai === 'het_quyen'), g => g.gia_tri)
  const doanhThu = banHang + goiGiao + goiBo - hoan

  // ── Nguyên liệu: pha tại quầy + hao hụt + kiểm kê theo lượng dùng; món làm sẵn theo số phần ĐÃ BÁN
  const nl = { ban: 0, lam_san: 0, hao_hut: 0, kiem_ke: 0 }, thieu = new Set()
  for (const h of hao) {
    if (!(h.loai in nl)) continue                                          // pha_che tính lúc bán; xuat_chi_mai không phải của quán
    const g = bq.get(h.ma_nl)
    if (g == null) thieu.add(h.ma_nl); else nl[h.loai] += h.luong * g
  }
  const monThieu = new Set()
  const mon = new Map()
  for (const b of ban) {
    if (!(b.mon_id > 0)) continue                                          // dòng bán gói / thẻ hạng không phải món
    const m = mon.get(b.mon_id) || mon.set(b.mon_id, { mon_id: b.mon_id, ten: b.mon, so: 0, tien: 0, lamSan: ls.lamSan.has(b.mon_id) }).get(b.mon_id)
    m.so += b.so_ly; m.tien += b.doanh_thu
    if (m.lamSan) { const v = ls.von.get(b.mon_id); if (v == null) monThieu.add(b.mon_id); else nl.lam_san += b.so_ly * v }
  }
  // Món làm sẵn bỏ đi (hỏng, hết hạn, làm lại…) và kiểm kê thiếu trong tủ: nấu ra mà không bán được nên phải tính tiền riêng
  for (const b of trong(so.monBo, tu, den)) { const v = ls.von.get(b.mon_id); if (v == null) monThieu.add(b.mon_id); else nl[b.loai === 'kiem_ke' ? 'kiem_ke' : 'hao_hut'] += b.so_phan * v }
  const chuaTinh = new Map(), tenMon = id => [...so.ban, ...so.monBo, ...so.phaChe].find(x => x.mon_id === id)?.mon || 'Món số ' + id
  for (const id of monThieu) { const v = ls.viSao(id); v.nl.forEach(x => thieu.add(x)); v.mon.forEach(x => chuaTinh.set(x, tenMon(x))) }
  // Món bán ra mà POS không có công thức, cũng chưa có phiếu pha chế: chi phí của món đó đang bằng 0
  const coCT = new Set(so.congThuc.map(c => c.mon_id))
  if (coCT.size) for (const m of mon.values()) if (!m.lamSan && !coCT.has(m.mon_id)) chuaTinh.set(m.mon_id, m.ten)
  const nguyenLieu = nl.ban + nl.lam_san + nl.hao_hut + nl.kiem_ke
  const giaoHang = tong(dt, d => d.phi_giao_that) + tong(dt, d => d.phi_huy_giao)

  // ── Chi phí cố định: chia đều theo ngày, chỉ tính từ ngày bắt đầu lấy số tới hôm nay (cộng từng ngày = cả tháng)
  const hetNgay = den < homNay ? den : homNay
  let coDinhKy = 0
  for (let n = tu; n <= hetNgay; n = congNgay(n, 1)) coDinhKy += tong(coDinhCua(coDinh, n.slice(0, 7)), c => c.thang) / soNgayThang(n)

  const chiPhi = nguyenLieu + giaoHang + coDinhKy
  return {
    doanhThu, chiPhi, conLai: doanhThu - chiPhi,
    chiTietThu: {
      banHang, goiGiao, goiBo, hoan, soDon: tong(dt, d => d.so_don) - tong(dt, d => d.don_huy),
      cach: { tien_mat: tong(dt, d => d.tien_mat), chuyen_khoan: tong(dt, d => d.chuyen_khoan), tru_tai_khoan: tong(dt, d => d.tru_tai_khoan), san: tong(dt, d => d.san) },
      ho: [1, 2].map(h => ({ ho: h, tien: tong(dt.filter(d => d.ho === h), d => d.doanh_thu - d.tien_goi - d.hoan) + tong(goi.filter(g => g.ho === h && (g.loai === 'giao' || g.loai === 'het_quyen')), g => g.gia_tri) })).filter(x => x.tien),
    },
    chiTietChi: { nguyenLieu, nl, giaoHang, coDinh: coDinhKy },
    khach: { nap: tong(vi, v => v.vao_that), tieu: tong(vi, v => v.ra_that) },
    thieuGia: [...thieu], chuaTinh: [...chuaTinh].map(([id, ten]) => ({ id, ten })), mon: [...mon.values()].sort((a, b) => b.tien - a.tien), bq, lan, vonLamSan: ls.von,
  }
}

export function congNgay(iso, n) {
  const [y, m, d] = iso.split('-').map(Number), t = new Date(y, m - 1, d + n)
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}

// Tiền khách trả trước mà quán đang giữ, tính tới hết ngày `den`. Có số POS chụp (/giu-khach) thì lấy lần chụp MỚI NHẤT, đúng từng đồng với Sổ sách POS,
// rồi trừ lùi phần thay đổi của các ngày sau `den` (không dùng dòng chụp của ngày cũ: nó là số lúc bấm, không phải cuối ngày). Chưa có số chụp thì cộng từ ngày đầu.
export function dangGiu(so, den) {
  const g = [...so.giuKhach].sort((a, b) => a.ngay.localeCompare(b.ngay)).at(-1)
  const doi = d => g ? (d.ngay > den && d.ngay <= g.ngay ? -1 : d.ngay > g.ngay && d.ngay <= den ? 1 : 0) : d.ngay <= den ? 1 : 0
  // Ví và thẻ quà đi chung: tiền bán thẻ nằm trong vao_that từ ngày bán. Chỉ ngày của lần chụp mới tách được hai phần, ngày khác thì gộp vào trongVi.
  const tach = !!g && den >= g.ngay, theQua = tach ? g.gift_chua_nhap : 0
  const trongVi = (g ? g.tien_nap + g.gift_chua_nhap : 0) - theQua + tong(so.vi, v => doi(v) * (v.vao_that - v.ra_that))
  const goiConLai = (g?.goi_chua_lay || 0) + tong(so.doanhThu, d => doi(d) * d.tien_goi) - tong(so.goi, x => doi(x) * x.gia_tri)
  return { trongVi, theQua, goiConLai, tach, tong: trongVi + theQua + goiConLai }
}

// Hàng quán xuất sang Chi Mai so với phần đã nhập vào Lab. daNhan = { [ma]: lượng đã nhập (đơn vị lưu) }. con > 0: chờ nhập; con < 0: quán giảm hoặc huỷ phiếu
// sau khi Lab đã nhập → phải trừ lại Lab. Phiếu bị huỷ hẳn thì dòng không còn, đọc ngày và nguyên liệu từ ma (th:<ngày>:<hộ>:<nguyên liệu>:<loại>).
export function hangCho(so, daNhan = {}) {
  const co = so.tieuHao.filter(h => h.loai === 'xuat_chi_mai'), ma = new Set(co.map(h => h.ma))
  const mat = Object.keys(daNhan).filter(m => !ma.has(m)).map(m => { const p = m.split(':'); return { ma: m, ngay: p[1], ma_nl: Number(p[3]), luong: 0 } })
  return [...co, ...mat].map(h => ({ ma: h.ma, ma_nl: h.ma_nl, ngay: h.ngay, con: h.luong - (Number(daNhan[h.ma]) || 0) })).filter(h => Math.abs(h.con) > 1e-9)
}

// Phép tự kiểm của hợp đồng: Σ món − giảm − giảm sàn + ship = doanh thu, từng ngày × hộ. Trả các ngày lệch.
export function ngayLech(so) {
  const mon = new Map()
  for (const b of so.ban) { const k = b.ngay + '|' + b.ho; mon.set(k, (mon.get(k) || 0) + b.doanh_thu) }
  return so.doanhThu.map(d => ({ ngay: d.ngay, ho: d.ho, lech: Math.round((mon.get(d.ngay + '|' + d.ho) || 0) - d.giam - (d.giam_san || 0) + d.phi_ship - d.doanh_thu) })).filter(x => x.lech)
}

// Kho nguyên liệu trong kỳ: đầu kỳ còn, nhập thêm, dùng vào việc gì, cuối kỳ còn. Nhập − tiêu hao từ phiếu đầu tiên = tồn POS (hợp đồng, mục Số khớp POS),
// nên so.phieuNhap và so.tieuHao phải có từ phiếu ĐẦU TIÊN, không cắt theo ngày bắt đầu bán.
export const DUNG = { ban: 'Pha tại quầy', pha_che: 'Nấu món làm sẵn', hao_hut: 'Hao hụt, hỏng, làm lại', kiem_ke: 'Kiểm kê lệch' }
export function khoTrongKy(so, tu, den) {
  const m = new Map(), o = id => m.get(id) || m.set(id, { ma_nl: id, dau: 0, nhap: 0, ban: 0, pha_che: 0, hao_hut: 0, kiem_ke: 0, xuat_chi_mai: 0 }).get(id)
  for (const p of so.phieuNhap) if (p.ngay <= den) o(p.ma_nl)[p.ngay < tu ? 'dau' : 'nhap'] += p.so_luong
  for (const h of so.tieuHao) if (h.ngay <= den) { const x = o(h.ma_nl); if (h.ngay < tu) x.dau -= h.luong; else if (h.loai in x) x[h.loai] += h.luong }
  return [...m.values()].map(x => { const dung = x.ban + x.pha_che + x.hao_hut + x.kiem_ke; return { ...x, dung, con: x.dau + x.nhap - dung - x.xuat_chi_mai } })
}
// Một nguyên liệu: từng ngày trong khoảng dùng bao nhiêu (không kể xuất sang Chi Mai), ngày mới trước
export function dungTungNgay(so, ma_nl, tu, den) {
  const m = new Map()
  for (const h of trong(so.tieuHao, tu, den)) if (h.ma_nl === ma_nl && h.loai in DUNG) m.set(h.ngay, (m.get(h.ngay) || 0) + h.luong)
  return [...m].map(([ngay, luong]) => ({ ngay, luong })).sort((a, b) => b.ngay.localeCompare(a.ngay))
}
