// Tứ Quý Đường · Báo cáo — xem từng ngày hoặc cả tháng: doanh thu − chi phí = còn lại, và tiền khách đang nạp.
// Màn chỉ HIỆN. Mọi phép tính ở lib/tqd.js; đọc / ghi dữ liệu ở lib/tqdNguon.js.
import { useState, useEffect, useMemo, useCallback } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useToast } from '../components/Toast'
import { getTodayString } from '../lib/helpers'
import { baoCao, dangGiu, hangCho, congNgay, soNgayThang, donViHien, LOAI } from '../lib/tqd'
import { tienMat, taiKhoan, ghiSoDu } from '../lib/tqdTien'
import * as nguon from '../lib/tqdNguon'

const nhom = n => String(Math.abs(Math.round(n || 0))).replace(/\B(?=(\d{3})+$)/g, '.')
const tien = n => (Math.round(n || 0) < 0 ? '−' : '') + nhom(n) + 'đ'
const tru = n => Math.round(n || 0) === 0 ? '0đ' : n > 0 ? '− ' + nhom(n) + 'đ' : '+ ' + nhom(n) + 'đ'
const so1 = n => (Math.round(n * 100) / 100).toLocaleString('vi-VN')
const THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy']
const ngayGon = n => n.slice(8) + '/' + n.slice(5, 7)
const thuCua = n => THU[new Date(n + 'T00:00:00').getDay()]
const TEN_HO = { 1: 'Tứ Quý Đường', 2: 'Sami 15' }

// ── Mảnh ghép dùng chung trong màn ──
function Dong({ ten, phu, so, phuSo, onClick, dam, mau = '' }) {
  const T = onClick ? 'button' : 'div'
  return (
    <T onClick={onClick} className={`w-full flex items-center gap-3 py-2.5 text-left border-t ${dam ? 'border-gray-300' : 'border-gray-100 first:border-t-0'} ${onClick ? 'active:bg-gray-50' : ''}`}>
      <span className={`flex-1 min-w-0 text-sm ${dam ? 'font-bold text-gray-800' : 'text-gray-700'}`}>{ten}{phu && <span className="block text-xs text-gray-500 font-normal leading-snug">{phu}</span>}</span>
      <span className={`text-right whitespace-nowrap text-sm font-bold tabular-nums ${mau || 'text-gray-800'}`}>{so}{phuSo && <span className="block text-xs text-gray-500 font-normal">{phuSo}</span>}</span>
      {onClick && <ChevronRight size={16} className="text-gray-300 flex-none -ml-1" />}
    </T>
  )
}
const The = ({ children, className = '' }) => <div className={`bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-1.5 mb-3 ${className}`}>{children}</div>
const TieuDe = ({ children, phai }) => <div className="flex justify-between items-center px-1 pt-2 pb-1.5"><h3 className="text-sm font-bold text-gray-600">{children}</h3>{phai}</div>
const NutXanh = p => <button {...p} className="w-full mt-3 min-h-[48px] rounded-xl bg-green-600 text-white font-bold text-[15px] active:bg-green-700 disabled:bg-green-300" />

function Tam({ ten, onClose, children }) {
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = '' } }, [])
  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-label={ten}>
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 bg-white rounded-t-2xl max-w-lg mx-auto flex flex-col" style={{ maxHeight: '84vh', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="flex items-center gap-2 pl-4 pr-2 py-1.5 border-b border-gray-100">
          <b className="flex-1 text-base text-gray-800">{ten}</b>
          <button onClick={onClose} aria-label="Đóng" className="w-11 h-11 flex items-center justify-center text-gray-400"><X size={20} /></button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-4 pt-1 pb-5">{children}</div>
      </div>
    </div>
  )
}

const O = ({ value, onChange, duoi, nhan, placeholder }) => (
  <label className="flex items-center border border-gray-300 focus-within:border-green-600 rounded-lg px-2 h-11 bg-white">
    <input inputMode="numeric" aria-label={nhan} placeholder={placeholder} value={value} onChange={e => { const r = e.target.value.replace(/\D/g, ''); onChange(r ? nhom(+r) : '') }}
      className="w-full min-w-0 text-right text-base font-bold tabular-nums outline-none bg-transparent" />
    <span className="text-xs text-gray-500 pl-1 whitespace-nowrap">{duoi}</span>
  </label>
)

