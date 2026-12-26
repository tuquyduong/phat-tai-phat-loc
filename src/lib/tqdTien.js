// ============================================
// TỨ QUÝ ĐƯỜNG · TIỀN MẶT và TIỀN TRONG TÀI KHOẢN — chỉ tính, không đọc / ghi gì.
// so.ket  : mỗi ngày một dòng, số do POS tính (Đối soát › Két): { ngay, dau_ngay, so_theo_so, so_dem, chenh, de_lai }  (chưa đếm / chưa có mốc = null)
// so.tien : { ngay, ho, cach: 'tien_mat' | 'chuyen_khoan', ban, nap, san_ve, tra_ra } — số dương, tra_ra là tiền trả lại khách
// moc     : số dư THẬT bạn ghi từ app ngân hàng: [{ ho, ngay, so_du, da_vao }]; da_vao = tiền đã vào ngày đó tính tới lúc ghi
// ============================================
const tong = (ds, f) => ds.reduce((s, x) => s + (Number(f(x)) || 0), 0)
export const rong = d => (d.ban || 0) + (d.nap || 0) + (d.san_ve || 0) - (d.tra_ra || 0)
const gop = ds => ({ ban: tong(ds, d => d.ban), nap: tong(ds, d => d.nap), san_ve: tong(ds, d => d.san_ve), tra_ra: tong(ds, d => d.tra_ra), rong: tong(ds, rong) })

// Tiền mặt của một khoảng ngày + tình trạng két ở ngày cuối cùng có số
export function tienMat(so, tu, den) {
  const ds = so.tien.filter(d => d.cach === 'tien_mat' && d.ngay >= tu && d.ngay <= den)
  const ket = so.ket.filter(k => k.ngay >= tu && k.ngay <= den).sort((a, b) => a.ngay.localeCompare(b.ngay))
  const k = ket.at(-1) || null, dem = ket.filter(x => x.so_dem != null)
  return {
    ...gop(ds), ket: k,
    trongKet: !k ? null : k.so_dem != null ? k.de_lai ?? k.so_dem : k.so_theo_so,      // đã đếm: số để lại; chưa đếm: số theo sổ
    layRa: tong(dem, x => x.so_dem - (x.de_lai ?? x.so_dem)),
    lech: tong(dem, x => x.chenh), soNgayLech: dem.filter(x => x.chenh).length, chuaDem: ket.filter(x => x.so_dem == null).map(x => x.ngay),
    tungNgay: ket.map(x => ({ ngay: x.ngay, rong: tong(ds.filter(d => d.ngay === x.ngay), rong), layRa: x.so_dem == null ? null : x.so_dem - (x.de_lai ?? x.so_dem), chenh: x.so_dem == null ? null : x.chenh })),
  }
}

// Số dư một tài khoản tới hết ngày `den` = số thật ghi gần nhất + tiền vào từ lúc đó − tiền trả khách. Chưa ghi lần nào → null.
export function soDu(so, moc, ho, den) {
  const m = moc.filter(x => x.ho === ho && x.ngay <= den).at(-1)
  if (!m) return null
  const sau = so.tien.filter(d => d.cach === 'chuyen_khoan' && d.ho === ho && d.ngay >= m.ngay && d.ngay <= den)
  return { so_du: m.so_du + tong(sau, rong) - (m.da_vao || 0), moc: m }
}

export function taiKhoan(so, moc, tu, den, dsHo = [1, 2]) {
  const ds = so.tien.filter(d => d.cach === 'chuyen_khoan' && d.ngay >= tu && d.ngay <= den)
  const ho = dsHo.map(h => ({ ho: h, ...gop(ds.filter(d => d.ho === h)), du: soDu(so, moc, h, den) }))
  const ngay = [...new Set(ds.map(d => d.ngay))].sort()
  return {
    ...gop(ds), ho, tongDu: ho.every(h => h.du) ? tong(ho, h => h.du.so_du) : null,
    tungNgay: ngay.map(n => ({ ngay: n, ho: dsHo.map(h => tong(ds.filter(d => d.ngay === n && d.ho === h), rong)) })),
  }
}

// Ghi số dư thật: trả mốc mới + phần chênh so với sổ (âm = bạn đã chuyển tiền đi, dương = có tiền khác vào)
export function ghiSoDu(so, moc, ho, homNay, soThat) {
  const cu = soDu(so, moc, ho, homNay)
  const daVao = tong(so.tien.filter(d => d.cach === 'chuyen_khoan' && d.ho === ho && d.ngay === homNay), rong)
  const moi = { ho, ngay: homNay, so_du: soThat, da_vao: daVao }
  return { moc: [...moc.filter(x => !(x.ho === ho && x.ngay === homNay)), moi], chenh: cu ? soThat - cu.so_du : null }
}
