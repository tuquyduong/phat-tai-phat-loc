// ============================================
// HOME PAGE - UPDATED
// Thêm: Đổi mật khẩu + Backup/Restore
// ============================================
import { useState, useEffect, useRef } from 'react'
import { Lock, Download, Upload, Database, Eye, EyeOff, LogOut, ChevronRight } from 'lucide-react'
import Bieu from '../components/shared/Bieu'
import { getLocalDateString } from '../lib/helpers'
import { lunarOf } from '../lib/lunar'
import { getBalanceAt } from '../lib/expenses'
import { getWho, loadAll, upcoming } from '../lib/viec'
import * as nguon from '../lib/tqdNguon'
import { baoCao, homNayVN } from '../lib/tqd'
import {
  supabase,
  loadUsage, readUsageCache, fmtBytes, USAGE_LIMITS,
} from '../lib/supabase'
import { onFresh } from '../lib/offline'
import { useToast } from '../components/Toast'
import { changePasswordChecked, signOut } from '../lib/auth'

// Backup tables list
const BACKUP_TABLES = [
  'customers', 'orders', 'deliveries', 'payments', 'products', 'settings',
  'app_config', 'transactions', 'ingredients', 'formulas', 'formula_ingredients',
  'lab_batches', 'lab_notes', 'ingredient_imports', 'ingredient_exports',
  'jewelry_trips', 'jewelry', 'jewelry_sales', 'jewelry_mounts', 'jewelry_intakes',
  'stocks', 'stock_transactions', 'dividends',
  'viec_projects', 'viec_tasks', 'viec_daily', 'viec_logs', 'viec_orders', 'viec_note_books', 'viec_notes', 'expense_cards', 'expense_accounts',
]

// Lấy MỌI bảng đang có trong database (qua hàm db_usage), gộp với danh sách cố định.
// Nhờ vậy bảng mới thêm sau này hay bảng cũ còn sót đều được backup, không phụ thuộc
// việc nhớ cập nhật danh sách. Chưa cài db_usage thì dùng danh sách cố định.
async function getAllTables() {
  try {
    const { data, error } = await supabase.rpc('db_usage')
    if (error || !data) return BACKUP_TABLES
    const found = data.map(r => r.table_name).filter(Boolean)
    // Dò được thì dùng đúng danh sách bảng đang có — bảng cũ đã xoá
    // không còn bị báo "thiếu" mỗi lần backup
    return found.length ? found : BACKUP_TABLES
  } catch { return BACKUP_TABLES }
}

// Đọc hết mọi dòng của một bảng, mỗi lần 1000 dòng, sắp theo id để các trang
// không trùng hay sót dòng. Bảng không có cột id thì đọc không sắp xếp.
async function fetchAllRows(table) {
  const PAGE = 1000
  const rows = []
  let ordered = true
  for (let from = 0; ; from += PAGE) {
    let q = supabase.from(table).select('*').range(from, from + PAGE - 1)
    if (ordered) q = q.order('id', { ascending: true })
    const { data, error } = await q
    if (error && ordered && from === 0) { ordered = false; from -= PAGE; continue }
    if (error) throw error
    if (!data || data.length === 0) break
    rows.push(...data)
    if (data.length < PAGE) break
  }
  return rows
}