// ── Giá các lần nhập của một nguyên liệu ──
function GiaNhap({ n, lan, bq, luu }) {
  const [dv, he] = donViHien(n.don_vi_luu)
  const [o, setO] = useState(() => Object.fromEntries(lan.map(x => [x.ma, x.dung == null ? '' : nhom(x.dung * he)])))
  const NGUON = { ban: ['giá của bạn', 'bg-green-100 text-green-800'], nhac: ['giá lần trước của bạn, xem lại', 'bg-amber-100 text-amber-800'], thieu: ['chưa có giá', 'bg-red-100 text-red-700'] }
  return (
    <>
      <p className="text-xs text-gray-500 pt-2 pb-1">Giá đang tính: <b className="text-gray-800">{bq == null ? 'chưa có' : `${tien(bq * he)}/${dv}`}</b> (bình quân các lần nhập)</p>
      {[...lan].reverse().map(x => (
        <div key={x.ma} className="grid grid-cols-[1fr_150px] gap-2 items-center py-2.5 border-t border-gray-100">
          <div className="text-sm font-semibold text-gray-800">{ngayGon(x.ngay)} · {so1(x.so_luong / he)} {dv}
            <span className="block text-xs text-gray-500 font-normal">{x.gia == null ? 'POS không ghi giá' : 'Giá POS ' + tien(x.gia * he)}</span>
            {NGUON[x.nguon] && <span className={`inline-block mt-0.5 rounded px-1.5 text-[11px] font-semibold ${NGUON[x.nguon][1]}`}>{NGUON[x.nguon][0]}</span>}
          </div>
          <O value={o[x.ma]} onChange={v => setO(s => ({ ...s, [x.ma]: v }))} duoi={'/' + dv} nhan={'Giá lần nhập ' + ngayGon(x.ngay)} placeholder="Gõ giá" />
        </div>
      ))}
      <NutXanh onClick={() => luu(Object.fromEntries(lan.filter(x => o[x.ma] && (x.nguon !== 'pos' || o[x.ma] !== nhom(x.dung * he))).map(x => [x.ma, +o[x.ma].replace(/\./g, '') / he])))}>Lưu giá</NutXanh>
    </>
  )
}

function CoDinh({ ds, luu }) {
  const [o, setO] = useState(() => ds.map(c => ({ ten: c.ten, thang: c.thang ? nhom(c.thang) : '' })))
  const t = o.reduce((s, c) => s + (+c.thang.replace(/\./g, '') || 0), 0)
  return (
    <>
      <p className="text-xs text-gray-500 pt-2 pb-1">Ghi số mỗi tháng một lần. Máy chia đều cho từng ngày.</p>
      {o.map((c, i) => (
        <div key={c.ten} className="grid grid-cols-[1fr_170px] gap-2 items-center py-2 border-t border-gray-100 text-sm text-gray-700">
          {c.ten}<O value={c.thang} onChange={v => setO(s => s.map((x, j) => j === i ? { ...x, thang: v } : x))} duoi="/tháng" nhan={c.ten} placeholder="0" />
        </div>
      ))}
      <Dong ten="Cộng" dam so={tien(t) + '/tháng'} />
      <NutXanh onClick={() => luu(o.map(c => ({ ten: c.ten, thang: +c.thang.replace(/\./g, '') || 0 })))}>Lưu</NutXanh>
    </>
  )
}

function NhanHang({ h, n, lab, nhan }) {
  const [chon, setChon] = useState(h.goi_y || '')
  const [dv, he] = donViHien(n.don_vi_luu)
  return (
    <>
      <p className="text-xs text-gray-500 pt-2">Quán xuất sang ngày {ngayGon(h.ngay)}</p>
      <p className="text-xl font-extrabold text-gray-800">{n.ten} · {so1(h.con / he)} {dv}</p>
      <p className="text-xs text-gray-500 pt-3 pb-1">Nguyên liệu trong Lab</p>
      <select value={chon} onChange={e => setChon(e.target.value)} aria-label="Nguyên liệu trong Lab" className="w-full h-12 border border-gray-300 rounded-lg px-2 text-base bg-white">
        <option value="">Chọn nguyên liệu…</option>{lab.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}<option value="moi">+ Tạo mới “{n.ten}”</option>
      </select>
      <p className="text-xs text-gray-500 pt-1">{h.goi_y ? 'Máy chọn sẵn theo lần trước.' : 'Chọn một lần, lần sau máy tự nhớ.'}</p>
      <NutXanh disabled={!chon} onClick={() => nhan(h, chon)}>Nhập {so1(h.con / he)} {dv} vào Lab</NutXanh>
    </>
  )
}

