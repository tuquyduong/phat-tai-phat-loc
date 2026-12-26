// ============================================
// TỨ QUÝ ĐƯỜNG · TIỀN MẶT và TIỀN TRONG TÀI KHOẢN — chỉ tính, không đọc / ghi gì.
// so.ket  : mỗi ngày một dòng, số do POS tính (Đối soát › Két): { ngay, dau_ngay, so_theo_so, so_dem, chenh, de_lai }  (chưa đếm / chưa có mốc = null)
// so.tien : { ngay, ho, cach: 'tien_mat' | 'chuyen_khoan', ban, nap, san_ve, tra_ra } — số dương, tra_ra là tiền trả lại khách
// tk.moc  : các lần đối soát (số dư THẬT xem ở app ngân hàng): [{ id, ho, ngay, luc, so_du, da_vao, chenh }]; da_vao = tiền khách đã vào ngày đó tính tới lúc đối soát
// tk.ghi  : tiền chủ quán tự ghi, không bắt buộc: [{ id, ho, ngay, luc, chieu: 'di' | 'vao', so, viec, ghi_chu }]. CHỈ để khớp tài khoản, không vào chi phí.
//           luc = giờ có hiệu lực (ISO); ghi cùng ngày với lần đối soát thì chỉ khoản có luc SAU lần đó mới đổi số dư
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

const theoLuc = (a, b) => a.ngay.localeCompare(b.ngay) || a.luc.localeCompare(b.luc)
export const mocGanNhat = (moc, ho, den) => moc.filter(x => x.ho === ho && x.ngay <= den).sort(theoLuc).at(-1) || null

// Số dư một tài khoản tới hết ngày `den` = số thật lần đối soát gần nhất + tiền khách vào từ lúc đó + khoản bạn ghi. Chưa đối soát lần nào → null.
export function soDu(so, tk, ho, den) {
  const m = mocGanNhat(tk.moc, ho, den)
  if (!m) return null
  const khach = tong(so.tien.filter(d => d.cach === 'chuyen_khoan' && d.ho === ho && d.ngay >= m.ngay && d.ngay <= den), rong) - (m.da_vao || 0)
  const ghi = tk.ghi.filter(g => g.ho === ho && g.ngay <= den && (g.ngay > m.ngay || (g.ngay === m.ngay && g.luc > m.luc)))
  const di = tong(ghi.filter(g => g.chieu === 'di'), g => g.so), vao = tong(ghi.filter(g => g.chieu === 'vao'), g => g.so)
  return { so_du: m.so_du + khach + vao - di, moc: m, khach, di, vao }
}

export function taiKhoan(so, tk, tu, den, dsHo = [1, 2]) {
  const ds = so.tien.filter(d => d.cach === 'chuyen_khoan' && d.ngay >= tu && d.ngay <= den)
  const ghi = tk.ghi.filter(g => g.ngay >= tu && g.ngay <= den).sort((a, b) => theoLuc(b, a))
  const ho = dsHo.map(h => ({ ho: h, ...gop(ds.filter(d => d.ho === h)), du: soDu(so, tk, h, den) }))
  const ngay = [...new Set(ds.map(d => d.ngay))].sort()
  return {
    ...gop(ds), ho, tongDu: ho.every(h => h.du) ? tong(ho, h => h.du.so_du) : null,
    ghi, di: tong(ghi.filter(g => g.chieu === 'di'), g => g.so), vaoThem: tong(ghi.filter(g => g.chieu === 'vao'), g => g.so),
    doiSoat: tk.moc.filter(m => m.ngay >= tu && m.ngay <= den).sort((a, b) => theoLuc(b, a)),
    tungNgay: ngay.map(n => ({ ngay: n, ho: dsHo.map(h => tong(ds.filter(d => d.ngay === n && d.ho === h), rong)) })),
  }
}

// Một lần đối soát: số thật so với số máy tính. chenh null = lần đầu. `viec` có thì phần thiếu / thừa được ghi luôn thành một khoản (để nhớ tiền đi đâu),
// khoản đó nằm TRƯỚC mốc nên không trừ hai lần.
export function doiSoat(so, tk, ho, ngay, soThat, luc, viec = '') {
  const cu = soDu(so, tk, ho, ngay), chenh = cu ? soThat - cu.so_du : null
  const daVao = tong(so.tien.filter(d => d.cach === 'chuyen_khoan' && d.ho === ho && d.ngay === ngay), rong)
  return {
    moc: { ho, ngay, luc, so_du: soThat, da_vao: daVao, chenh },
    ghi: viec && chenh ? { ho, ngay, luc: truocMot(luc), chieu: chenh < 0 ? 'di' : 'vao', so: Math.abs(chenh), viec, ghi_chu: 'Ghi lúc đối soát' } : null,
  }
}
export const truocMot = luc => new Date(new Date(luc).getTime() - 1).toISOString()
