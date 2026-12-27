// ============================================
// TỨ QUÝ ĐƯỜNG · TIỀN MẶT và TIỀN TRONG TÀI KHOẢN — chỉ tính, không đọc / ghi gì.
// Ba "nơi" giữ tiền, cùng một cách tính và đối soát: 0 = tiền mặt của quán (gộp hai két), 1 / 2 = tài khoản ngân hàng của hộ đó.
// so.tien : cửa /tien của POS: { ngay, ho, cach: 'tien_mat' | 'chuyen_khoan', ban, thu_no, nap, tra_ra, rong } — tiền KHÁCH đưa vào / trả lại khách
// tk.moc  : các lần đối soát (số THẬT đếm được / xem ở app ngân hàng): [{ id, ho: nơi, ngay, luc, so_du, da_vao, chenh }]; da_vao = tiền khách đã vào ngày đó tính tới lúc đối soát
// tk.ghi  : tiền chủ quán tự ghi, không bắt buộc: [{ id, ho: nơi, ngay, luc, chieu: 'di' | 'vao', so, viec, ghi_chu, sang }]. CHỈ để khớp tiền, không vào chi phí.
//           sang = nơi nhận khi chuyển giữa hai nơi (nộp tiền mặt vào tài khoản) → một khoản, bớt bên này, thêm bên kia.
//           luc = giờ có hiệu lực (ISO); cùng ngày với lần đối soát thì chỉ khoản có luc SAU lần đó mới đổi số
// ============================================
const tong = (ds, f) => ds.reduce((s, x) => s + (Number(f(x)) || 0), 0)
const COT = ['ban', 'thu_no', 'nap', 'tra_ra', 'rong']
const gop = ds => Object.fromEntries(COT.map(c => [c, tong(ds, d => d[c])]))
const cua = noi => noi === 0 ? d => d.cach === 'tien_mat' : d => d.cach === 'chuyen_khoan' && d.ho === noi
const theoLuc = (a, b) => a.ngay.localeCompare(b.ngay) || a.luc.localeCompare(b.luc)
export const truocMot = luc => new Date(new Date(luc).getTime() - 1).toISOString()
export const mocGanNhat = (moc, noi, den) => moc.filter(x => x.ho === noi && x.ngay <= den).sort(theoLuc).at(-1) || null

// Một khoản làm tiền ở các nơi `ds` tăng (+), giảm (−) hay không đổi (chuyển qua lại trong cùng nhóm)
export const huong = (g, ds) => (ds.includes(g.ho) ? (g.chieu === 'di' ? -1 : 1) : 0) + (g.sang != null && ds.includes(g.sang) ? 1 : 0)

// Tiền phải có ở một nơi tới hết ngày `den` = số thật lần đối soát gần nhất + tiền khách vào từ lúc đó + khoản bạn ghi. Chưa đối soát lần nào → null.
export function soDu(so, tk, noi, den) {
  const m = mocGanNhat(tk.moc, noi, den)
  if (!m) return null
  const khach = tong(so.tien.filter(d => cua(noi)(d) && d.ngay >= m.ngay && d.ngay <= den), d => d.rong) - (m.da_vao || 0)
  const ghi = tk.ghi.filter(g => g.ngay <= den && (g.ngay > m.ngay || (g.ngay === m.ngay && g.luc > m.luc)))
  const di = tong(ghi.filter(g => huong(g, [noi]) < 0), g => g.so), vao = tong(ghi.filter(g => huong(g, [noi]) > 0), g => g.so)
  return { so_du: m.so_du + khach + vao - di, moc: m, khach, di, vao }
}

export function soTien(so, tk, dsNoi, tu, den) {
  const trong = d => d.ngay >= tu && d.ngay <= den
  const ds = so.tien.filter(d => trong(d) && dsNoi.some(n => cua(n)(d)))
  const ghi = tk.ghi.filter(g => trong(g) && (dsNoi.includes(g.ho) || dsNoi.includes(g.sang))).sort((a, b) => theoLuc(b, a))
  const noi = dsNoi.map(n => ({ ho: n, du: soDu(so, tk, n, den) }))
  const doi = tk.moc.filter(m => trong(m) && dsNoi.includes(m.ho)).sort((a, b) => theoLuc(b, a))
  const di = g => huong(g, dsNoi) < 0 ? g.so : 0
  return {
    ...gop(ds), noi, tongDu: noi.every(h => h.du) ? tong(noi, h => h.du.so_du) : null,
    ghi, di: tong(ghi, di), vaoThem: tong(ghi.filter(g => huong(g, dsNoi) > 0), g => g.so), doiSoat: doi,
    tungNgay: [...new Set([...ds, ...ghi, ...doi].map(d => d.ngay))].sort().map(n => ({
      ngay: n, thu: dsNoi.map(h => tong(ds.filter(d => d.ngay === n && cua(h)(d)), d => d.rong)), di: tong(ghi.filter(g => g.ngay === n), di), doi: doi.find(m => m.ngay === n) || null })),
  }
}