// ── Tiền mặt trong két ──
function TienMat({ M, kieu, denGi }) {
  const k = M.ket
  if (!k) return <p className="text-sm text-gray-500 py-6 text-center">Chưa có số tiền mặt {denGi}.</p>
  const Vao = <>
    <Dong ten="Khách trả tiền mặt" so={'+ ' + tien(M.ban)} />
    {M.nap > 0 && <Dong ten="Khách nạp bằng tiền mặt" so={'+ ' + tien(M.nap)} />}
    {M.tra_ra > 0 && <Dong ten="Trả lại khách" so={tru(M.tra_ra)} />}
  </>
  if (kieu === 'thang') return <>
    {Vao}<Dong ten="Tiền mặt thu được" dam so={tien(M.rong)} />
    <Dong ten="Bạn đã lấy ra khỏi két" so={tien(M.layRa)} />
    <Dong ten="Đếm két bị lệch" phu={`${M.soNgayLech} ngày lệch`} so={M.lech ? (M.lech > 0 ? '+ ' : '− ') + nhom(M.lech) + 'đ' : 'Không lệch'} mau={M.lech < 0 ? 'text-red-600' : ''} />
    <TieuDe>Từng ngày</TieuDe>
    <div className="grid grid-cols-4 text-xs text-gray-500 py-1 text-right"><span className="text-left">Ngày</span><span>Thu</span><span>Lấy ra</span><span>Đếm két</span></div>
    {[...M.tungNgay].reverse().map(x => (
      <div key={x.ngay} className="grid grid-cols-4 items-center min-h-[38px] border-t border-gray-100 text-[13px] text-right tabular-nums text-gray-700">
        <span className="text-left">{ngayGon(x.ngay)}</span><span>{nhom(x.rong)}</span><span>{x.layRa == null ? '' : nhom(x.layRa)}</span>
        <b className={x.chenh == null ? 'text-amber-700 font-semibold' : x.chenh < 0 ? 'text-red-600' : 'text-green-700'}>{x.chenh == null ? 'chưa đếm' : x.chenh === 0 ? 'khớp' : (x.chenh > 0 ? '+' : '−') + nhom(x.chenh)}</b>
      </div>
    ))}
  </>
  return <>
    <Dong ten="Đầu ngày trong két có" so={k.dau_ngay == null ? 'chưa rõ' : tien(k.dau_ngay)} />
    {Vao}
    <Dong ten="Trong két phải có" dam so={k.so_theo_so == null ? 'chưa rõ' : tien(k.so_theo_so)} />
    {k.so_dem == null ? <p className="mt-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm px-3 py-2">Chưa đếm két {denGi}. Đếm ở POS xong, lấy số lại là thấy khớp hay lệch.</p> : <>
      <Dong ten="Đếm thật" phu={k.chenh === 0 ? 'Khớp với sổ' : k.chenh == null ? null : `${k.chenh < 0 ? 'Thiếu' : 'Thừa'} ${tien(Math.abs(k.chenh))} so với sổ`} so={tien(k.so_dem)} mau={k.chenh < 0 ? 'text-red-600' : ''} />
      <Dong ten="Bạn lấy ra" so={tru(M.layRa)} />
      <Dong ten="Để lại trong két" dam so={tien(k.de_lai)} />
    </>}
  </>
}

