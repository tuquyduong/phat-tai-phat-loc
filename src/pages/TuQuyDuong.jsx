// Tứ Quý Đường · Báo cáo — xem từng ngày hoặc cả tháng: doanh thu − chi phí = còn lại, và tiền khách đang nạp.
// Màn chỉ HIỆN. Mọi phép tính ở lib/tqd.js; đọc / ghi dữ liệu ở lib/tqdNguon.js.
import { useState, useEffect, useMemo, useCallback } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useToast } from '../components/Toast'
import { getTodayString } from '../lib/helpers'
import { baoCao, dangGiu, hangCho, congNgay, soNgayThang, donViHien, khoTrongKy, coDinhCua, LOAI, DUNG } from '../lib/tqd'
import { tienMat, taiKhoan, soDu, doiSoat, mocGanNhat, truocMot } from '../lib/tqdTien'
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

function CoDinh({ ds, thang, luu }) {
  const [o, setO] = useState(() => ds.map(c => ({ ten: c.ten, thang: c.thang ? nhom(c.thang) : '' })))
  const t = o.reduce((s, c) => s + (+c.thang.replace(/\./g, '') || 0), 0)
  return (
    <>
      <p className="text-xs text-gray-500 pt-2 pb-1">Số của tháng {thang}. Máy chia đều cho từng ngày, tháng sau tự dùng lại số này tới khi bạn đổi.</p>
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

// ── Tiền trong tài khoản ngân hàng: xem · ghi tiền chuyển đi (không bắt buộc) · đối soát ──
const VIEC_DI = ['Nhập hàng', 'Tiền nhà', 'Lương', 'Điện nước', 'Rút dùng riêng', 'Khác'], VIEC_VAO = ['Nộp tiền mặt', 'Khác']
const so0 = c => +c.replace(/\./g, '') || 0
const Chip = ({ ds, chon, onChon, ten = x => x }) => (
  <div className="flex flex-wrap gap-2">{ds.map(x => <button key={x} onClick={() => onChon(x)} aria-pressed={chon === x} className={`min-h-[42px] px-3.5 rounded-xl border text-sm ${chon === x ? 'border-green-600 bg-green-50 text-green-800 font-bold' : 'border-gray-300 text-gray-700'}`}>{ten(x)}</button>)}</div>
)
const Nhan = p => <p className="text-xs font-semibold text-gray-500 pt-3.5 pb-1.5" {...p} />
const NutTrang = p => <button {...p} className="flex-1 min-h-[46px] rounded-xl border border-green-600 text-green-700 font-bold text-sm active:bg-green-50" />
const NutLui = p => <button {...p} className="flex items-center gap-1 min-h-[40px] -ml-1 text-sm text-gray-500"><ChevronLeft size={16} />Quay lại</button>
const viecChu = g => g.viec + (g.ghi_chu ? ' · ' + g.ghi_chu : '')

function GhiTien({ tk, homNay, luu, lui }) {
  const [ho, setHo] = useState(1), [chieu, setChieu] = useState('di'), [o, setO] = useState(''), [viec, setViec] = useState(''), [chu, setChu] = useState(''), [ngay, setNgay] = useState(homNay), [luc, setLuc] = useState('sau')
  const m = mocGanNhat(tk.moc, ho, homNay), trung = m && m.ngay === ngay, cu = m && ngay < m.ngay
  const xong = () => {
    const gio = trung ? (luc === 'truoc' ? truocMot(m.luc) : new Date(Math.max(Date.now(), new Date(m.luc).getTime() + 1)).toISOString()) : ngay === homNay ? new Date().toISOString() : new Date(ngay + 'T12:00:00').toISOString()
    luu({ ho, ngay, luc: gio, chieu, so: so0(o), viec: viec || 'Khác', ghi_chu: chu.trim() })
  }
  return <>
    <NutLui onClick={lui} />
    <Chip ds={['di', 'vao']} chon={chieu} onChon={x => { setChieu(x); setViec('') }} ten={x => x === 'di' ? 'Tiền chuyển đi' : 'Tiền nộp vào'} />
    <Nhan>Tài khoản</Nhan><Chip ds={[1, 2]} chon={ho} onChon={setHo} ten={h => TEN_HO[h]} />
    <Nhan>Số tiền</Nhan><O value={o} onChange={setO} duoi="đ" nhan="Số tiền" placeholder="0" />
    <Nhan>Cho việc gì</Nhan><Chip ds={chieu === 'di' ? VIEC_DI : VIEC_VAO} chon={viec} onChon={setViec} />
    <input value={chu} onChange={e => setChu(e.target.value)} maxLength={120} aria-label="Ghi chú" placeholder="Ghi chú thêm (không bắt buộc)" className="w-full h-11 mt-2 px-3 text-base border border-gray-300 rounded-lg outline-none focus:border-green-600" />
    <Nhan>Ngày</Nhan><input type="date" value={ngay} max={homNay} onChange={e => e.target.value && setNgay(e.target.value)} aria-label="Ngày" className="h-11 px-3 text-base border border-gray-300 rounded-lg bg-white" />
    {trung && <><Nhan>Hôm đó bạn đã đối soát. Tiền này chuyển lúc nào?</Nhan><Chip ds={['truoc', 'sau']} chon={luc} onChon={setLuc} ten={x => x === 'truoc' ? 'Trước lúc đối soát' : 'Sau lúc đối soát'} /></>}
    {cu && <p className="text-xs text-gray-500 pt-2">Trước lần đối soát ngày {ngayGon(m.ngay)} nên chỉ để nhớ, số dư không đổi.</p>}
    <NutXanh disabled={!so0(o)} onClick={xong}>Lưu</NutXanh>
    <p className="text-xs text-gray-500 pt-2 leading-relaxed">Ghi ở đây chỉ để khớp tài khoản, không cộng thêm vào chi phí.</p>
  </>
}

function DoiSoat({ dl, homNay, dangLay, loi, luu, lui, thuLai }) {
  const [ho, setHo] = useState(1), [o, setO] = useState(''), [viec, setViec] = useState('')
  const d = soDu(dl.so, dl, ho, homNay), lech = d && o ? so0(o) - Math.round(d.so_du) : null
  if (dangLay) return <><NutLui onClick={lui} /><p className="py-10 text-center text-sm text-gray-500">Đang lấy số mới nhất từ POS để so cho đúng…</p></>
  if (loi) return <><NutLui onClick={lui} /><p className="mt-2 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm px-3 py-2">Chưa lấy được số mới từ POS nên chưa đối soát được: so với số cũ sẽ lệch.</p><NutXanh onClick={thuLai}>Thử lại</NutXanh></>
  return <>
    <NutLui onClick={lui} />
    <Chip ds={[1, 2]} chon={ho} onChon={h => { setHo(h); setO(''); setViec('') }} ten={h => TEN_HO[h]} />
    {d ? <div className="pt-2">
      <Dong ten={`Lần đối soát trước, ${ngayGon(d.moc.ngay)}`} so={tien(d.moc.so_du)} />
      <Dong ten="Khách chuyển vào từ đó" so={'+ ' + tien(d.khach)} />
      {d.vao > 0 && <Dong ten="Bạn ghi nộp vào" so={'+ ' + tien(d.vao)} />}
      {d.di > 0 && <Dong ten="Bạn ghi chuyển đi" so={tru(d.di)} />}
      <Dong ten="Máy tính phải có" dam so={tien(d.so_du)} />
    </div> : <p className="text-sm text-gray-600 pt-3">Lần đầu: gõ số dư đang có, máy tính tiếp từ đây.</p>}
    <Nhan>Số dư thật trong app ngân hàng</Nhan>
    <O value={o} onChange={setO} duoi="đ" nhan="Số dư thật" placeholder="Gõ số dư thật" />
    {d && !o && <button onClick={() => setO(nhom(d.so_du))} disabled={d.so_du < 0} className="min-h-[42px] text-sm font-semibold text-green-700">Đúng số máy tính, điền giúp</button>}
    {lech === 0 && <p className="mt-2 rounded-lg bg-green-50 border border-green-200 text-green-800 text-sm font-bold px-3 py-2.5">Khớp</p>}
    {!!lech && <div className="mt-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm px-3 py-2.5">
      <b>{lech < 0 ? 'Thiếu' : 'Thừa'} {tien(Math.abs(lech))}</b> so với máy tính. {lech < 0 ? 'Tiền này đi đâu?' : 'Tiền này ở đâu ra?'} Chọn thì máy ghi giúp, không chọn cũng được.
      <div className="pt-2 [&_button]:bg-white">
        <Chip ds={lech < 0 ? VIEC_DI : VIEC_VAO} chon={viec} onChon={v => setViec(viec === v ? '' : v)} />
      </div>
    </div>}
    <NutXanh disabled={!o} onClick={() => luu(ho, so0(o), viec, lech)}>Lưu đối soát</NutXanh>
  </>
}

function TaiKhoan({ T, dl, kieu, homNay, homNayNe, denGi, dangLay, loi, lay, luuGhi, xoa, luuDS }) {
  const [man, setMan] = useState(null), [hoi, setHoi] = useState(null)
  if (man === 'ghi') return <GhiTien tk={dl} homNay={homNay} lui={() => setMan(null)} luu={g => luuGhi(g).then(ok => ok && setMan(null))} />
  if (man === 'ds') return <DoiSoat dl={dl} homNay={homNay} dangLay={dangLay} loi={loi} thuLai={lay} lui={() => setMan(null)} luu={(...a) => luuDS(...a).then(ok => ok && setMan(null))} />
  return <>
    {T.ho.map(h => <Dong key={h.ho} ten={TEN_HO[h.ho]} phu={h.du ? `Đối soát lần cuối ${ngayGon(h.du.moc.ngay)}` : 'Chưa đối soát lần nào'} so={h.du ? tien(h.du.so_du) : 'chưa ghi'} />)}
    {T.tongDu != null && <Dong ten="Đang có trong hai tài khoản" dam so={tien(T.tongDu)} />}
    {homNayNe && <div className="flex gap-2.5 pt-2 pb-1"><NutTrang onClick={() => setMan('ghi')}>Ghi tiền chuyển đi</NutTrang><NutTrang onClick={() => { setMan('ds'); lay() }}>Đối soát</NutTrang></div>}
    <TieuDe>Tiền vào, tiền ra {denGi}</TieuDe>
    <Dong ten="Khách trả chuyển khoản" so={'+ ' + tien(T.ban)} />
    {T.nap > 0 && <Dong ten="Khách nạp bằng chuyển khoản" so={'+ ' + tien(T.nap)} />}
    {T.san_ve > 0 && <Dong ten="Kênh giao đồ ăn chuyển về" so={'+ ' + tien(T.san_ve)} />}
    {T.tra_ra > 0 && <Dong ten="Chuyển trả khách" so={tru(T.tra_ra)} />}
    {T.vaoThem > 0 && <Dong ten="Bạn nộp vào" so={'+ ' + tien(T.vaoThem)} />}
    {T.di > 0 && <Dong ten="Bạn chuyển đi" so={tru(T.di)} />}
    {T.ghi.length > 0 && <><TieuDe>Các khoản bạn ghi</TieuDe>
      {T.ghi.map(g => hoi === g.id
        ? <div key={g.id} className="flex items-center gap-2 py-2 border-t border-gray-100 text-sm"><span className="flex-1 text-gray-700">Xoá khoản {tien(g.so)}?</span><button onClick={() => xoa(g.id).then(() => setHoi(null))} className="min-h-[42px] px-4 rounded-lg bg-red-600 text-white font-bold">Xoá</button><button onClick={() => setHoi(null)} className="min-h-[42px] px-3 text-gray-500">Thôi</button></div>
        : <Dong key={g.id} ten={viecChu(g)} phu={`${ngayGon(g.ngay)} · ${TEN_HO[g.ho]}`} so={g.chieu === 'di' ? tru(g.so) : '+ ' + tien(g.so)} onClick={() => setHoi(g.id)} />)}</>}
    {T.doiSoat.length > 0 && <><TieuDe>Các lần đối soát</TieuDe>
      {T.doiSoat.map(m => <Dong key={m.id} ten={`${ngayGon(m.ngay)} · ${TEN_HO[m.ho]}`} phu={'Số thật ' + tien(m.so_du)} so={m.chenh == null ? 'lần đầu' : !m.chenh ? 'khớp' : `${m.chenh < 0 ? 'thiếu' : 'thừa'} ${tien(Math.abs(m.chenh))}`} mau={m.chenh ? 'text-amber-700' : 'text-green-700'} />)}</>}
    {kieu === 'thang' && <><TieuDe>Khách chuyển vào từng ngày</TieuDe>
      <div className="grid grid-cols-4 text-xs text-gray-500 py-1 text-right"><span className="text-left">Ngày</span><span>TQĐ</span><span>Sami 15</span><span>Cộng</span></div>
      {[...T.tungNgay].reverse().map(x => <div key={x.ngay} className="grid grid-cols-4 items-center min-h-[38px] border-t border-gray-100 text-[13px] text-right tabular-nums text-gray-700"><span className="text-left">{ngayGon(x.ngay)}</span>{x.ho.map((v, i) => <span key={i}>{nhom(v)}</span>)}<b>{nhom(x.ho.reduce((a, b) => a + b, 0))}</b></div>)}
    </>}
  </>
}

// ── Một nguyên liệu trong kỳ: đầu kỳ còn, nhập, dùng vào việc gì, còn lại ──
function MotNL({ x, n, bq, denGi, thang, moGia }) {
  const [dv, he] = donViHien(n.don_vi_luu), l = v => `${so1(v / he)} ${dv}`, dau = v => (v < 0 ? '+ ' : '− ') + l(Math.abs(v))
  return <>
    <Dong ten={thang ? 'Đầu tháng còn' : 'Đầu ngày còn'} so={l(x.dau)} />
    <Dong ten="Nhập thêm" so={'+ ' + l(x.nhap)} />
    {Object.entries(DUNG).filter(([k]) => x[k]).map(([k, t]) => <Dong key={k} ten={t} so={dau(x[k])} phuSo={bq == null ? null : tien(x[k] * bq)} />)}
    {x.xuat_chi_mai > 0 && <Dong ten="Xuất sang Chi Mai" phu="Không tính vào chi phí quán" so={'− ' + l(x.xuat_chi_mai)} />}
    <Dong ten="Còn trong kho" dam so={l(x.con)} mau={x.con < 0 ? 'text-red-600' : ''} />
    {x.con < 0 && <p className="text-xs text-red-700">Kho đang âm: có lần nhập chưa ghi vào POS, hoặc cần kiểm kê.</p>}
    <TieuDe>Tiền</TieuDe>
    <Dong ten={'Dùng ' + denGi} so={bq == null ? 'chưa có giá' : tien(x.dung * bq)} mau={bq == null ? 'text-amber-700' : ''} />
    <Dong ten="Giá đang tính" phu="Bấm để xem từng lần nhập, sửa giá" so={bq == null ? 'chưa có' : `${tien(bq * he)}/${dv}`} onClick={moGia} />
  </>
}
const BangNL = ({ ds, nl, mo }) => <>
  <div className="grid grid-cols-[1.5fr_1fr_1fr_1fr] gap-1 text-xs text-gray-500 py-1.5 text-right"><span className="text-left">Nguyên liệu</span><span>Nhập</span><span>Đã dùng</span><span>Còn</span></div>
  {ds.map(x => { const n = nl(x.ma_nl), [dv, he] = donViHien(n.don_vi_luu); return (
    <button key={x.ma_nl} onClick={() => mo(x.ma_nl)} className="w-full grid grid-cols-[1.5fr_1fr_1fr_1fr] gap-1 items-center min-h-[46px] border-t border-gray-100 text-[13px] text-right tabular-nums text-gray-600 active:bg-gray-50">
      <span className="text-left text-gray-800 font-semibold leading-tight">{n.ten}<span className="block text-[11px] font-normal text-gray-400">{dv}</span></span>
      <span>{x.nhap ? so1(x.nhap / he) : ''}</span>
      <span className="leading-tight"><b className="text-gray-800">{so1(x.dung / he)}</b><span className={`block text-[11px] ${x.tien == null ? 'text-amber-700' : 'text-gray-400'}`}>{x.tien == null ? 'chưa có giá' : tien(x.tien)}</span></span>
      <span className={x.con < 0 ? 'text-red-600 font-bold' : ''}>{so1(x.con / he)}</span>
    </button>) })}
</>

function TuNgay({ v, homNay, luu }) {
  const [o, setO] = useState(v)
  return <>
    <p className="text-sm text-gray-700 pt-3 pb-2 leading-relaxed">Chọn ngày quán bắt đầu bán thật. Tiền bán trước ngày này không tính. Kho vẫn tính từ phiếu đầu tiên để số còn lại đúng.</p>
    <input type="date" value={o} max={homNay} onChange={e => setO(e.target.value)} aria-label="Ngày bắt đầu tính" className="w-full h-12 px-3 text-base border border-gray-300 rounded-lg bg-white" />
    <NutXanh disabled={!o} onClick={() => luu(o)}>Lưu</NutXanh>
  </>
}

export default function TuQuyDuong({ onBack }) {
  const toast = useToast()
  const [dl, setDl] = useState(null)                              // { so, gia, coDinh, moc, ghi, tuNgay, daNhan, lab, goiY, layLuc }
  const [loi, setLoi] = useState('')
  const [dangLay, setDangLay] = useState(false)
  const homNay = getTodayString()
  const [kieu, setKieu] = useState('ngay')                        // ngay | thang
  const [ngay, setNgay] = useState(homNay)
  const [heT, setHeT] = useState(false)                           // bảng từng ngày: mở hết hay 7 ngày gần nhất
  const [mo, setMo] = useState(null)                              // tấm đang mở: { loai, id }

  const doc = useCallback(() => nguon.taiSo().then(setDl).catch(e => setLoi(e.message)), [])
  useEffect(() => { doc(); addEventListener('sb-fresh', doc); return () => removeEventListener('sb-fresh', doc) }, [doc])

  const lay = async () => {
    setDangLay(true); setLoi('')
    try { await nguon.laySo(); await doc(); toast.success('Đã lấy số mới nhất từ POS') }
    catch (e) { setLoi(e.message) }
    finally { setDangLay(false) }
  }

  const thang = ngay.slice(0, 7), dau = thang + '-01', cuoi = `${thang}-${String(soNgayThang(ngay)).padStart(2, '0')}`
  const [tu, den] = kieu === 'ngay' ? [ngay, ngay] : [dau, cuoi]
  const tuBan = dl && tu < dl.tuNgay ? dl.tuNgay : tu                // tháng khai trương: tiền chỉ tính từ ngày bán thật; kho tính cả tháng
  const R = useMemo(() => dl && baoCao(dl.so, dl, tu, den, homNay), [dl, tu, den, homNay])
  const M = useMemo(() => dl && tienMat(dl.so, tuBan, den), [dl, tuBan, den])
  const T = useMemo(() => dl && taiKhoan(dl.so, dl, tuBan, den), [dl, tuBan, den])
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

  const luuTK = async (viec, xong) => {
    try { await viec(); setDl(await nguon.taiSo()); toast.success(xong); return true } catch (e) { toast.error(e.message); return false }
  }

  const nl = id => dl.so.nguyenLieu.find(n => n.ma_nl === id) || { ma_nl: id, ten: 'Nguyên liệu số ' + id, don_vi_luu: '' }
  const cho = dl ? hangCho(dl.so, dl.daNhan) : []
  const canXem = !R ? [] : [
    ...R.thieuGia.map(id => ({ k: 'g' + id, bt: '🏷️', nen: 'bg-amber-100', ten: `${nl(id).ten} chưa có giá`, phu: 'Chi phí đang thiếu phần này', mo: { loai: 'gia', id } })),
    ...[...R.lan].filter(([, ds]) => ds.some(x => x.nguon === 'nhac')).map(([id]) => ({ k: 'n' + id, bt: '🔎', nen: 'bg-sky-100', ten: `Xem lại giá ${nl(id).ten}`, phu: 'Lần nhập mới đang dùng giá cũ của bạn', mo: { loai: 'gia', id } })),
    ...cho.map(h => ({ k: h.ma, bt: '📦', nen: 'bg-green-100', ten: `${nl(h.ma_nl).ten} chờ nhập vào Lab`, phu: `${so1(h.con / donViHien(nl(h.ma_nl).don_vi_luu)[1])} ${donViHien(nl(h.ma_nl).don_vi_luu)[0]} · quán xuất ngày ${ngayGon(h.ngay)}`, mo: { loai: 'nhan', id: h.ma } })),
  ]
  const kho = useMemo(() => !dl || !R ? [] : khoTrongKy(dl.so, tu, den).map(x => ({ ...x, tien: R.bq.get(x.ma_nl) == null ? null : x.dung * R.bq.get(x.ma_nl) }))
    .sort((a, b) => (b.tien ?? (b.dung ? Infinity : 0)) - (a.tien ?? (a.dung ? Infinity : 0))), [dl, R, tu, den])
  const khoDung = kho.filter(x => x.dung || (kieu === 'thang' && x.nhap))
  const moNL = id => setMo({ loai: 'motnl', id })
  const dongMon = m => { const v = R.vonLamSan.get(m.mon_id); return <Dong key={m.mon_id} ten={m.ten} phu={`${m.so} phần${m.lamSan ? ' · làm sẵn' : ''}`} so={tien(m.tien)} phuSo={m.lamSan ? (v == null ? 'thiếu giá nguyên liệu' : `nguyên liệu ${tien(v)}/phần`) : null} /> }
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
    tk: () => ['Tiền trong tài khoản', <TaiKhoan T={T} dl={dl} kieu={kieu} denGi={goi} homNay={homNay} homNayNe={den >= homNay} dangLay={dangLay} loi={loi} lay={lay}
      luuGhi={g => luuTK(() => nguon.themGhi(g), 'Đã ghi.')} xoa={id => luuTK(() => nguon.xoaGhi(id), 'Đã xoá.')}
      luuDS={(ho, that, viec, lech) => { const d = doiSoat(dl.so, dl, ho, homNay, that, new Date().toISOString(), viec); return luuTK(() => nguon.luuDoiSoat(d.moc, d.ghi), lech == null ? 'Đã lưu số dư.' : !lech ? 'Đã lưu. Khớp.' : `Đã lưu. ${lech < 0 ? 'Thiếu' : 'Thừa'} ${nhom(lech)}đ`) }} />],
    motnl: () => [nl(mo.id).ten, <MotNL x={kho.find(x => x.ma_nl === mo.id)} n={nl(mo.id)} bq={R.bq.get(mo.id)} denGi={goi} thang={kieu === 'thang'} moGia={() => setMo({ loai: 'gia', id: mo.id })} />],
    tungay: () => ['Tính từ ngày nào', <TuNgay v={dl.tuNgay} homNay={homNay} luu={n => luuTK(() => nguon.luuTuNgay(n), 'Đã đổi ngày.').then(ok => { if (ok) { setMo(null); if (ngay < n) setNgay(homNay) } })} />],
    codinh: () => ['Chi phí cố định', <CoDinh key={thang} thang={+thang.slice(5)} ds={coDinhCua(dl.coDinh, thang)} luu={v => ghi(() => nguon.luuCoDinh({ ...dl.coDinh, [thang]: v }), 'Đã lưu.')} />],
    gia: () => ['Giá nhập · ' + nl(mo.id).ten, <GiaNhap key={mo.id} n={nl(mo.id)} lan={R.lan.get(mo.id) || []} bq={R.bq.get(mo.id)} luu={v => ghi(() => nguon.luuGia(v), 'Đã lưu giá.')} />],
    nhan: () => { const h = cho.find(x => x.ma === mo.id); return ['Nhập vào kho Lab', h && <NhanHang h={{ ...h, goi_y: dl.goiY?.[h.ma_nl] }} n={nl(h.ma_nl)} lab={dl.lab} nhan={(x, l) => ghi(() => nguon.nhanHang(x, l), 'Đã nhập vào Lab.')} />] },
    mon: () => ['Món đã bán ' + goi, R.mon.map(dongMon)],
    nl: () => ['Nguyên liệu ' + goi, <><p className="text-xs text-gray-500 pt-2 leading-relaxed">Lượng thật ra khỏi kho, gồm cả phần nấu sẵn chưa bán hết. Vì vậy có thể khác tiền nguyên liệu ở mục Chi phí.</p>
      <BangNL ds={khoDung} nl={nl} mo={moNL} /><Dong ten="Cộng tiền đã dùng" dam so={tien(khoDung.reduce((a, x) => a + (x.tien || 0), 0))} /></>],
  }[mo.loai]()

  const bangKho = khoDung.length > 0 && <><TieuDe phai={<button onClick={() => setMo({ loai: 'nl' })} className="text-sm font-semibold text-green-700 min-h-[32px]">Xem tất cả</button>}>{kieu === 'thang' ? (thang === homNay.slice(0, 7) ? 'Tháng này' : 'Tháng ' + +thang.slice(5)) + ' dùng gì, bao nhiêu' : 'Nguyên liệu đã dùng'}</TieuDe>
            <The><BangNL ds={khoDung.slice(0, kieu === 'thang' ? 8 : 5)} nl={nl} mo={moNL} /></The></>

  return (
    <div className="pb-6">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-2xl mx-auto pl-1 pr-3 py-2 flex items-center gap-1">
          <button onClick={onBack} aria-label="Về Home" className="w-10 h-11 flex items-center justify-center text-gray-500"><ChevronLeft size={24} /></button>
          <div className="flex-1 min-w-0">
            <h2 className="text-[15px] sm:text-lg font-bold text-gray-800 leading-tight">Tứ Quý Đường · Báo cáo</h2>
            <p className="text-xs text-gray-500">{dangLay ? 'Đang lấy số từ POS…' : dl ? (dl.layLuc ? 'Số lúc ' + dl.layLuc : 'Chưa lấy số lần nào') : 'Đang mở…'}</p>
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

        {loi && <div role="alert" className="mb-3 bg-red-50 border border-red-200 text-red-800 rounded-xl px-3 py-2.5 text-sm"><b>Chưa lấy được số mới.</b> {loi}{dl?.layLuc && ` Số đang hiện vẫn là số lúc ${dl.layLuc}.`}</div>}
        {dl && !dl.layLuc ? <p className="text-center text-gray-500 py-16 text-sm">Chưa có số nào. Bấm <b>Lấy số</b> ở góc trên.</p> : !R ? !loi && <p className="text-center text-gray-400 py-16 text-sm">Đang mở báo cáo…</p> : <>
          <The className="!py-3">
            <p className="text-xs text-gray-500">Còn lại sau chi phí</p>
            <p className={`text-[32px] leading-tight font-extrabold tracking-tight tabular-nums ${R.conLai < 0 ? 'text-red-600' : 'text-green-700'}`}>{tien(R.conLai)}</p>
            <div className="mt-1.5">
              <Dong ten="Doanh thu" so={tien(R.doanhThu)} onClick={() => setMo({ loai: 'thu' })} />
              <Dong ten="Chi phí" phu={`Nguyên liệu ${tien(C.nguyenLieu)}`} so={tru(R.chiPhi)} onClick={() => setMo({ loai: 'chi' })} />
            </div>
          </The>

          {!dl.coTien ? <p className="text-xs text-gray-500 px-1 pb-3">Tiền mặt và tiền trong tài khoản sẽ hiện ở đây khi POS gửi thêm số.</p> : <div className="grid grid-cols-2 gap-3 mb-3">
            {[['tm', '💵 Tiền mặt', M.trongKet, M.rong, M.ket && M.ket.so_dem == null ? 'theo sổ, chưa đếm' : 'để lại trong két'], ['tk', '🏦 Tài khoản', T.tongDu, T.rong, T.tongDu == null ? 'bấm để đối soát lần đầu' : 'hai tài khoản']].map(([k, t, co, vao, phu]) => (
              <button key={k} onClick={() => setMo({ loai: k })} className="text-left bg-white border border-gray-100 shadow-sm rounded-xl px-3.5 py-3 active:bg-gray-50">
                <span className="block text-xs text-gray-600 font-semibold">{t}</span>
                <b className="block text-[17px] leading-snug text-gray-800 tabular-nums">{co == null ? 'chưa ghi' : tien(co)}</b>
                <span className="block text-[11.5px] text-gray-500 leading-snug">{phu}</span>
                <span className="block text-xs text-green-700 font-semibold mt-1 tabular-nums">{vao < 0 ? '−' : '+'} {nhom(vao)}đ {kieu === 'ngay' ? (ngay === homNay ? 'hôm nay' : 'trong ngày') : 'trong tháng'}</span>
              </button>
            ))}
          </div>}

          <button onClick={() => setMo({ loai: 'khach' })} className="w-full text-left bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 mb-3 flex items-center gap-3 active:bg-blue-100">
            <span className="flex-1"><span className="block text-xs text-blue-700">Khách nạp {goi}</span><b className="text-lg text-blue-900 tabular-nums">{tien(R.khach.nap)}</b></span>
            <span className="flex-1"><span className="block text-xs text-blue-700">Đang giữ của khách</span><b className="text-lg text-blue-900 tabular-nums">{tien(giu.tong)}</b></span>
            <ChevronRight size={16} className="text-blue-300 flex-none" />
          </button>

          {kieu === 'thang' && <><TieuDe phai={tungNgay.length > 7 && <button onClick={() => setHeT(x => !x)} className="text-sm font-semibold text-green-700 min-h-[32px]">{heT ? 'Thu gọn' : 'Xem cả tháng'}</button>}>Từng ngày</TieuDe><The>
            <div className="grid grid-cols-[1fr_1fr_1fr_1.05fr] text-xs text-gray-500 py-1.5"><span>Ngày</span><span className="text-right">Doanh thu</span><span className="text-right">Chi phí</span><span className="text-right">Còn lại</span></div>
            {(heT ? tungNgay : tungNgay.slice(0, 7)).map(n => (
              <button key={n.ngay} onClick={() => { setNgay(n.ngay); setKieu('ngay'); window.scrollTo(0, 0) }} className="w-full grid grid-cols-[1fr_1fr_1fr_1.05fr] items-center min-h-[42px] border-t border-gray-100 text-[13px] text-right tabular-nums active:bg-gray-50">
                <span className="text-left text-gray-700">{ngayGon(n.ngay)} <span className="text-[11px] text-gray-400">{n.ngay === homNay ? 'nay' : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(n.ngay + 'T00:00:00').getDay()]}</span></span>
                <span className="text-gray-700">{nhom(n.doanhThu)}</span><span className="text-gray-500">{nhom(n.chiPhi)}</span>
                <b className={n.conLai < 0 ? 'text-red-600' : 'text-green-700'}>{n.conLai < 0 ? '−' : ''}{nhom(n.conLai)}</b>
              </button>
            ))}
          </The></>}

          {kieu === 'thang' && bangKho}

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
          {kieu === 'ngay' && bangKho}
          <button onClick={() => setMo({ loai: 'tungay' })} className="w-full min-h-[44px] text-xs text-gray-500">Tính từ ngày {ngayGon(dl.tuNgay)}/{dl.tuNgay.slice(0, 4)}{!dl.daChonNgay && ' (đơn đầu tiên)'} · <span className="text-green-700 font-semibold">Đổi</span></button>
        </>}
      </div>
      {tam && <Tam ten={tam[0]} onClose={() => setMo(null)}>{tam[1]}</Tam>}
    </div>
  )
}