// ── SAO LƯU ẢNH: đọc thẳng danh sách file trong kho ảnh (không sót ảnh nào), gom thành một file ZIP ──
// Bản sao lưu .json chỉ ghi ĐƯỜNG DẪN ảnh. File ZIP này giữ BẢN THÂN ảnh — giữ đúng tên file, nên khi cần
// khôi phục chỉ việc tải các file này lại vào kho ảnh 'jewelry-images', mọi sản phẩm tự thấy lại ảnh.
const IMG_BUCKET = 'jewelry-images'
async function listAllImages() {
  const files = []
  for (let page = 0; page < 500; page++) {
    const { data, error } = await supabase.storage.from(IMG_BUCKET).list('', { limit: 100, offset: page * 100, sortBy: { column: 'name', order: 'asc' } })
    if (error) throw error
    if (!data || !data.length) break
    files.push(...data.filter(f => f.name && f.id !== null && !f.name.startsWith('.')))   // bỏ thư mục, file ẩn
    if (data.length < 100) break
  }
  return files
}
function loadJSZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip)
  return new Promise((ok, fail) => {
    const s = document.createElement('script')
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'
    s.onload = () => window.JSZip ? ok(window.JSZip) : fail(new Error('Không tải được bộ nén ZIP'))
    s.onerror = () => fail(new Error('Không tải được bộ nén ZIP — kiểm tra kết nối mạng'))
    document.head.appendChild(s)
  })
}
// Blob → dữ liệu thô. Safari iOS 13 trở về trước chưa có blob.arrayBuffer() → đọc bằng FileReader
function blobBytes(b) {
  if (typeof b.arrayBuffer === 'function') return b.arrayBuffer().then(x => new Uint8Array(x))
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(new Uint8Array(r.result)); r.onerror = () => no(r.error); r.readAsArrayBuffer(b) })
}
async function downloadImagesZip(onProgress) {
  const [JSZip, files] = await Promise.all([loadJSZip(), listAllImages()])
  if (!files.length) return { count: 0, failed: [] }
  const zip = new JSZip(), failed = []
  let done = 0
  const work = [...files]
  const worker = async () => {                              // tải 4 ảnh cùng lúc
    for (let f = work.shift(); f; f = work.shift()) {
      try {
        const { data, error } = await supabase.storage.from(IMG_BUCKET).download(f.name)
        if (error || !data) throw error || new Error('trống')
        zip.file(f.name, await blobBytes(data))                   // dữ liệu thô: mọi trình duyệt đều nén được
      } catch { failed.push(f.name) }
      onProgress?.(++done, files.length)
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()])
  zip.file('HUONG_DAN_KHOI_PHUC_ANH.txt',
    'Ảnh sản phẩm Linh Mai — sao lưu ngày ' + new Date().toLocaleDateString('vi-VN') + '\n' +
    'Số ảnh: ' + (files.length - failed.length) + (failed.length ? ' (thiếu ' + failed.length + ': ' + failed.join(', ') + ')' : '') + '\n\n' +
    'Khôi phục: mở app → Home → Sao lưu dữ liệu → "Khôi phục ảnh từ file .zip" → chọn file này.\n' +
    'App chỉ thêm ảnh còn thiếu, ảnh đang có giữ nguyên.\n' +
    'Dữ liệu sản phẩm (file .json) đã ghi đường dẫn theo đúng tên file, nên tải lên xong là ảnh tự hiện lại.\n')
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' })   // ảnh JPEG đã nén sẵn: chỉ gom, không nén lại — nhanh, đỡ tốn pin
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
  a.download = 'chimai_anh_' + new Date().toISOString().slice(0, 10) + '.zip'; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  return { count: files.length - failed.length, failed }
}

// ── KHÔI PHỤC ẢNH từ file .zip ở trên ──
// Chỉ THÊM ảnh còn thiếu trong kho (so theo tên file) — ảnh đang có giữ nguyên, không ghi đè.
const IMG_MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic' }
const extOf = n => (n.split('.').pop() || '').toLowerCase()
async function restoreImagesZip(file, onProgress) {
  const JSZip = await loadJSZip()
  let zip
  try { zip = await JSZip.loadAsync(await blobBytes(file)) }                 // đọc thô trước: mọi trình duyệt đều giải nén được
  catch { throw new Error('File không phải .zip ảnh sao lưu') }
  const entries = Object.values(zip.files).filter(f => {
    const base = f.name.split('/').pop()
    return !f.dir && base && !base.startsWith('.') && !f.name.startsWith('__MACOSX') && IMG_MIME[extOf(base)]
  })
  if (!entries.length) throw new Error('Trong file không có ảnh nào')
  const have = new Set((await listAllImages()).map(f => f.name))
  const todo = entries.filter(f => !have.has(f.name.split('/').pop()))
  const failed = []
  let done = 0, added = 0
  onProgress?.(0, todo.length)
  const work = [...todo]
  const worker = async () => {                              // tải lên 3 ảnh cùng lúc
    for (let f = work.shift(); f; f = work.shift()) {
      const name = f.name.split('/').pop()
      try {
        const blob = new Blob([await f.async('uint8array')], { type: IMG_MIME[extOf(name)] })
        const { error } = await supabase.storage.from(IMG_BUCKET).upload(name, blob, { upsert: false, contentType: IMG_MIME[extOf(name)] })
        if (error && !/exists|duplicate/i.test(error.message)) throw error
        if (!error) added++
      } catch { failed.push(name) }
      onProgress?.(++done, todo.length)
    }
  }
  await Promise.all([worker(), worker(), worker()])
  return { skipped: entries.length - todo.length, added, failed }
}

// Bảng gắn với từng máy, tự tạo lại — không khôi phục (danh sách máy nhận thông báo, nhật ký đã gửi)
const SKIP_RESTORE = ['viec_push_subs', 'viec_push_sent']