// ── Tiền trong tài khoản ngân hàng ──
function TaiKhoan({ T, kieu, homNayNe, denGi, luu }) {
  const [ho, setHo] = useState(null), [o, setO] = useState('')
  if (ho) return <>
    <p className="text-sm text-gray-700 pt-3 pb-2">Mở app ngân hàng của <b>{TEN_HO[ho]}</b>, xem số dư rồi gõ vào đây.</p>
    <O value={o} onChange={setO} duoi="đ" nhan={'Số dư thật ' + TEN_HO[ho]} placeholder="Số dư thật" />
    <NutXanh disabled={!o} onClick={() => luu(ho, +o.replace(/\./g, ''))}>Lưu số dư</NutXanh>
    <button onClick={() => { setHo(null); setO('') }} className="w-full min-h-[44px] text-sm text-gray-500">Quay lại</button>
  </>
  return <>
    <Dong ten="Khách trả chuyển khoản" so={'+ ' + tien(T.ban)} />
    {T.nap > 0 && <Dong ten="Khách nạp bằng chuyển khoản" so={'+ ' + tien(T.nap)} />}
    {T.san_ve > 0 && <Dong ten="Kênh giao đồ ăn chuyển về" so={'+ ' + tien(T.san_ve)} />}
    {T.tra_ra > 0 && <Dong ten="Chuyển trả khách" so={tru(T.tra_ra)} />}
    <Dong ten={'Vào tài khoản ' + denGi} dam so={tien(T.rong)} />
    <TieuDe>Số dư từng tài khoản</TieuDe>
    {T.ho.map(h => <Dong key={h.ho} ten={TEN_HO[h.ho]} phu={h.du ? `Số bạn ghi ngày ${ngayGon(h.du.moc.ngay)} + tiền khách chuyển từ đó` : 'Bấm để ghi số dư lần đầu'} so={h.du ? tien(h.du.so_du) : 'chưa ghi'} onClick={homNayNe ? () => { setHo(h.ho); setO('') } : null} />)}
    {T.tongDu != null && <Dong ten="Cộng" dam so={tien(T.tongDu)} />}
    <p className="text-xs text-gray-500 pt-2 leading-relaxed">POS chỉ biết tiền khách chuyển vào, không biết tiền bạn tự chuyển đi. Bạn vừa chuyển tiền đi thì bấm vào tài khoản đó, ghi lại số dư thật.</p>
    {kieu === 'thang' && <><TieuDe>Từng ngày</TieuDe>
      <div className="grid grid-cols-4 text-xs text-gray-500 py-1 text-right"><span className="text-left">Ngày</span><span>TQĐ</span><span>Sami 15</span><span>Cộng</span></div>
      {[...T.tungNgay].reverse().map(x => <div key={x.ngay} className="grid grid-cols-4 items-center min-h-[38px] border-t border-gray-100 text-[13px] text-right tabular-nums text-gray-700"><span className="text-left">{ngayGon(x.ngay)}</span>{x.ho.map((v, i) => <span key={i}>{nhom(v)}</span>)}<b>{nhom(x.ho.reduce((a, b) => a + b, 0))}</b></div>)}
    </>}
  </>
}