// Các việc để chọn sẵn. "Nộp tiền mặt" nhìn từ két hay từ tài khoản đều ra CÙNG một khoản.
const NOP = { 'Nộp vào TK Tứ Quý Đường': 1, 'Nộp vào TK Sami 15': 2 }
export const VIEC = {
  tm: { di: ['Nhập hàng', ...Object.keys(NOP), 'Lương', 'Rút dùng riêng', 'Khác'], vao: ['Thêm tiền lẻ', 'Khác'] },
  tk: { di: ['Nhập hàng', 'Tiền nhà', 'Lương', 'Điện nước', 'Rút dùng riêng', 'Khác'], vao: ['Nộp tiền mặt', 'Kênh giao đồ ăn chuyển về', 'Khác'] },
}
export function khoan(noi, chieu, viec) {
  if (noi === 0 && chieu === 'di' && NOP[viec]) return { ho: 0, chieu, sang: NOP[viec], viec: 'Nộp tiền mặt' }
  if (noi !== 0 && chieu === 'vao' && viec === 'Nộp tiền mặt') return { ho: 0, chieu: 'di', sang: noi, viec }
  return { ho: noi, chieu, sang: null, viec }
}

// Tiền khách đưa vào một nơi trong một ngày
export const vaoNgay = (so, noi, ngay) => tong(so.tien.filter(d => cua(noi)(d) && d.ngay === ngay), d => d.rong)
// Bỏ mốc và khoản của chính lần đang lưu (lưu rồi mà mất mạng, bấm lại): tính như chưa có
export const boLan = (tk, [idMoc, idGhi]) => ({ ...tk, moc: tk.moc.filter(m => m.id !== idMoc), ghi: tk.ghi.filter(g => g.id !== idGhi) })

// Một lần đối soát: số thật so với số máy tính. chenh null = lần đầu. `viec` có thì phần thiếu / thừa được ghi luôn thành một khoản (để nhớ tiền đi đâu),
// khoản đó nằm TRƯỚC mốc nên không trừ hai lần.
export function doiSoat(so, tk, noi, ngay, soThat, luc, viec = '') {
  const cu = soDu(so, tk, noi, ngay), chenh = cu ? soThat - cu.so_du : null
  return {
    moc: { ho: noi, ngay, luc, so_du: soThat, da_vao: vaoNgay(so, noi, ngay), chenh },
    ghi: chenh && VIEC[noi === 0 ? 'tm' : 'tk'][chenh < 0 ? 'di' : 'vao'].includes(viec) ? { ...khoan(noi, chenh < 0 ? 'di' : 'vao', viec), ngay, luc: truocMot(luc), so: Math.abs(chenh), ghi_chu: 'Ghi lúc đối soát' } : null,
  }
}

// Giờ có hiệu lực của một khoản ghi tay. Hôm đó đã đối soát (ở nơi liên quan) thì theo lời chủ quán: cho = 0 là trước lần đầu, 1 là sau lần thứ nhất…, bỏ trống = sau lần cuối.
export const mocCungNgay = (moc, dsNoi, ngay) => moc.filter(m => m.ngay === ngay && dsNoi.includes(m.ho)).sort(theoLuc)
export function gioGhi(moc, dsNoi, ngay, homNay, cho, bayGio) {
  const ms = mocCungNgay(moc, dsNoi, ngay), i = cho ?? ms.length, sau = m => new Date(new Date(m.luc).getTime() + 1).toISOString()
  if (ms.length && i === 0) return truocMot(ms[0].luc)
  if (i < ms.length) return sau(ms[i - 1])
  const nen = ngay === homNay ? bayGio : new Date(ngay + 'T12:00:00+07:00').toISOString()
  return ms.length && nen <= ms.at(-1).luc ? sau(ms.at(-1)) : nen
}