// Thanh dung lượng: xanh dưới 70%, vàng 70-90%, đỏ trên 90%
function UsageBar({ label, used, limit, extra, err }) {
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0
  const color = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'
  const text  = pct >= 90 ? 'text-red-600' : pct >= 70 ? 'text-amber-600' : 'text-green-600'
  return (
    <div>
      <div className="flex justify-between items-baseline mb-1">
        <span className="text-xs text-gray-600">{label}</span>
        <span className={`text-xs font-semibold ${text}`}>
          {fmtBytes(used)} / {fmtBytes(limit)}
        </span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(pct, 1)}%` }} />
      </div>
      <div className="flex justify-between mt-0.5">
        <span className="text-[10px] text-gray-400">{extra || ''}</span>
        <span className="text-[10px] text-gray-400">{pct < 0.1 ? 'dưới 0,1%' : pct.toFixed(1) + '%'}</span>
      </div>
      {err && <p className="text-[10px] text-amber-600 mt-1">{err}</p>}
    </div>
  )
}

export default function Home({ onNavigate, activeModules, email }) {
  const toast = useToast()

  // Ba con số đầu ngày: tiền đang có, quán hôm nay, việc hôm nay. Chỗ nào chưa đọc được thì ẩn chỗ đó
  const [tien, setTien] = useState(null), [quan, setQuan] = useState(null), [viecNay, setViecNay] = useState(null)
  const lanTai = useRef(0)
  useEffect(() => {
    const tai = () => {
      const lan = ++lanTai.current, moi = f => v => { if (lan === lanTai.current) f(v) }          // lần đọc cũ về muộn thì bỏ
      const nay = new Date(), n = getLocalDateString(nay), who = getWho()
      // Tới hết tháng, cùng cách tính với số "Tiền đang có" ở Thu Chi (khoản ghi trước cho ngày tới cũng tính)
      getBalanceAt(getLocalDateString(new Date(nay.getFullYear(), nay.getMonth() + 1, 0))).then(moi(setTien)).catch(() => {})
      nguon.taiSo().then(moi(d => { const h = homNayVN(); setQuan(d?.layLuc ? { ...baoCao(d.so, d, h, h, h), layLuc: d.layLuc } : null) })).catch(() => {})
      if (who) loadAll(who).then(moi(d => {
        const u = upcoming(d.tasks, n)
        const hang = (d.orders || []).filter(o => !o.received_at && o.eta && o.eta <= n).map(o => ({ t: { id: 'o' + o.id, title: '📦 ' + o.title }, date: o.eta }))   // hàng đặt tới hẹn: tính như tab Việc
        const tre = [...u.late, ...hang.filter(x => x.date < n)], hn = [...u.today, ...hang.filter(x => x.date === n)]
        setViecNay({ tre: tre.length, nay: hn.length, ds: [...tre.map(x => ({ ...x, tre: true })), ...hn].slice(0, 3) })
      })).catch(() => {})
    }
    tai()
    // Có số mới (đọc nền xong) hoặc quay lại app: đọc lại, không để số cũ mang chữ "hôm nay"
    const hien = () => { if (document.visibilityState === 'visible') tai() }
    const go = onFresh(tai); document.addEventListener('visibilitychange', hien)
    return () => { lanTai.current++; go(); document.removeEventListener('visibilitychange', hien) }
  }, [])
  const d_ = v => Math.round(v || 0).toLocaleString('vi-VN') + 'đ'
  const [moHe, setMoHe] = useState(false)

  // Password states
  const [moSaoLuu, setMoSaoLuu] = useState(false)
  const [showSecurity, setShowSecurity] = useState(false)
  const [showUsage,  setShowUsage]  = useState(false)
  const [usage,      setUsage]      = useState(null)
  const [usageLoad,  setUsageLoad]  = useState(false)

  const fetchUsage = async (force = false) => {
    setUsageLoad(true)
    try { setUsage(await loadUsage({ force })) }
    catch (e) {
      setUsage({ db: { ok:false, message: e.message, tables: [], total: 0 },
                 storage: { ok:false, bytes:0, files:0 } })
    } finally { setUsageLoad(false) }
  }

  // Hiện ngay khi vào Home: lấy bản đã nhớ trong máy trước cho nhanh,
  // hết hạn 12 tiếng thì tự tính lại nền.
  useEffect(() => {
    const cached = readUsageCache()
    if (cached) setUsage(cached)
    if (!cached || cached.stale) fetchUsage()
  }, [])
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [pwLoading, setPwLoading] = useState(false)

  // Backup states
  const [backupLoading, setBackupLoading] = useState(false)
  const [imgProgress, setImgProgress] = useState(null)    // { done, total } khi đang tải ảnh
  const [imgRestore, setImgRestore] = useState(null)      // { done, total } khi đang khôi phục ảnh

  // Module cards (giữ nguyên)
  const modules = [
    { id: 'jewelry',  label: 'Trang sức', sub: 'Kho, bán, nhập hàng' },
    { id: 'expenses', label: 'Thu Chi',   sub: 'Tiền vào, tiền ra, thẻ' },
    { id: 'lab',      label: 'Lab',   sub: 'Công thức và kho' },
  ]
  const visibleModules = [
    ...modules.filter(m => activeModules.includes(m.id)),
    { id: 'tqd', label: 'Tứ Quý Đường', sub: 'Báo cáo của quán' },
  ]
  const nay = new Date(), am = lunarOf(getLocalDateString(nay))
  const ngayChu = `${['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][nay.getDay()]}, ${nay.getDate()}/${nay.getMonth() + 1}`

  // ============================================
  // ĐỔI MẬT KHẨU
  // ============================================
  const handleChangePassword = async () => {
    if (!currentPw) { toast.error('Nhập mật khẩu hiện tại'); return }
    if (!newPw) { toast.error('Nhập mật khẩu mới'); return }
    if (newPw.length < 8) { toast.error('Mật khẩu mới tối thiểu 8 ký tự'); return }
    if (newPw !== confirmPw) { toast.error('Xác nhận mật khẩu không khớp'); return }

    setPwLoading(true)
    try {
      await changePasswordChecked(currentPw, newPw)
      toast.success('Đã đổi mật khẩu thành công!')
      setCurrentPw(''); setNewPw(''); setConfirmPw(''); setShowSecurity(false)
    } catch (err) {
      toast.error(err.message)
    } finally { setPwLoading(false) }
  }

  const handleLogout = async () => {
    if (!confirm('Đăng xuất khỏi máy này?')) return
    await signOut()
  }

  // ============================================
  // BACKUP
  // ============================================
  const handleImageBackup = async () => {
    if (imgProgress) return
    setImgProgress({ done: 0, total: 0 })
    try {
      const r = await downloadImagesZip((done, total) => setImgProgress({ done, total }))
      if (!r.count && !r.failed.length) toast.success('Chưa có ảnh nào để sao lưu')
      else if (r.failed.length) toast.error(`Đã tải ${r.count} ảnh · ${r.failed.length} ảnh lỗi (ghi trong file hướng dẫn)`)
      else toast.success(`✓ Đã tải ${r.count} ảnh (.zip)`)
    } catch (err) { toast.error('Lỗi tải ảnh: ' + (err?.message || err)) }
    finally { setImgProgress(null) }
  }

  const handleImageRestore = () => {
    if (imgRestore) return
    const input = document.createElement('input')
    input.type = 'file'; input.accept = '.zip,application/zip'
    input.onchange = async e => {
      const file = e.target.files?.[0]
      if (!file) return
      setImgRestore({ done: 0, total: 0 })
      try {
        const r = await restoreImagesZip(file, (done, total) => setImgRestore({ done, total }))
        const msg = `Thêm ${r.added} ảnh · ${r.skipped} ảnh đã có sẵn (giữ nguyên)`
        if (r.failed.length) toast.error(`${msg} · ${r.failed.length} ảnh lỗi: ${r.failed.slice(0, 3).join(', ')}${r.failed.length > 3 ? '…' : ''}`)
        else toast.success('✓ ' + msg)
      } catch (err) { toast.error('Lỗi khôi phục ảnh: ' + (err?.message || err)) }
      finally { setImgRestore(null) }
    }
    input.click()
  }

  const handleBackup = async () => {
    setBackupLoading(true)
    try {
      const backup = { version: '2.5', created_at: new Date().toISOString(), tables: {} }
      const failedTables = []

      // Supabase trả tối đa 1000 dòng mỗi lần gọi — phải lấy theo từng trang,
      // nếu không bảng nhiều dòng sẽ bị cắt mà không báo gì.
      const allTables = await getAllTables()
      for (const table of allTables) {
        try {
          backup.tables[table] = await fetchAllRows(table)
        } catch {
          failedTables.push(table)
        }
      }

      backup.localStorage = { order_tracker_settings: localStorage.getItem('order_tracker_settings') }
      backup.failed_tables = failedTables

      // Có bảng không lấy được → hỏi trước khi tải file thiếu
      if (failedTables.length > 0) {
        const ok = confirm(
          `Không đọc được ${failedTables.length} bảng:\n${failedTables.join(', ')}\n\n` +
          `File backup sẽ THIẾU các bảng này. Vẫn tải về?`
        )
        if (!ok) { toast.error('Đã huỷ backup'); return }
      }

      const d = new Date()
      const stamp = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `chimai_backup_${stamp}.json`
      document.body.appendChild(a); a.click(); document.body.removeChild(a)
      URL.revokeObjectURL(url)

      const totalRows = Object.values(backup.tables).reduce((s, t) => s + t.length, 0)
      const okCount   = Object.keys(backup.tables).length
      if (failedTables.length > 0)
        toast.error(`Backup thiếu ${failedTables.length} bảng — ${okCount} bảng, ${totalRows} dòng`)
      else
        toast.success(`✓ Đã tải backup: ${okCount} bảng, ${totalRows} dòng`)
    } catch (err) { toast.error('Lỗi backup: ' + err.message) }
    finally { setBackupLoading(false) }
  }

  // ============================================
  // RESTORE
  // ============================================
  const handleRestore = async () => {
    const input = document.createElement('input')
    input.type = 'file'; input.accept = '.json'
    input.onchange = async (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      if (!confirm('⚠️ CẢNH BÁO: Restore sẽ GHI ĐÈ toàn bộ dữ liệu hiện tại!\n\nBạn chắc chắn muốn tiếp tục?')) return

      setBackupLoading(true)
      try {
        const text = await file.text()
        const backup = JSON.parse(text)
        if (!backup.tables || !backup.version) { toast.error('File backup không hợp lệ'); return }

        const restoreOrder = [
          'settings', 'app_config', 'customers', 'products',
          'orders', 'deliveries', 'payments',
          'ingredients', 'formulas', 'formula_ingredients',
          'lab_batches', 'lab_notes', 'ingredient_imports', 'ingredient_exports',
          'jewelry_trips', 'jewelry', 'jewelry_sales', 'jewelry_mounts', 'jewelry_intakes',
          'stocks', 'stock_transactions', 'dividends', 'expense_cards', 'expense_accounts', 'transactions',
          'viec_projects', 'viec_tasks', 'viec_daily', 'viec_logs', 'viec_orders',
          'viec_note_books', 'viec_notes'          // ghi chú: mỗi người chỉ khôi phục ghi chú CỦA MÌNH (hàm restore_table lo)
        ]
        // Bảng có trong file backup nhưng không nằm trong thứ tự trên → khôi phục cuối
        Object.keys(backup.tables || {}).forEach(t => { if (!restoreOrder.includes(t)) restoreOrder.push(t) })

        // Cảnh báo nếu file backup vốn đã thiếu bảng
        if (backup.failed_tables?.length > 0) {
          const ok = confirm(
            `File backup này THIẾU ${backup.failed_tables.length} bảng:\n` +
            `${backup.failed_tables.join(', ')}\n\n` +
            `Khôi phục sẽ không có dữ liệu các bảng đó. Tiếp tục?`
          )
          if (!ok) { toast.error('Đã huỷ khôi phục'); return }
        }

        // ── Lớp 1: tự sao lưu hiện trạng trước khi động vào gì ──
        // Nếu khôi phục hỏng giữa chừng, bạn vẫn còn file này để quay lại.
        try {
          const safety = { version: '2.5', created_at: new Date().toISOString(),
                           note: 'Tự sao lưu trước khi khôi phục', tables: {} }
          for (const tbl of await getAllTables()) {
            try {
              const rows = await fetchAllRows(tbl)
              if (rows.length) safety.tables[tbl] = rows
            } catch {}
          }
          const d0 = new Date()
          const st = `${d0.getFullYear()}${String(d0.getMonth()+1).padStart(2,'0')}${String(d0.getDate()).padStart(2,'0')}_${String(d0.getHours()).padStart(2,'0')}${String(d0.getMinutes()).padStart(2,'0')}`
          const b0 = new Blob([JSON.stringify(safety)], { type: 'application/json' })
          const u0 = URL.createObjectURL(b0)
          const a0 = document.createElement('a')
          a0.href = u0; a0.download = `chimai_TRUOC-KHI-KHOIPHUC_${st}.json`
          document.body.appendChild(a0); a0.click(); document.body.removeChild(a0)
          URL.revokeObjectURL(u0)
        } catch {
          if (!confirm('Không tự sao lưu được hiện trạng.\n\nVẫn tiếp tục khôi phục?')) {
            toast.error('Đã huỷ khôi phục'); return
          }
        }

        // ── Lớp 2: khôi phục từng bảng trong một giao dịch ──
        let restored = 0
        const failed = []
        let useRpc = true

        for (const table of restoreOrder) {
          const rows = backup.tables[table]
          if (!rows || rows.length === 0) continue
          if (SKIP_RESTORE.includes(table)) continue                // gắn với từng máy, tự tạo lại

          if (useRpc) {
            // Hàm restore_table xoá và chèn cùng lúc.
            // Lỗi ở bất kỳ đâu → database tự quay lui, dữ liệu cũ còn nguyên.
            const { data, error } = await supabase.rpc('restore_table', {
              p_table: table, p_rows: rows,
            })
            if (!error) { restored += data?.rows ?? rows.length; continue }

            // Chưa cài hàm trong database → chuyển sang cách cũ cho mọi bảng
            if (/function .*restore_table.* does not exist|PGRST202/i.test(error.message || '')) {
              useRpc = false
            } else if (/không được phép/i.test(error.message || '')) {
              // Bảng ngoài danh sách của hàm giao dịch → dùng đường dự phòng cho riêng bảng này
            } else {
              failed.push(`${table} (${(error.message || '').slice(0, 60)})`)
              continue
            }
          }

          // ── Đường lui: ghi thử 1 dòng trước khi xoá ──
          // Dùng upsert: dòng đó thường vẫn còn trong database với cùng mã,
          // chèn mới sẽ báo trùng khoá và bảng bị bỏ qua oan.
          const { error: probeErr } = await supabase.from(table).upsert(rows.slice(0, 1))
          if (probeErr) { failed.push(`${table} (${probeErr.message.slice(0, 60)})`); continue }
          try {
            if (table === 'settings') await supabase.from(table).delete().neq('key', '')
            else await supabase.from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000')
            let okRows = 0
            for (let i = 0; i < rows.length; i += 500) {
              const { error } = await supabase.from(table).insert(rows.slice(i, i + 500))
              if (error) { failed.push(`${table} dòng ${i + 1}+ (${error.message.slice(0, 50)})`); break }
              okRows += Math.min(500, rows.length - i)
            }
            restored += okRows
          } catch (e) {
            failed.push(`${table} (${e.message?.slice(0, 60) || 'lỗi không rõ'})`)
          }
        }

        if (backup.localStorage?.order_tracker_settings) {
          localStorage.setItem('order_tracker_settings', backup.localStorage.order_tracker_settings)
        }

        if (failed.length > 0) {
          alert(
            `Khôi phục xong nhưng có ${failed.length} lỗi:\n\n${failed.join('\n')}\n\n` +
            `Đã khôi phục ${restored} dòng.\n` +
            `File "chimai_TRUOC-KHI-KHOIPHUC_..." vừa tải về giữ nguyên hiện trạng cũ — ` +
            `dùng nó nếu cần quay lại.`
          )
          toast.error(`Khôi phục ${restored} dòng, ${failed.length} lỗi`)
        } else {
          toast.success(`✓ Đã khôi phục ${restored} dòng. Đang tải lại...`)
        }
        setTimeout(() => window.location.reload(), failed.length > 0 ? 3000 : 1500)
      } catch (err) { toast.error('Lỗi restore: ' + err.message) }
      finally { setBackupLoading(false) }
    }
    input.click()
  }

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="pb-4">
      {/* Đầu màn */}
      <div className="hd"><div className="hd-trong max-w-2xl mx-auto">
        <p className="hd-ngay">{ngayChu} · {am.day} tháng {am.month} âm lịch</p>
        <h1 className="hd-ten">Linh Mai</h1>
        {tien && <button className="hd-tien" onClick={() => onNavigate('expenses')}>
          <span className="hd-nhan">Tiền đang có</span>
          <b className="hd-so">{d_(tien.cash + tien.transfer)}</b>
          <span className="hd-phu">Tiền mặt {d_(tien.cash)}</span>
        </button>}
      </div></div>

      <div className="tam max-w-2xl mx-auto">
        <div className="luoi">
          {visibleModules.map(m => (
            <button key={m.id} onClick={() => onNavigate(m.id)} className="o" data-k={m.id}><span className="o-hinh"><Bieu k={m.id} size={32} /></span><span>{m.label}</span></button>
          ))}
        </div>

        {quan && <button className="the" onClick={() => onNavigate('tqd')}>
          <span className="the-dau"><b>Quán hôm nay</b><span>Số lúc {quan.layLuc}</span><ChevronRight size={16} /></span>
          <span className="quan"><Bieu k="tqd" size={30} /><span><small>Còn lại sau chi phí</small><strong>{d_(quan.conLai)}</strong></span></span>
          <span className="hai-so"><span><small>Doanh thu</small><b>{d_(quan.doanhThu)}</b></span><span><small>Chi phí</small><b>{d_(quan.chiPhi)}</b></span></span>
        </button>}

        {viecNay && <button className="the" onClick={() => onNavigate('viec')}>
          <span className="the-dau"><b>Việc hôm nay</b><span>{viecNay.tre ? `${viecNay.tre} việc quá hạn` : viecNay.nay ? `${viecNay.nay} việc` : 'Không có việc'}</span><ChevronRight size={16} /></span>
          {viecNay.ds.map(x => <span className="viec-d" key={x.t.id + x.date}><i className={x.tre ? 'tre' : ''} />{x.t.title}<em>{x.tre ? 'Quá hạn' : 'Hôm nay'}</em></span>)}
        </button>}

        <button className="the he-nut" onClick={() => setMoHe(!moHe)} aria-expanded={moHe}><Bieu k="ket" size={26} /><span><b>Cài đặt và sao lưu</b><small>Mật khẩu, dung lượng, tải dữ liệu về máy</small></span><ChevronIcon open={moHe} /></button>
      </div>

      {/* ============================================ */}
      {/* HỆ THỐNG: Bảo mật + Backup */}
      {/* ============================================ */}
      <div hidden={!moHe} className="max-w-2xl mx-auto px-4 mt-3 space-y-3">

        {/* Dung lượng đã dùng */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-4 pt-3.5 pb-3 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                <Database size={16} className="text-purple-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800">Dung lượng đã dùng</p>
                <p className="text-xs text-gray-500">
                  {usageLoad && !usage ? 'Đang tính...' : 'Gói miễn phí Supabase'}
                </p>
              </div>
              {usage && (
                <button onClick={() => fetchUsage(true)} disabled={usageLoad}
                  className="text-[11px] text-purple-600 font-medium px-2 py-1 active:scale-95">
                  {usageLoad ? '...' : 'Tính lại'}
                </button>
              )}
            </div>

            {usage && (
              <>
                <UsageBar label="Dữ liệu (database)" used={usage.db.total} limit={USAGE_LIMITS.db}
                  err={!usage.db.ok ? 'Cần chạy migration_usage.sql để xem số thật' : null}/>
                <UsageBar label="Ảnh (storage)" used={usage.storage.bytes} limit={USAGE_LIMITS.storage}
                  extra={usage.storage.ok ? `${usage.storage.files} ảnh` : null}
                  err={!usage.storage.ok ? usage.storage.message : null}/>

                {(() => {
                  const dp = usage.db.total / USAGE_LIMITS.db * 100
                  const sp = usage.storage.bytes / USAGE_LIMITS.storage * 100
                  const p  = Math.max(dp, sp)
                  if (p < 70) return null
                  return (
                    <div className={`px-3 py-2 rounded-xl text-[11px] leading-relaxed
                      ${p >= 90 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>
                      {p >= 90 ? '🔴' : '🟡'} {sp >= dp ? 'Kho ảnh' : 'Dữ liệu'} đã dùng {p.toFixed(0)}%.
                      {sp >= dp
                        ? ' Xoá ảnh của sản phẩm đã bán hết, hoặc nâng gói Supabase.'
                        : ' Cân nhắc xoá dữ liệu cũ hoặc nâng gói Supabase.'}
                    </div>
                  )
                })()}
              </>
            )}
          </div>

          <button onClick={() => setShowUsage(!showUsage)}
            className="w-full flex items-center justify-center gap-1 py-2 border-t border-gray-100
              text-[11px] text-gray-500 active:bg-gray-50">
            {showUsage ? 'Ẩn chi tiết' : 'Xem chi tiết từng bảng'}
            <ChevronIcon open={showUsage} />
          </button>

          {showUsage && (
            <div className="px-4 pb-4 space-y-3 border-t border-gray-100 pt-3">
              {usage && (
                <>
                  {usage.db.ok && usage.db.tables.length > 0 && (
                    <div className="bg-gray-50 rounded-xl px-3 py-2">
                      <div className="space-y-0.5 max-h-60 overflow-y-auto">
                        {usage.db.tables.filter(t => t.bytes > 0).map(t => (
                          <div key={t.name} className="flex justify-between text-[10px] py-0.5 border-b border-gray-200 last:border-0">
                            <span className="font-mono text-gray-700 truncate">{t.name}</span>
                            <span className="text-gray-400 flex-shrink-0 ml-2">
                              {t.rows > 0 ? `~${t.rows} dòng · ` : ''}{fmtBytes(t.bytes)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Đổi mật khẩu - Collapsible */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <button onClick={() => setShowSecurity(!showSecurity)}
            className="w-full flex items-center gap-3 px-4 py-3.5 active:bg-gray-50">
            <div className="w-9 h-9 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
              <Lock size={16} className="text-purple-600" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-medium text-gray-800">Đổi mật khẩu</p>
              <p className="text-xs text-gray-400 truncate">{email ? `Đang đăng nhập: ${email}` : 'Mật khẩu & đăng xuất'}</p>
            </div>
            <ChevronIcon open={showSecurity} />
          </button>

          {showSecurity && (
            <div className="px-4 pb-4 space-y-3 border-t border-gray-100 pt-3">
              {/* Mật khẩu hiện tại */}
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Mật khẩu hiện tại</label>
                <div className="relative">
                  <input type={showPw ? 'text' : 'password'} value={currentPw}
                    onChange={e => setCurrentPw(e.target.value)} placeholder="Nhập mật khẩu hiện tại"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm pr-10" />
                  <button onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Mật khẩu mới */}
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Mật khẩu mới</label>
                <input type={showPw ? 'text' : 'password'} value={newPw}
                  onChange={e => setNewPw(e.target.value)} placeholder="Tối thiểu 8 ký tự"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm" />
              </div>

              {/* Xác nhận */}
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Xác nhận mật khẩu mới</label>
                <input type={showPw ? 'text' : 'password'} value={confirmPw}
                  onChange={e => setConfirmPw(e.target.value)} placeholder="Nhập lại mật khẩu mới"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm" />
              </div>

              <button onClick={handleChangePassword} disabled={pwLoading || !currentPw || !newPw}
                className="w-full py-3 bg-purple-500 text-white font-bold rounded-xl text-sm shadow-md disabled:opacity-50 active:scale-98 transition-transform">
                {pwLoading ? 'Đang xử lý...' : 'Đổi mật khẩu'}
              </button>
              <button onClick={handleLogout}
                className="w-full py-3 border border-gray-200 text-gray-600 font-medium rounded-xl text-sm flex items-center justify-center gap-2 active:scale-98 transition-transform">
                <LogOut size={16} /> Đăng xuất khỏi máy này
              </button>
            </div>
          )}
        </div>

        {/* Backup */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <button onClick={() => setMoSaoLuu(!moSaoLuu)} className="w-full flex items-center gap-3 px-4 py-3.5 active:bg-gray-50">
            <div className="w-9 h-9 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
              <Download size={16} className="text-purple-600" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-medium text-gray-800">Sao lưu dữ liệu</p>
              <p className="text-xs text-gray-500">Tải về máy, phục hồi khi cần</p>
            </div>
            <ChevronIcon open={moSaoLuu} />
          </button>
          {moSaoLuu && <div className="px-4 pb-4 space-y-2 border-t border-gray-100 pt-3">
            <button onClick={handleBackup} disabled={backupLoading}
              className="w-full py-3 bg-purple-500 text-white font-medium rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-50 active:scale-98 transition-transform">
              <Download size={16} />
              {backupLoading ? 'Đang tải...' : 'Tải backup (.json)'}
            </button>
            <button onClick={handleImageBackup} disabled={!!imgProgress}
              className="w-full py-3 bg-purple-50 text-purple-700 font-medium rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-60 active:scale-98 transition-transform">
              📷 {imgProgress ? (imgProgress.total ? `Đang tải ảnh ${imgProgress.done}/${imgProgress.total}…` : 'Đang đọc danh sách ảnh…') : 'Tải ảnh sao lưu (.zip)'}
            </button>
            <p className="text-xs text-gray-500 text-center">File .json giữ dữ liệu · file .zip giữ ảnh sản phẩm — nên tải cả hai</p>
            <button onClick={handleRestore} disabled={backupLoading}
              className="w-full py-3 border border-orange-300 text-orange-700 font-medium rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-50 active:scale-98 transition-transform">
              <Upload size={16} />
              Phục hồi từ file backup
            </button>
            <p className="text-xs text-gray-500 text-center">⚠️ Phục hồi sẽ ghi đè toàn bộ dữ liệu hiện tại</p>
            <button onClick={handleImageRestore} disabled={!!imgRestore}
              className="w-full py-3 border border-gray-200 text-gray-700 font-medium rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-60 active:scale-98 transition-transform">
              📷 {imgRestore ? (imgRestore.total ? `Đang tải ảnh lên ${imgRestore.done}/${imgRestore.total}…` : 'Đang đọc file ảnh…') : 'Khôi phục ảnh từ file .zip'}
            </button>
            <p className="text-xs text-gray-500 text-center">Chỉ thêm ảnh còn thiếu — ảnh đang có giữ nguyên</p>
          </div>}
        </div>
      </div>

      {/* Version */}
      <div className="max-w-2xl mx-auto px-4 mt-4 text-center">
        <p className="text-xs text-gray-400">Linh Mai v2.4 · Phát Tài Phát Lộc<br />Biểu tượng: Phosphor, IconPark, Font Awesome, Streamline, Solar</p>
      </div>
    </div>
  )
}

// Chevron helper
function ChevronIcon({ open }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}>
      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