export default function TuQuyDuong({ onBack }) {
  const toast = useToast()
  const [dl, setDl] = useState(null)                              // { so, gia, coDinh, daNhan, lab, goiY, layLuc }
  const [loi, setLoi] = useState('')
  const [dangLay, setDangLay] = useState(false)
  const homNay = getTodayString()
  const [kieu, setKieu] = useState('ngay')                        // ngay | thang
  const [ngay, setNgay] = useState(homNay)
  const [mo, setMo] = useState(null)                              // tấm đang mở: { loai, id }

  const doc = useCallback(() => nguon.taiSo().then(setDl).catch(e => setLoi(e.message)), [])
  useEffect(() => { doc() }, [doc])

  const lay = async () => {
    setDangLay(true); setLoi('')
    try { await nguon.laySo(); await doc(); toast.success('Đã lấy số mới nhất từ POS') }
    catch (e) { setLoi(e.message) }
    finally { setDangLay(false) }
  }

  const thang = ngay.slice(0, 7), dau = thang + '-01', cuoi = `${thang}-${String(soNgayThang(ngay)).padStart(2, '0')}`
  const [tu, den] = kieu === 'ngay' ? [ngay, ngay] : [dau, cuoi]
  const R = useMemo(() => dl && baoCao(dl.so, dl, tu, den, homNay), [dl, tu, den, homNay])
  const M = useMemo(() => dl && tienMat(dl.so, tu, den), [dl, tu, den])
  const T = useMemo(() => dl && taiKhoan(dl.so, dl.moc, tu, den), [dl, tu, den])
  const giu = useMemo(() => dl && dangGiu(dl.so, den < homNay ? den : homNay), [dl, den, homNay])
  const tungNgay = useMemo(() => {
    if (!dl || kieu !== 'thang') return []
    const ra = []
    for (let n = cuoi < homNay ? cuoi : homNay; n >= dau; n = congNgay(n, -1)) if (n >= dl.tuNgay) ra.push({ ngay: n, ...baoCao(dl.so, dl, n, n, homNay) })
    return ra
  }, [dl, kieu, dau, cuoi, homNay])

  const doi = buoc => {
    if (kieu === 'ngay') return setNgay(congNgay(ngay, buoc))
    const [y, m] = thang.split('-').map(Number), t = new Date(y, m - 1 + buoc, 1), k = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`
    setNgay(k === homNay.slice(0, 7) ? homNay : k + '-01')
  }
  const hetToi = kieu === 'ngay' ? ngay >= homNay : thang >= homNay.slice(0, 7)
  const hetLui = dl && (kieu === 'ngay' ? ngay <= dl.tuNgay : thang <= dl.tuNgay.slice(0, 7))

  const ghi = async (viec, xong) => {
    const truoc = R.conLai
    try { await viec(); const moi = await nguon.taiSo(); setDl(moi); setMo(null)
      const c = Math.round(baoCao(moi.so, moi, tu, den, homNay).conLai - truoc)
      toast.success(xong + (c ? ` Còn lại ${c < 0 ? 'giảm' : 'tăng'} ${nhom(c)}đ` : '')) } catch (e) { toast.error(e.message) }
  }

  const nl = id => dl.so.nguyenLieu.find(n => n.ma_nl === id)
  const cho = dl ? hangCho(dl.so, dl.daNhan) : []
  const canXem = !R ? [] : [
    ...R.thieuGia.map(id => ({ k: 'g' + id, bt: '🏷️', nen: 'bg-amber-100', ten: `${nl(id).ten} chưa có giá`, phu: 'Chi phí đang thiếu phần này', mo: { loai: 'gia', id } })),
    ...[...R.lan].filter(([, ds]) => ds.some(x => x.nguon === 'nhac')).map(([id]) => ({ k: 'n' + id, bt: '🔎', nen: 'bg-sky-100', ten: `Xem lại giá ${nl(id).ten}`, phu: 'Lần nhập mới đang dùng giá cũ của bạn', mo: { loai: 'gia', id } })),
    ...cho.map(h => ({ k: h.ma, bt: '📦', nen: 'bg-green-100', ten: `${nl(h.ma_nl).ten} chờ nhập vào Lab`, phu: `${so1(h.con / donViHien(nl(h.ma_nl).don_vi_luu)[1])} ${donViHien(nl(h.ma_nl).don_vi_luu)[0]} · quán xuất ngày ${ngayGon(h.ngay)}`, mo: { loai: 'nhan', id: h.ma } })),
  ]
  const dungNL = !R ? [] : (() => {
    const m = new Map(), them = (id, l) => m.set(id, (m.get(id) || 0) + l)
    dl.so.tieuHao.filter(h => h.ngay >= tu && h.ngay <= den && h.loai !== 'xuat_chi_mai').forEach(h => them(h.ma_nl, h.luong))
    return [...m].map(([id, l]) => ({ id, l, tien: R.bq.get(id) == null ? null : l * R.bq.get(id) })).sort((a, b) => (b.tien ?? Infinity) - (a.tien ?? Infinity))
  })()
  const dongMon = m => { const v = R.vonLamSan.get(m.mon_id); return <Dong key={m.mon_id} ten={m.ten} phu={`${m.so} phần${m.lamSan ? ' · làm sẵn' : ''}`} so={tien(m.tien)} phuSo={m.lamSan ? (v == null ? 'thiếu giá nguyên liệu' : `nguyên liệu ${tien(v)}/phần`) : null} /> }
  const dongNL = x => { const n = nl(x.id), [dv, he] = donViHien(n.don_vi_luu); return <Dong key={x.id} ten={n.ten} phu={`${so1(x.l / he)} ${dv}`} so={x.tien == null ? 'chưa có giá' : tien(x.tien)} mau={x.tien == null ? 'text-amber-700' : ''} onClick={() => setMo({ loai: 'gia', id: x.id })} /> }
  const goi = kieu === 'ngay' ? (ngay === homNay ? 'hôm nay' : 'ngày ' + ngayGon(ngay)) : 'tháng ' + +thang.slice(5)

  const C = R?.chiTietChi, D = R?.chiTietThu
  const tam = mo && R && {
    thu: () => ['Doanh thu ' + goi, <>
      <Dong ten="Tiền bán hàng" phu={`${D.soDon} đơn, đã trừ giảm giá`} so={tien(D.banHang)} />
      {D.goiGiao > 0 && <Dong ten="Khách lấy hàng từ gói trả trước" so={'+ ' + tien(D.goiGiao)} />}
      {D.hoan > 0 && <Dong ten="Hoàn tiền khách" so={tru(D.hoan)} />}
      <Dong ten="Doanh thu" dam so={tien(R.doanhThu)} />
      <TieuDe>Khách trả bằng</TieuDe>
      {[['tien_mat', 'Tiền mặt'], ['chuyen_khoan', 'Chuyển khoản'], ['tru_tai_khoan', 'Trừ tiền đã nạp'], ['san', 'Kênh giao đồ ăn']].filter(([k]) => D.cach[k]).map(([k, t]) => <Dong key={k} ten={t} so={tien(D.cach[k])} />)}
      {D.ho.length > 1 && <><TieuDe>Bán ở hộ nào</TieuDe>{D.ho.map(h => <Dong key={h.ho} ten={TEN_HO[h.ho]} so={tien(h.tien)} />)}</>}
    </>],
    chi: () => ['Chi phí ' + goi, <>
      {Object.entries(LOAI).filter(([k]) => Math.round(C.nl[k])).map(([k, t]) => <Dong key={k} ten={t} phu={k === 'lam_san' ? 'Tính theo số phần đã bán' : k === 'kiem_ke' ? 'Dư thì trừ bớt' : null} so={tien(C.nl[k])} />)}
      <Dong ten="Nguyên liệu" dam so={tien(C.nguyenLieu)} />
      <Dong ten="Trả Ahamove" phu="Tiền thật đã trả, gồm phí huỷ chuyến" so={tien(C.giaoHang)} />
      <Dong ten="Tiền nhà, lương, điện nước" phu={kieu === 'ngay' ? 'Phần của một ngày' : 'Tính những ngày đã qua'} so={tien(C.coDinh)} onClick={() => setMo({ loai: 'codinh' })} />
      <Dong ten="Chi phí" dam so={tien(R.chiPhi)} />
    </>],
    khach: () => ['Tiền khách nạp', <>
      <Dong ten={'Khách nạp ' + goi} phu="Tiền thật khách đưa, không tính tiền tặng" so={tien(R.khach.nap)} />
      <Dong ten={'Khách tiêu từ tiền đã nạp ' + goi} phu="Đã nằm trong doanh thu" so={tien(R.khach.tieu)} />
      <TieuDe>Quán đang giữ của khách</TieuDe>
      <Dong ten="Còn trong tài khoản khách" so={tien(giu.trongVi)} />
      {giu.goiConLai > 0 && <Dong ten="Gói đã mua, chưa lấy hàng" so={tien(giu.goiConLai)} />}
      <Dong ten="Đang giữ" dam so={tien(giu.tong)} />
      <p className="text-xs text-gray-500 pt-2 leading-relaxed">Tiền này chưa phải doanh thu. Khi khách uống mới tính vào doanh thu ngày đó.</p>
    </>],
    tm: () => ['Tiền mặt ' + goi, <TienMat M={M} kieu={kieu} denGi={goi} />],
    tk: () => ['Tiền trong tài khoản ' + goi, <TaiKhoan T={T} kieu={kieu} denGi={goi} homNayNe={den >= homNay} luu={async (ho, that) => {
      const g = ghiSoDu(dl.so, dl.moc, ho, homNay, that)
      try { await nguon.luuMoc(g.moc); setDl(await nguon.taiSo()); setMo(null); toast.success('Đã lưu số dư.' + (g.chenh ? ` ${g.chenh < 0 ? 'Ít' : 'Nhiều'} hơn sổ ${nhom(g.chenh)}đ` : '')) } catch (e) { toast.error(e.message) }
    }} />],
    codinh: () => ['Chi phí cố định', <CoDinh ds={dl.coDinh} luu={v => ghi(() => nguon.luuCoDinh(v), 'Đã lưu.')} />],
    gia: () => ['Giá nhập · ' + nl(mo.id).ten, <GiaNhap key={mo.id} n={nl(mo.id)} lan={R.lan.get(mo.id) || []} bq={R.bq.get(mo.id)} luu={v => ghi(() => nguon.luuGia(v), 'Đã lưu giá.')} />],
    nhan: () => { const h = cho.find(x => x.ma === mo.id); return ['Nhập vào kho Lab', h && <NhanHang h={{ ...h, goi_y: dl.goiY?.[h.ma_nl] }} n={nl(h.ma_nl)} lab={dl.lab} nhan={(x, l) => ghi(() => nguon.nhanHang(x, l), 'Đã nhập vào Lab.')} />] },
    mon: () => ['Món đã bán ' + goi, R.mon.map(dongMon)],
    nl: () => ['Nguyên liệu đã dùng ' + goi, <><p className="text-xs text-gray-500 pt-2">Lượng thật ra khỏi kho, gồm cả lượng để nấu sẵn.</p>{dungNL.map(dongNL)}</>],
  }[mo.loai]()

  return (
    <div className="pb-6">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-2xl mx-auto pl-1 pr-3 py-2 flex items-center gap-1">
          <button onClick={onBack} aria-label="Về Home" className="w-10 h-11 flex items-center justify-center text-gray-500"><ChevronLeft size={24} /></button>
          <div className="flex-1 min-w-0">
            <h2 className="text-[15px] sm:text-lg font-bold text-gray-800 leading-tight">Tứ Quý Đường · Báo cáo</h2>
            <p className="text-xs text-gray-500">{dangLay ? 'Đang lấy số từ POS…' : dl ? 'Số lúc ' + dl.layLuc : 'Đang mở…'}</p>
          </div>
          <button onClick={lay} disabled={dangLay} className="min-h-[44px] px-3.5 rounded-xl bg-green-600 text-white text-sm font-bold whitespace-nowrap active:bg-green-700 disabled:bg-green-300">{dangLay ? 'Đang lấy…' : 'Lấy số'}</button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pt-3">
        <div className="flex bg-gray-200/70 rounded-xl p-1 gap-1">
          {[['ngay', 'Theo ngày'], ['thang', 'Theo tháng']].map(([k, t]) => (
            <button key={k} onClick={() => setKieu(k)} aria-pressed={kieu === k} className={`flex-1 min-h-[40px] rounded-lg text-sm ${kieu === k ? 'bg-white text-green-700 font-bold shadow-sm' : 'text-gray-600'}`}>{t}</button>
          ))}
        </div>
        <div className="flex items-center justify-between py-1.5">
          <button onClick={() => doi(-1)} disabled={hetLui} aria-label="Lùi" className="w-11 h-11 flex items-center justify-center text-gray-600 disabled:text-gray-300"><ChevronLeft size={22} /></button>
          <span className="font-bold text-gray-700">{kieu === 'ngay' ? `${ngay === homNay ? 'Hôm nay' : thuCua(ngay)}, ${ngayGon(ngay)}` : `Tháng ${+thang.slice(5)}/${thang.slice(0, 4)}`}</span>
          <button onClick={() => doi(1)} disabled={hetToi} aria-label="Tới" className="w-11 h-11 flex items-center justify-center text-gray-600 disabled:text-gray-300"><ChevronRight size={22} /></button>
        </div>

        {loi && <div role="alert" className="mb-3 bg-red-50 border border-red-200 text-red-800 rounded-xl px-3 py-2.5 text-sm"><b>Chưa lấy được số mới.</b> {loi}{dl && ` Số đang hiện vẫn là số lúc ${dl.layLuc}.`}</div>}
        {!R ? !loi && <p className="text-center text-gray-400 py-16 text-sm">Đang mở báo cáo…</p> : <>
          <The className="!py-3">
            <p className="text-xs text-gray-500">Còn lại sau chi phí</p>
            <p className={`text-[32px] leading-tight font-extrabold tracking-tight tabular-nums ${R.conLai < 0 ? 'text-red-600' : 'text-green-700'}`}>{tien(R.conLai)}</p>
            <div className="mt-1.5">
              <Dong ten="Doanh thu" so={tien(R.doanhThu)} onClick={() => setMo({ loai: 'thu' })} />
              <Dong ten="Chi phí" phu={`Nguyên liệu ${tien(C.nguyenLieu)}`} so={tru(R.chiPhi)} onClick={() => setMo({ loai: 'chi' })} />
            </div>
          </The>

          <div className="grid grid-cols-2 gap-3 mb-3">
            {[['tm', '💵 Tiền mặt', M.trongKet, M.rong, M.ket && M.ket.so_dem == null ? 'theo sổ, chưa đếm' : 'để lại trong két'], ['tk', '🏦 Tài khoản', T.tongDu, T.rong, 'hai tài khoản']].map(([k, t, co, vao, phu]) => (
              <button key={k} onClick={() => setMo({ loai: k })} className="text-left bg-white border border-gray-100 shadow-sm rounded-xl px-3.5 py-3 active:bg-gray-50">
                <span className="block text-xs text-gray-600 font-semibold">{t}</span>
                <b className="block text-[17px] leading-snug text-gray-800 tabular-nums">{co == null ? 'chưa ghi' : tien(co)}</b>
                <span className="block text-[11.5px] text-gray-500 leading-snug">{phu}</span>
                <span className="block text-xs text-green-700 font-semibold mt-1 tabular-nums">{vao < 0 ? '−' : '+'} {nhom(vao)}đ {kieu === 'ngay' ? (ngay === homNay ? 'hôm nay' : 'trong ngày') : 'trong tháng'}</span>
              </button>
            ))}
          </div>

          <button onClick={() => setMo({ loai: 'khach' })} className="w-full text-left bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 mb-3 flex items-center gap-3 active:bg-blue-100">
            <span className="flex-1"><span className="block text-xs text-blue-700">Khách nạp {goi}</span><b className="text-lg text-blue-900 tabular-nums">{tien(R.khach.nap)}</b></span>
            <span className="flex-1"><span className="block text-xs text-blue-700">Đang giữ của khách</span><b className="text-lg text-blue-900 tabular-nums">{tien(giu.tong)}</b></span>
            <ChevronRight size={16} className="text-blue-300 flex-none" />
          </button>

          {kieu === 'thang' && <><TieuDe>Từng ngày</TieuDe><The>
            <div className="grid grid-cols-[1fr_1fr_1fr_1.05fr] text-xs text-gray-500 py-1.5"><span>Ngày</span><span className="text-right">Doanh thu</span><span className="text-right">Chi phí</span><span className="text-right">Còn lại</span></div>
            {tungNgay.map(n => (
              <button key={n.ngay} onClick={() => { setNgay(n.ngay); setKieu('ngay'); window.scrollTo(0, 0) }} className="w-full grid grid-cols-[1fr_1fr_1fr_1.05fr] items-center min-h-[42px] border-t border-gray-100 text-[13px] text-right tabular-nums active:bg-gray-50">
                <span className="text-left text-gray-700">{ngayGon(n.ngay)} <span className="text-[11px] text-gray-400">{n.ngay === homNay ? 'nay' : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(n.ngay + 'T00:00:00').getDay()]}</span></span>
                <span className="text-gray-700">{nhom(n.doanhThu)}</span><span className="text-gray-500">{nhom(n.chiPhi)}</span>
                <b className={n.conLai < 0 ? 'text-red-600' : 'text-green-700'}>{n.conLai < 0 ? '−' : ''}{nhom(n.conLai)}</b>
              </button>
            ))}
          </The></>}

          {canXem.length > 0 && <><TieuDe>Cần bạn xem</TieuDe><The>
            {canXem.map(x => (
              <button key={x.k} onClick={() => setMo(x.mo)} className="w-full flex items-center gap-3 py-2.5 border-t border-gray-100 first:border-t-0 text-left active:bg-gray-50">
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center flex-none ${x.nen}`}>{x.bt}</span>
                <span className="flex-1 min-w-0 text-sm font-semibold text-gray-800">{x.ten}<span className="block text-xs text-gray-500 font-normal">{x.phu}</span></span>
                <ChevronRight size={16} className="text-gray-300 flex-none" />
              </button>
            ))}
          </The></>}

          {R.mon.length > 0 && <><TieuDe phai={R.mon.length > 5 && <button onClick={() => setMo({ loai: 'mon' })} className="text-sm font-semibold text-green-700 min-h-[32px]">Xem tất cả</button>}>Món đã bán</TieuDe><The>{R.mon.slice(0, 5).map(dongMon)}</The></>}
          {dungNL.length > 0 && <><TieuDe phai={dungNL.length > 5 && <button onClick={() => setMo({ loai: 'nl' })} className="text-sm font-semibold text-green-700 min-h-[32px]">Xem tất cả</button>}>Nguyên liệu đã dùng</TieuDe><The>{dungNL.slice(0, 5).map(dongNL)}</The></>}
        </>}
      </div>
      {tam && <Tam ten={tam[0]} onClose={() => setMo(null)}>{tam[1]}</Tam>}
    </div>
  )
}
