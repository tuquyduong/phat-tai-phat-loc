// ============================================
// TAB VIỆC — Lịch âm dương, To-do, Daily, ngày trai
// Màn chính chỉ có lịch; bấm ngày mở bảng chi tiết.
// ============================================
import Bieu from '../components/shared/Bieu'
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { onFresh } from '../lib/offline'
import {
  useToast } from '../components/Toast'
import { getLocalDateString } from '../lib/helpers'
import { lunarOf, isTraiDay, isMakeupDay, hairOf } from '../lib/lunar'
import {
  PEOPLE, PARENTS, isKid, INI, nameOf, shareOf, otherOf, getWho, setWho, hasPin, setPin, checkPin, getCfg, saveCfg, DEFAULT_CFG, loadAll, createTask, updateTask, deleteTask, toggleTask, saveDaily, startTimer, stopTimer, toggleTick, saveProject, deleteProject, setProjectShared, projectProgress, projectGroups, addManual, deleteLog, quickSteps, saveOrder, deleteOrder, trackingCodes, trackUrl, orderFlag, orderSummary, addDays, daysBetween, isDailyDay, dailyProgress, runningLog, looksForgotten, upcoming, periodStats, parseGroupLines, nextPlanTask, planFlags, groupRenames, renameGroupTasks, hasCycle, cyclePhase, cycleEvents, cycleRounds, isRolling, rollNext, planProgress, parseGoalLine, jobProgress, normalizeGroups } from '../lib/viec'
import { isSeries, occurrencesBetween, nextOccurrences, isDoneOn, describe, UNITS } from '../lib/recur'
import { loadLinks, getLinkPrefs, saveLinkPrefs, linkMarks, linkGroups, DEFAULT_LINKS } from '../lib/viecLinks'
import { signOut, changePasswordChecked } from '../lib/auth'
import GhiChu from './GhiChu'
import { countNew, listNotes, plain, preview as notePreview, roleOf as noteRole } from '../lib/notes'
import { pushSupport, enablePush, disablePush, isRegistered, sendTest, moveSubscription, getPrefs, savePrefs, DEFAULT_PREFS } from '../lib/viecPush'

const WD = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const WD_FULL = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
const AVA = { linh: 'bg-blue-100 text-blue-800', mai: 'bg-pink-100 text-pink-800', choo: 'bg-emerald-100 text-emerald-800', moon: 'bg-amber-100 text-amber-800' }
const EMOJI = ['📿', '💻', '📖', '🀄', '🧪', '🧘', '🏃', '💪', '🍵', '📸', '💰', '🎯', '📚', '💧', '⭐']
const COLORS = ['#7F77DD', '#378ADD', '#1D9E75', '#639922', '#EF9F27', '#D85A30', '#D4537E', '#888780',
                '#3C3489', '#185FA5', '#0F6E56', '#5DCAA5', '#BA7517', '#E24B4A', '#993556', '#444441']
const pdate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
const dm = s => { const d = pdate(s); return `${d.getDate()}/${d.getMonth() + 1}` }
const du = m => m >= 60 ? Math.floor(m / 60) + 'g' + (m % 60 ? String(m % 60).padStart(2, '0') : '') : m + 'p'
const hhmm = iso => { const d = new Date(iso); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }
const lunarLabel = L => L.day === 1 ? `1/${L.month}` : L.day === 15 ? 'Rằm' : L.day


// Khung ngày lịch tháng hiển thị (bắt đầu Thứ Hai, 5–6 tuần)
function gridRange(month) {
  const [y, m] = month.split('-').map(Number)
  const first = new Date(y, m - 1, 1), start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7))
  const cells = []
  for (let i = 0; i < 42; i++) { const d = new Date(start); d.setDate(start.getDate() + i); if (i >= 35 && d.getMonth() !== m - 1) break; cells.push(d) }
  return cells
}


// Giá trị Daily theo kiểu: phút (bấm giờ) hoặc số lượng kèm đơn vị (đếm)
const dval = (d, v) => d.kind === 'count' ? `${Number(v).toLocaleString('vi-VN')}${d.unit ? ' ' + d.unit : ''}` : du(v)


// ── Tiếng báo hết giờ (khi app đang mở) ──
let audioCtx = null
function unlockAudio() {
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume() } catch { /* máy không hỗ trợ */ }
}
function beep() {
  try {
    if (!audioCtx) return
    ;[0, 0.35, 0.7].forEach(t => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain()
      o.type = 'sine'; o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination)
      const s = audioCtx.currentTime + t
      g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.35, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.25)
      o.start(s); o.stop(s + 0.26)
    })
    navigator.vibrate?.([200, 100, 200])
  } catch { /* bỏ qua */ }
}

function Ring({ pct, color, size = 44, label }) {
  const r = size / 2 - 4, C = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="flex-shrink-0" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E8E6E1" strokeWidth="5"/>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round"
        strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`}/>
      {label !== undefined && <text x={size / 2} y={size / 2} textAnchor="middle" dominantBaseline="central"
        style={{ fontSize: size > 50 ? 13 : 12, fontWeight: 600, fill: '#1F2937' }}>{label}</text>}
    </svg>
  )
}


// ── Khối giao diện nhỏ dùng chung (định nghĩa ở ngoài để React không dựng lại mỗi lần vẽ) ──
function Chip({ on, onClick, children, cls = '' }) {
  return <button onClick={onClick} className={`text-[13px] px-3 py-2 rounded-full whitespace-nowrap flex-shrink-0 ${on ? 'bg-purple-600 text-white font-semibold shadow-sm' : 'bg-gray-100 text-gray-600'} ${cls}`}>{children}</button>
}
function Switch({ on, onClick, label }) {
  return <button onClick={onClick} aria-label={label} aria-pressed={on}
    className={`w-12 h-7 rounded-full relative flex-shrink-0 transition-colors ${on ? 'bg-emerald-500' : 'bg-gray-300'}`}>
    <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`}/></button>
}
function SetRow({ title, sub, children }) {
  return <div className="flex items-center gap-3 py-3 border-b border-gray-100 last:border-0">
    <div className="flex-1"><div className="text-[15px] font-medium text-gray-800">{title}</div>{sub && <div className="text-xs text-gray-500">{sub}</div>}</div>{children}</div>
}
function UpRow({ t, date, tag, cls, onOpen, plan }) {
  return <button onClick={() => onOpen(t, date)} className="w-full flex items-center gap-2.5 py-3 border-b border-gray-100 last:border-0 text-left active:bg-gray-50">
    <span className={`text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap min-w-[72px] text-center ${cls}`}>{tag}</span>
    <span className="flex-1 min-w-0 text-sm text-gray-800">{t.title}{isSeries(t) && ' ↻'}{t.shared && ' 👥'}
      {plan && <span className="block text-[11px] font-semibold truncate" style={{ color: plan.color }}>{plan.emoji} {plan.name}</span>}</span>
    {t.due_time && <span className="text-xs text-gray-500">{t.due_time}</span>}
  </button>
}

// ── Chọn người + mã PIN (chỉ cho tab Việc; đăng nhập chính của app giữ nguyên) ──
function PinGate({ onDone }) {
  const toast = useToast()
  const [who, setWhoSel] = useState(null)
  const [mode, setMode] = useState('enter')       // enter | new | confirm
  const [pin, setPinVal] = useState(''), [first, setFirst] = useState('')
  const [busy, setBusy] = useState(false)
  const [fails, setFails] = useState(0), [lockUntil, setLockUntil] = useState(0)

  const choose = async w => {
    setWhoSel(w); setPinVal(''); setBusy(true)
    try { setMode((await hasPin(w)) ? 'enter' : 'new') } catch (e) { toast.error('Lỗi: ' + e.message) }
    setBusy(false)
  }
  const press = async k => {
    if (busy) return
    if (Date.now() < lockUntil) { toast.error(`Thử lại sau ${Math.ceil((lockUntil - Date.now()) / 1000)} giây`); return }
    const next = k === '⌫' ? pin.slice(0, -1) : (pin + k).slice(0, 4)
    setPinVal(next)
    if (next.length < 4) return
    setBusy(true)
    try {
      if (mode === 'enter') {
        if (await checkPin(who, next)) { setWho(who); onDone(who) }
        else {
          const n = fails + 1; setFails(n); setPinVal('')
          if (n >= 5) { setLockUntil(Date.now() + 30000); setFails(0); toast.error('Sai 5 lần — khoá 30 giây') }
          else toast.error(`Sai mã PIN (còn ${5 - n} lần)`)
        }
      } else if (mode === 'new') { setFirst(next); setMode('confirm'); setPinVal('') }
      else if (next === first) { await setPin(who, next); setWho(who); toast.success('Đã đặt mã PIN'); onDone(who) }
      else { toast.error('Hai lần nhập không khớp'); setMode('new'); setPinVal('') }
    } catch (e) { toast.error('Lỗi: ' + e.message); setPinVal('') }
    setBusy(false)
  }
  const title = !who ? 'Ai đang dùng?' : mode === 'enter' ? `Mã PIN của ${PEOPLE[who]}`
    : mode === 'new' ? `Đặt mã PIN cho ${PEOPLE[who]}` : 'Nhập lại để xác nhận'
  return (
    <div className="max-w-md mx-auto px-6 pt-16 text-center">
      <div className="text-2xl font-bold text-gray-800">📅 Việc</div>
      <div className="text-gray-500 mt-1 mb-6">{title}</div>
      <div className="flex gap-3">
        {PARENTS.map(k => [k, PEOPLE[k]]).map(([k, n]) => (
          <button key={k} onClick={() => choose(k)}
            className={`flex-1 bg-white rounded-2xl py-5 border-2 ${who === k ? 'border-purple-500' : 'border-transparent'} active:scale-95`}>
            <span className={`w-14 h-14 rounded-full mx-auto mb-2 flex items-center justify-center text-xl font-bold ${AVA[k]}`}>{INI[k]}</span>
            <span className="font-semibold text-gray-800">{n}</span>
          </button>
        ))}
      </div>
      {who && <>
        <div className="flex gap-4 justify-center my-7">
          {[0, 1, 2, 3].map(i => <span key={i} className={`w-3.5 h-3.5 rounded-full border-2 border-gray-400 ${i < pin.length ? 'bg-gray-800 border-gray-800' : ''}`}/>)}
        </div>
        <div className="grid grid-cols-3 gap-3 max-w-[260px] mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) => k === '' ? <span key={i}/> :
            <button key={i} onClick={() => press(k)} className="h-14 rounded-2xl bg-white text-2xl text-gray-800 active:bg-gray-100">{k}</button>)}
        </div>
        {mode !== 'enter' && <p className="text-xs text-gray-400 mt-5">Mã 4 số, chỉ dùng cho tab Việc. Máy này sẽ nhớ.</p>}
      </>}
    </div>
  )
}

export default function Viec({ onNavigate, account, go, onGoDone }) {
  const toast = useToast()
  const today = getLocalDateString()
  const kid = account?.role === 'viec'                       // tài khoản con: chỉ tab Việc, người dùng cố định
  const [who, setWhoState] = useState(() => kid ? account.who : getWho())
  const [data, setData] = useState({ tasks: [], daily: [], logs: [], projects: [], orders: [] })
  const [cfg, setCfgState] = useState(DEFAULT_CFG)
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('main')                // main | stat | set | daily | notes
  // Ghi chú theo TÀI KHOẢN đăng nhập (database khoá theo tài khoản), không theo người chọn bằng PIN
  const me = account?.who || who
  const [noteNew, setNoteNew] = useState(0)                 // số ghi chú người nhà mới chia sẻ / vừa sửa
  const [noteOpen, setNoteOpen] = useState(null)
  const [noteList, setNoteList] = useState([])              // cho ô 🔍 tìm kiếm
  const noteBadge = useCallback(() => { if (me) countNew(me).then(setNoteNew).catch(() => {}) }, [me])
  useEffect(() => { noteBadge() }, [noteBadge])
  useEffect(() => { const f = () => { if (document.visibilityState === 'visible') noteBadge() }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, [noteBadge])
  const [month, setMonth] = useState(today.slice(0, 7))
  const [sel, setSel] = useState(null)                    // ngày đang mở bảng chi tiết
  const [tab, setTab] = useState('up')
  const [now, setNow] = useState(Date.now())
  const [editDaily, setEditDaily] = useState(null)
  const [projId, setProjId] = useState(null)
  const [logFor, setLogFor] = useState(null)
  const [orderEdit, setOrderEdit] = useState(null)          // null | 'new' | đơn đang sửa
  const [dailyFrom, setDailyFrom] = useState('set')        // mở màn Daily từ đâu: 'set' | 'main'
  const [searchOpen, setSearchOpen] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [taskEdit, setTaskEdit] = useState(null)            // { id, iso } việc đang mở chi tiết
  const [flash, setFlash] = useState(null)                  // id Daily vừa mở từ thông báo → tô sáng vài giây
  const [undo, setUndo] = useState(null)                    // { id, iso, title } vừa tick nhanh — cho phép hoàn tác
  const undoTimer = useRef(null)               // Daily đang mở bảng nhập tay
  const [linkPrefs, setLinkPrefs] = useState(DEFAULT_LINKS)
  const [links, setLinks] = useState([])
  const [linkTick, setLinkTick] = useState(0)                // tăng để tải lại mốc khi quay lại app

  const loaded = useRef(false)
  const load = useCallback(async () => {
    if (!who) return
    if (!loaded.current) setLoading(true)
    try {
      const [d, c] = await Promise.all([loadAll(who), getCfg()])
      setData(d); setCfgState(c); loaded.current = true
    } catch (e) { toast.error('Lỗi tải dữ liệu: ' + e.message) }
    setLoading(false)
  }, [who])                                                // eslint-disable-line react-hooks/exhaustive-deps -- toast cố định, chỉ tải lại khi đổi người
  useEffect(() => { load() }, [load])
  useEffect(() => onFresh(() => { load(); if (who) getLinkPrefs(who).then(setLinkPrefs).catch(() => {}) }), [load, who])   // có số liệu mới → tải lại lặng lẽ
  // Mốc từ Trang sức & Lab cho khung lịch đang xem (chỉ đọc)
  useEffect(() => { if (who) getLinkPrefs(who).then(setLinkPrefs).catch(() => {}) }, [who])
  useEffect(() => {
    if (!who) return
    const cells = gridRange(month), from = getLocalDateString(cells[0]), to = getLocalDateString(cells[cells.length - 1])
    let alive = true
    loadLinks(from, to, kid ? { ...linkPrefs, jewelry: false, lab: false } : linkPrefs).then(ev => { if (alive) setLinks(ev) }).catch(() => {})
    return () => { alive = false }
  }, [who, month, linkPrefs, linkTick, kid])
  // Hai người dùng hai máy: quay lại app thì lấy dữ liệu mới nhất (việc chung người kia vừa thêm, ngày mới…)
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'visible' && !busy.current) { setNow(Date.now()); load(); setLinkTick(x => x + 1) } }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [load])

  const [pushLost, setPushLost] = useState(false)
  useEffect(() => {                                // đổi người trên máy này → thông báo đi theo người mới
    if (who) moveSubscription(who).catch(() => {})
  }, [who])
  useEffect(() => {                                // đã cho phép mà mất đăng ký (iPhone hay bị sau cập nhật) → nhắc bật lại
    if (!who || view !== 'main') return
    const sp = pushSupport()
    if (sp.supported && sp.permission === 'granted') isRegistered().then(r => setPushLost(!r)).catch(() => {})
    else setPushLost(false)
  }, [who, view])
  const running = useMemo(() => runningLog(data.logs, who), [data.logs, who])
  const timeupDone = useRef(new Set())                     // phiên đã báo hết giờ
  const reached = useMemo(() => {                          // Daily đang chạy đã đủ mục tiêu hôm nay chưa
    if (!running) return null
    const d = data.daily.find(x => x.id === running.daily_id)
    if (!d || d.kind !== 'time') return null
    const before = data.logs.filter(l => l.daily_id === d.id && l.day === running.day && l.end_at).reduce((a, l) => a + (l.minutes || 0), 0)
    const total = before + Math.max(0, (now - new Date(running.start_at)) / 60000)
    return { d, before, done: total >= d.target_min, overBy: total - d.target_min }
  }, [running, data.daily, data.logs, now])
  const marks = useMemo(() => linkMarks(links), [links])            // chỉ tính lại khi mốc đổi
  // 📦 trên lịch: ngày đặt + ngày dự kiến về của mọi đơn chưa nhận (đơn 'chưa rõ ngày về' vẫn thấy ở ngày đặt)
  const etaDays = useMemo(() => new Set(data.orders.filter(o => !o.received_at).flatMap(o => [o.order_date, o.eta].filter(Boolean))), [data.orders])
  useEffect(() => {                                       // vừa đủ giờ → kêu bíp + báo (chỉ khi trước đó chưa đủ)
    if (!reached?.done || reached.before >= reached.d.target_min || timeupDone.current.has(running.id)) return
    timeupDone.current.add(running.id)
    if (reached.overBy > 2) return                         // mở lại app khi đã quá giờ lâu: máy chủ đã báo, chỉ đổi dải trạng thái
    beep()
    toast.success(`⏰ Hết giờ: ${reached.d.name} đã đủ ${du(reached.d.target_min)}`)
  }, [reached?.done, running?.id])                         // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {                                       // việc đang mở bị xoá ở máy khác → đóng bảng chi tiết
    if (taskEdit && !loading && !data.tasks.some(x => x.id === taskEdit.id)) setTaskEdit(null)
  }, [taskEdit, loading, data.tasks])
  useEffect(() => {                                       // đồng hồ chạy thì cập nhật mỗi 15 giây
    if (!running) return
    const t = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(t)
  }, [running])
  useEffect(() => {                                       // mở bảng chi tiết thì khoá cuộn nền
    document.body.style.overflow = (sel || logFor || orderEdit || taskEdit || searchOpen || reviewOpen) ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [sel, logFor, orderEdit, taskEdit, searchOpen, reviewOpen])

  // ── thao tác dữ liệu: cập nhật tại chỗ, không tải lại cả trang ──
  const patch = (key, fn) => setData(d => ({ ...d, [key]: fn(d[key]) }))
  // Chống bấm hai lần khi mạng chậm: đang ghi thì bỏ qua lần bấm sau
  const busy = useRef(false)
  const run = async (fn, okMsg) => {
    if (busy.current) { toast.info('Đang lưu thao tác trước — bấm lại sau giây lát'); return }   // không chặn im lặng
    busy.current = true
    try { await fn(); if (okMsg) toast.success(okMsg) }
    catch (e) {
      const msg = String(e?.message || e)
      // Cột của bản cập nhật Kế hoạch chưa có → nói rõ cần chạy file SQL nào
      if (/goal|deadline|start_date|groups|project_id/.test(msg) && /column|schema cache/i.test(msg)) toast.error('Cần chạy migration_viec_6.sql trên Supabase để dùng Kế hoạch')
      else toast.error('Lỗi: ' + msg)
    }
    finally { busy.current = false }
  }

  const addTask = (fields) => run(async () => { const t = await createTask({ owner: who, ...fields }); patch('tasks', ts => [...ts, t]) })
  // Thêm nhiều việc: MỘT lệnh, lưu lần lượt — gửi nhiều lệnh cùng lúc sẽ bị cơ chế chống bấm đúp chặn mất
  // Trả về các việc CHƯA lưu được (mạng lỗi giữa chừng) để người dùng thêm lại đúng phần còn thiếu, không bị trùng
  const addTasks = async (list) => {
    let saved = 0
    await run(async () => {
      try { for (const fields of list) { const t = await createTask({ owner: who, ...fields }); patch('tasks', ts => [...ts, t]); saved++ } }
      catch (e) { throw new Error(`Đã thêm ${saved}/${list.length} việc, phần còn lại chưa lưu được (${e?.message || e}) — bấm Thêm lại`) }
    }, list.length > 1 ? `Đã thêm ${list.length} việc` : undefined)
    return list.slice(saved)
  }
  const editTask = (id, fields) => run(async () => { const t = await updateTask(id, fields); patch('tasks', ts => ts.map(x => x.id === id ? t : x)) })
  const removeTask = (id) => run(async () => { await deleteTask(id); patch('tasks', ts => ts.filter(x => x.id !== id)) }, 'Đã xoá')
  const tick = (task, iso) => run(async () => {
    const { updated } = await toggleTask(task, iso)
    patch('tasks', ts => ts.map(x => x.id === task.id ? updated : x))
  }, isRolling(task) && !task.done ? `✓ Xong · hẹn lần sau ${dm(rollNext(task, getLocalDateString()))}` : undefined)
  // Tick nhanh bằng vòng tròn: hiện "Hoàn tác" 5 giây phòng chạm nhầm
  const quickTick = (task, iso) => {
    const wasDone = isDoneOn(task, iso || task.due_date)
    tick(task, iso)
    clearTimeout(undoTimer.current)
    // lặp "sau khi xong": nhớ ngày hẹn cũ để Hoàn tác trả lại đúng như trước
    const prev = isRolling(task) && !task.done ? { due_date: task.due_date, done_dates: task.done_dates || [] } : null
    if (!wasDone) { setUndo({ id: task.id, iso, title: task.title, prev }); undoTimer.current = setTimeout(() => setUndo(null), 5000) }
    else setUndo(null)
  }
  const doUndo = () => {
    const t = data.tasks.find(x => x.id === undo?.id)
    clearTimeout(undoTimer.current); setUndo(null)
    if (t && undo.prev) return run(async () => { const u = await updateTask(t.id, undo.prev); patch('tasks', ts => ts.map(x => x.id === t.id ? u : x)) }, 'Đã hoàn tác')
    if (t && isDoneOn(t, undo.iso || t.due_date)) tick(t, undo.iso)
  }
  const openTask = (t, iso) => setTaskEdit({ id: t.id, iso: iso || t.due_date || null })
  // Bấm thông báo → mở đúng mục. Chờ tải xong dữ liệu (và chọn người) rồi mới xử lý.
  const goDone = useRef(null)
  useEffect(() => {
    if (!go || loading || !loaded.current || goDone.current === go.n) return
    goDone.current = go.n
    const [kind, id, iso] = String(go.go).split(':')
    setSearchOpen(false); setReviewOpen(false); setSel(null); setLogFor(null); setOrderEdit(null); setEditDaily(null)
    setView('main')
    if (kind === 'daily' && data.daily.some(d => d.id === id)) { setTaskEdit(null); setTab('daily'); setFlash(id) }
    else if (kind === 'task') { const t = data.tasks.find(x => x.id === id); setTaskEdit(t ? { id: t.id, iso: iso || t.due_date || null } : null) }
    onGoDone?.()
  }, [go, loading, data])                                  // eslint-disable-line react-hooks/exhaustive-deps -- chỉ chạy khi có yêu cầu mở mới
  useEffect(() => {                                        // cuộn tới thẻ Daily rồi tắt tô sáng sau 4 giây
    if (!flash) return
    const r = requestAnimationFrame(() => document.getElementById('daily-' + flash)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    const t = setTimeout(() => setFlash(null), 4000)
    return () => { cancelAnimationFrame(r); clearTimeout(t) }
  }, [flash, tab])
  const pullToday = t => run(async () => {                    // ＋ Hôm nay: đặt ngày cho CHÍNH việc đó — không tạo bản sao
    const u = await updateTask(t.id, { due_date: today })
    patch('tasks', ts => ts.map(x => x.id === t.id ? u : x))
  }, 'Đã đưa vào hôm nay')
  const openPlan = id => { setSel(null); setSearchOpen(false); setProjId(id); setView('projd') }
  const markMissed = (t, dates) => run(async () => {          // đánh dấu nhiều lần lặp bị lỡ trong MỘT lần lưu
    const u = await updateTask(t.id, { done_dates: [...new Set([...(t.done_dates || []), ...dates])].sort() })
    patch('tasks', ts => ts.map(x => x.id === t.id ? u : x))
  }, `Đã đánh dấu ${dates.length} lần`)
  const moveTasks = (list, iso) => run(async () => {           // dời việc (không lặp) sang ngày khác
    for (const t of list) {
      const u = await updateTask(t.id, { due_date: iso })
      patch('tasks', ts => ts.map(x => x.id === t.id ? u : x))
    }
  }, list.length > 1 ? `Đã dời ${list.length} việc sang ${iso === today ? 'hôm nay' : dm(iso)}` : `Đã dời sang ${iso === today ? 'hôm nay' : dm(iso)}`)
  // Mở một mục từ thẻ Sắp tới: đơn hàng → chi tiết đơn, việc → chi tiết việc
  const openItem = (t, date) => t.order ? setOrderEdit(t.order) : openTask(data.tasks.find(x => x.id === t.id) || t, date)
  const start = (d) => { unlockAudio(); return run(async () => {
    const log = await startTimer(d, who, running)
    patch('logs', ls => [...ls.map(l => l.id === running?.id ? { ...l, end_at: new Date().toISOString(),
      minutes: Math.max(1, Math.round((Date.now() - new Date(l.start_at)) / 60000)) } : l), log])
    setNow(Date.now())
  }) }
  const stop = (endAt) => running && run(async () => { const l = await stopTimer(running, endAt); patch('logs', ls => ls.map(x => x.id === l.id ? l : x)) })
  const logValue = (d, value, day, manual = true) => run(async () => {
    const l = await addManual(d, who, value, day, manual)
    patch('logs', ls => [...ls, l])
  })
  const saveO = (fields) => run(async () => {
    const o = await saveOrder(fields)
    patch('orders', os => fields.id ? os.map(x => x.id === o.id ? o : x) : [...os, o])
    setOrderEdit(null)
  }, fields.id ? 'Đã lưu đơn' : 'Đã thêm đơn đặt')
  const removeO = (id) => run(async () => { await deleteOrder(id); patch('orders', os => os.filter(x => x.id !== id)); setOrderEdit(null) }, 'Đã xoá đơn')
  const toggleO = (o) => run(async () => {
    const u = await saveOrder({ id: o.id, received_at: o.received_at ? null : today })
    patch('orders', os => os.map(x => x.id === u.id ? u : x))
  }, o.received_at ? null : 'Đã nhận hàng ✓')
  const delLog = (id) => run(async () => { await deleteLog(id); patch('logs', ls => ls.filter(l => l.id !== id)) })
  const tickD = (d) => run(async () => {
    const r = await toggleTick(d, who, data.logs)
    patch('logs', ls => r.removed ? ls.filter(l => l.id !== r.removed) : [...ls, r.added])
  })
  const saveD = (fields) => run(async () => {
    const d = await saveDaily(fields.id ? fields : { owner: who, ...fields })
    patch('daily', ds => fields.id ? ds.map(x => x.id === d.id ? d : x) : [...ds, d])
    setView(dailyFrom); setEditDaily(null)
  }, 'Đã lưu Daily')
  const updCfg = (c) => { setCfgState(c); run(() => saveCfg(c)) }
  const saveP = (fields) => run(async () => {
    const before = fields.id && data.projects.find(x => x.id === fields.id)
    const p = await saveProject(fields)
    patch('projects', ps => fields.id ? ps.map(x => x.id === p.id ? p : x) : [...ps, p])
    if (!fields.id) { setProjId(p.id); setView('projd') }          // vừa tạo → mở ngay để chia mục tiêu nhỏ
    if (before && Array.isArray(fields.share_with) && shareOf(before).join() !== [...fields.share_with].sort().join()) {   // đổi người chia sẻ → việc trong kế hoạch đổi theo
      const changed = await setProjectShared(p.id, fields.share_with)
      const byId = Object.fromEntries(changed.map(t => [t.id, t]))
      patch('tasks', ts => ts.map(t => byId[t.id] || t))
    }
    if (before && Array.isArray(fields.groups)) {                // đổi tên hạng mục → các việc chuyển theo tên mới
      for (const r of groupRenames(before.groups || [], fields.groups)) {
        await renameGroupTasks(p.id, r.from, r.to)
        // cập nhật màn hình theo đúng điều kiện đã đổi trong cơ sở dữ liệu (không phụ thuộc dữ liệu trả về)
        patch('tasks', ts => ts.map(t => t.project_id === p.id && t.group_name === r.from ? { ...t, group_name: r.to } : t))
      }
    }
  })
  const removeP = (id) => run(async () => {
    await deleteProject(id)
    patch('projects', ps => ps.filter(x => x.id !== id))
    patch('tasks', ts => ts.map(t => t.project_id === id ? { ...t, project_id: null } : t))   // việc vẫn giữ
    setView('proj'); setProjId(null)
  }, 'Đã xoá kế hoạch, việc vẫn giữ')

  // Quá hạn / sắp tới: chỉ tính lại khi danh sách việc hoặc ngày đổi (không tính lại mỗi 15 giây khi đồng hồ chạy)
  const U0 = useMemo(() => upcoming(data.tasks, today), [data.tasks, today])
  const flags = useMemo(() => planFlags(data.projects), [data.projects])   // 🏁 hạn kế hoạch / hạng mục trên lịch
  const cycMarks = useMemo(() => {                       // 💊 các mốc chu kỳ dùng – nghỉ trong khung lịch đang xem
    const m = {}, ds = data.daily.filter(d => !d.archived && hasCycle(d))
    if (!ds.length) return m
    for (let i = -7; i <= 45; i++) { const iso = addDays(month + '-01', i)
      for (const d of ds) for (const e of cycleEvents(d, iso)) (m[iso] = m[iso] || []).push({ ...e, d }) }
    return m
  }, [data.daily, month])

  if (!who) return <PinGate onDone={w => setWhoState(w)}/>

  const daily = data.daily.filter(d => !d.archived)
  const todayDaily = daily.filter(d => isDailyDay(d, today))
  const restingDaily = daily.filter(d => !d.archived && hasCycle(d) && cyclePhase(d, today)?.state !== 'on')   // đang nghỉ / chưa tới đợt
  const prog = d => dailyProgress(d, data.logs, today, now)
  const avg = todayDaily.length ? Math.round(todayDaily.reduce((a, d) => a + prog(d).pct, 0) / todayDaily.length) : 0
  // Đơn đặt có ngày dự kiến về: hiện chung trong Sắp tới như một việc có 📦
  const pendingOrders = data.orders.filter(o => !o.received_at)
  const asTask = o => ({ t: { id: 'o' + o.id, title: '📦 ' + o.title, shared: o.shared, order: o }, date: o.eta })
  const oEta = pendingOrders.filter(o => o.eta)
  const U = {
    late:  [...U0.late,  ...oEta.filter(o => o.eta < today).map(asTask)].sort((a, b) => a.date.localeCompare(b.date)),
    today: [...U0.today, ...oEta.filter(o => o.eta === today).map(asTask)],
    soon:  [...U0.soon,  ...oEta.filter(o => o.eta > today && daysBetween(o.eta, today) <= 7).map(asTask)].sort((a, b) => a.date.localeCompare(b.date)),
  }
  const upN = U.late.length + U.today.length + U.soon.length
  const orderLate = pendingOrders.some(o => o.eta && o.eta < today)
  const runD = running && data.daily.find(d => d.id === running.daily_id)

  const header = (
    <header className="dau-man bg-white border-b border-gray-200 sticky top-0 z-30">
      <div className="max-w-2xl mx-auto pl-3 pr-1.5 py-2.5 flex items-center gap-1">
        <h2 className="text-lg font-bold text-gray-800 flex-1 truncate"><Bieu k="viec" size={22}/>{PEOPLE[who]}</h2>
        <button onClick={() => { setMonth(today.slice(0, 7)); setSel(today) }}
          className="nut-hn text-xs px-2.5 py-2 rounded-full whitespace-nowrap bg-purple-50 text-purple-700 font-medium active:scale-95">Hôm nay</button>
        <button onClick={() => { setSearchOpen(true); listNotes().then(setNoteList).catch(() => {}) }} className="w-9 h-10 rounded-full text-lg bg-purple-50 active:bg-purple-100" aria-label="Tìm kiếm">🔍</button>
        <button onClick={() => setView('notes')} className="relative w-9 h-10 rounded-full text-lg active:bg-gray-100" aria-label="Ghi chú">📝
          {noteNew > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">{noteNew}</span>}</button>
        <button onClick={() => setView('proj')} className="w-9 h-10 rounded-full text-lg active:bg-gray-100" aria-label="Kế hoạch">🎯</button>
        <button onClick={() => setView('set')} className="w-9 h-10 rounded-full text-lg active:bg-gray-100" aria-label="Cài đặt">⚙️</button>
      </div>
    </header>
  )

  const editingTask = taskEdit && data.tasks.find(x => x.id === taskEdit.id)
  const overlays = <>
    {editingTask && <TaskSheet key={editingTask.id + (taskEdit.iso || '')} t={editingTask} iso={taskEdit.iso} who={who} projects={data.projects} tasks={data.tasks}
      onSave={f => { editTask(editingTask.id, f); setTaskEdit(null) }} onDelete={id => { removeTask(id); setTaskEdit(null) }}
      onTick={(t, iso) => { tick(t, iso); setTaskEdit(null) }} onClose={() => setTaskEdit(null)}/>}
    {undo && <div className="fixed left-1/2 -translate-x-1/2 z-[80] bg-gray-900 text-white rounded-xl px-4 py-3 text-sm flex items-center gap-4 shadow-lg max-w-[92%]"
      style={{ bottom: 'calc(80px + env(safe-area-inset-bottom, 0px))' }} role="status">
      <span className="truncate">Đã xong “{undo.title}”</span>
      <button onClick={doUndo} className="font-bold text-purple-300 flex-shrink-0">Hoàn tác</button></div>}
  </>

  if (view === 'notes') return <GhiChu me={me} openId={noteOpen} onOpened={() => setNoteOpen(null)} onSeen={() => setNoteNew(0)}
    onBack={() => { setView('main'); noteBadge() }}
    onMakeTask={title => run(async () => { const t = await createTask({ owner: who, title, due_date: today }); patch('tasks', ts => [...ts, t]); toast.success('Đã thêm việc hôm nay: ' + title) })}/>
  if (view === 'proj') return <ProjectsPage who={who} projects={data.projects} tasks={data.tasks} today={today}
    onOpen={id => { setProjId(id); setView('projd') }} onSave={saveP} onBack={() => setView('main')}/>
  const curProj = data.projects.find(p => p.id === projId)
  if (view === 'projd' && curProj) return <><ProjectDetail who={who} project={curProj} projects={data.projects} tasks={data.tasks} today={today}
    onSaveProject={saveP} onDeleteProject={removeP} onAdd={addTask} onEdit={editTask} onDelete={removeTask}
    onTick={(t, iso) => quickTick(t, iso || t.due_date)} onOpenDay={iso => { setView('main'); setMonth(iso.slice(0, 7)); setSel(iso) }} onOpenTask={openTask}
    onRemoveGroup={(proj, name, hasTasks) => run(async () => {      // xoá mục tiêu nhỏ: MỘT lần lưu — bỏ khỏi danh sách + việc về "Chung"
      const np = await saveProject({ id: proj.id, groups: (proj.groups || []).filter(y => y.name !== name) })
      patch('projects', ps => ps.map(x => x.id === np.id ? np : x))
      if (hasTasks) { await renameGroupTasks(proj.id, name, null)
        patch('tasks', ts => ts.map(x => x.project_id === proj.id && (x.group_name || 'Chung') === name ? { ...x, group_name: null } : x)) }
    }, 'Đã xoá mục tiêu nhỏ · việc giữ lại')}
    onAdoptGroup={(proj, from, to) => run(async () => {        // nhóm "Chung" (hoặc nhóm chỉ có trong việc) → mục tiêu nhỏ thật
      const np = await saveProject({ id: proj.id, groups: [...(proj.groups || []), to] })
      patch('projects', ps => ps.map(x => x.id === np.id ? np : x))
      if (to.name !== from) { await renameGroupTasks(proj.id, from === 'Chung' ? null : from, to.name)
        patch('tasks', ts => ts.map(x => x.project_id === proj.id && (x.group_name || 'Chung') === from ? { ...x, group_name: to.name } : x)) }
    })}
    daily={data.daily} logs={data.logs} onPull={pullToday} onAddMany={addTasks}
    onBack={() => setView('proj')}/>{overlays}</>
  if (view === 'stat') return <StatsPage daily={daily} logs={data.logs} today={today} now={now} onBack={() => setView('main')}/>
  if (view === 'daily') return <DailyForm initial={editDaily} who={who} projects={data.projects} onSave={saveD} onBack={() => { setView(dailyFrom); setEditDaily(null) }}
    onStart={d => { setView('main'); setEditDaily(null); start(d) }} onManual={d => { setView('main'); setEditDaily(null); setLogFor(d.id) }}/>
  if (view === 'set') return <SettingsPage who={who} kid={kid} cfg={cfg} onCfg={updCfg} daily={data.daily}
    linkPrefs={linkPrefs} onLinkPrefs={p => { setLinkPrefs(p); saveLinkPrefs(who, p).catch(e => toast.error('Lỗi: ' + e.message)) }}
    onEditDaily={d => { setEditDaily(d); setDailyFrom('set'); setView('daily') }}
    onSwitch={() => { loaded.current = false; setWho(null); setWhoState(null); setView('main'); setData({ tasks: [], daily: [], logs: [], projects: [], orders: [] }) }}
    onBack={() => setView('main')}/>

  return (
    <div className="pb-6">
      {header}
      <div className="max-w-2xl mx-auto px-3 pt-2">
        {pushLost && <button onClick={() => setView('set')} className="w-full mb-2 text-left text-sm bg-amber-50 text-amber-800 rounded-xl px-3 py-2.5">🔕 Thông báo đang tắt trên máy này — bấm để bật lại</button>}
        <Calendar month={month} setMonth={setMonth} today={today} tasks={data.tasks} cfg={cfg} onOpen={setSel} marks={marks} showHair={linkPrefs.hair !== false} etaDays={etaDays} flags={flags} cycMarks={cycMarks}/>
        {!loading && <FocusCard projects={data.projects} tasks={data.tasks} today={today} onPull={pullToday} onOpenPlan={openPlan}/>}

        <div className="flex gap-1.5 mt-3 mb-2 bg-gray-200/70 rounded-2xl p-1">
          <button onClick={() => setTab('up')} className={`flex-1 py-2.5 rounded-xl text-sm whitespace-nowrap flex items-center justify-center gap-1.5 ${tab === 'up' ? 'bg-white font-semibold text-gray-800 shadow-sm' : 'text-gray-500'}`}>
            <Bieu k="chuong" size={18}/>Sắp tới {upN > 0 && <em className={`not-italic text-xs px-2 rounded-full ${U.late.length ? 'bg-red-600 text-white font-semibold' : 'bg-purple-100 text-purple-700'}`}>{upN}</em>}
          </button>
          <button onClick={() => setTab('daily')} className={`flex-1 py-2.5 rounded-xl text-sm whitespace-nowrap flex items-center justify-center gap-1.5 ${tab === 'daily' ? 'bg-white font-semibold text-gray-800 shadow-sm' : 'text-gray-500'}`}>
            <Bieu k="dich" size={18}/>Daily <em className="not-italic text-xs px-2 rounded-full bg-emerald-100 text-emerald-700">{avg}%</em>
          </button>
          <button onClick={() => setTab('ord')} className={`flex-1 py-2.5 rounded-xl text-sm flex items-center justify-center gap-1.5 whitespace-nowrap ${tab === 'ord' ? 'bg-white font-semibold text-gray-800 shadow-sm' : 'text-gray-500'}`}>
            <Bieu k="goi" size={18}/>Hàng đặt {pendingOrders.length > 0 && <em className={`not-italic text-xs px-2 rounded-full ${orderLate ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>{pendingOrders.length}</em>}
          </button>
        </div>

        <div className="bg-white rounded-2xl px-3 py-1.5">
          {loading ? <p className="text-center text-sm text-gray-400 py-6">Đang tải…</p>
            : tab === 'ord' ? <OrdersPanel orders={data.orders} today={today} who={who} onToggle={toggleO} onEdit={o => setOrderEdit(o)} onNew={() => setOrderEdit('new')}/>
            : tab === 'up' ? <Upcoming U={U} today={today} cfg={cfg} onOpen={openItem} onOpenDay={setSel} onReview={() => setReviewOpen(true)} projects={data.projects}/>
            : <DailyPanel flash={flash} list={todayDaily} prog={prog} avg={avg} running={running} runD={runD} now={now} projects={data.projects} resting={restingDaily} today={today}
                onStart={start} onStop={stop} onTick={tickD} onCount={(d, n) => logValue(d, n, today, false)} onManual={d => setLogFor(d.id)} onStats={() => setView('stat')}
                onAdd={() => { setEditDaily(null); setDailyFrom('main'); setView('daily') }} onEdit={d => { setEditDaily(d); setDailyFrom('main'); setView('daily') }}/>}
        </div>
      </div>

      {searchOpen && <SearchOverlay today={today} who={who} tasks={data.tasks} orders={data.orders} projects={data.projects} daily={data.daily} notes={noteList} me={me}
        onOpenNote={id => { setSearchOpen(false); setNoteOpen(id); setView('notes') }}
        onClose={() => setSearchOpen(false)} onOpenTask={openTask} onOpenOrder={o => setOrderEdit(o)}
        onOpenProject={id => { setSearchOpen(false); setProjId(id); setView('projd') }}
        onOpenDaily={d => { setSearchOpen(false); setEditDaily(d); setDailyFrom('main'); setView('daily') }}/>}
      {reviewOpen && <ReviewSheet late={U0.late} lateOrders={oEta.filter(o => o.eta < today).sort((a, b) => a.eta.localeCompare(b.eta))} today={today} who={who} onClose={() => setReviewOpen(false)}
        onReceive={o => toggleO(o)} onOpenOrder={o => setOrderEdit(o)}
        onDone={(t, iso) => tick(t, iso)} onMove={(t, iso) => moveTasks([t], iso)} onMoveAll={list => moveTasks(list, today)}
        onDelete={t => removeTask(t.id)} onOpen={openTask} onMarkMissed={markMissed}/>}
      {overlays}
      {orderEdit && <OrderSheet initial={orderEdit === 'new' ? null : orderEdit} who={who} today={today}
        onSave={saveO} onDelete={removeO} onClose={() => setOrderEdit(null)} onToggle={o => { toggleO(o); setOrderEdit(null) }}/>}
      {logFor && data.daily.find(x => x.id === logFor) && <LogSheet daily={data.daily.find(x => x.id === logFor)} logs={data.logs} today={today}
        onSave={(n, day) => logValue(data.daily.find(x => x.id === logFor), n, day)} onDelete={delLog} onClose={() => setLogFor(null)}/>}
      {sel && <DaySheet iso={sel} today={today} who={who} cfg={cfg} showHair={linkPrefs.hair !== false} tasks={data.tasks} orders={data.orders}
        onAddOrder={f => saveO(f)} onToggleOrder={toggleO} onEditOrder={o => setOrderEdit(o)} onOpenTask={openTask} flags={flags[sel] || []} cycEvents={cycMarks[sel] || []} onOpenPlan={openPlan} projects={data.projects} daily={daily} logs={data.logs} now={now}
        links={linkGroups(links, sel)} onNavigate={(tab, target) => { setSel(null); onNavigate?.(tab, target) }}
        onClose={() => setSel(null)} onAdd={addTask} onEdit={editTask} onDelete={removeTask} onTick={quickTick}
        onMove={iso => setSel(iso)}/>}
    </div>
  )
}

// ── LỊCH THÁNG ──
function Calendar({ month, setMonth, today, tasks, cfg, onOpen, marks = {}, showHair = true, etaDays = new Set(), flags = {}, cycMarks = {} }) {
  const [y, m] = month.split('-').map(Number)
  const cells = gridRange(month)
  const from = getLocalDateString(cells[0]), to = getLocalDateString(cells[cells.length - 1])
  const byDay = useMemo(() => {                         // mọi lần lặp rơi vào khung đang xem
    const o = {}
    tasks.forEach(t => occurrencesBetween(t, from, to).forEach(d => (o[d] = o[d] || []).push({ t, done: isDoneOn(t, d) })))
    return o
  }, [tasks, from, to])
  const midL = lunarOf(`${month}-15`)
  const traiN = cells.filter(d => d.getMonth() === m - 1 && isTraiDay(getLocalDateString(d), cfg)).length
  const shift = n => { const d = new Date(y, m - 1 + n, 1); setMonth(getLocalDateString(d).slice(0, 7)) }
  return (
    <div>
      <div className="flex items-center gap-1 mb-1">
        <button onClick={() => shift(-1)} className="w-11 h-11 rounded-full text-2xl text-gray-500 active:bg-gray-100" aria-label="Tháng trước">‹</button>
        <div className="flex-1 text-center">
          <div className="text-lg font-bold text-gray-800">Tháng {m}/{y}</div>
          <div className="text-xs"><span className="text-orange-700">tháng {midL.month} âm</span><span className="text-gray-400"> · </span><span className="text-emerald-700">{traiN} ngày trai</span></div>
        </div>
        <button onClick={() => shift(1)} className="w-11 h-11 rounded-full text-2xl text-gray-500 active:bg-gray-100" aria-label="Tháng sau">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {WD.map(w => <div key={w} className={`text-center text-xs pb-1 ${w === 'CN' ? 'text-red-600' : 'text-gray-400'}`}>{w}</div>)}
        {cells.map(d => {
          const iso = getLocalDateString(d), L = lunarOf(iso), out = d.getMonth() !== m - 1
          const trai = isTraiDay(iso, cfg), isToday = iso === today, ts = byDay[iso] || []
          const open = ts.filter(x => !x.done).length
          const mark = open ? (iso < today ? 'bg-red-500' : 'bg-lam') : ts.length ? 'bg-emerald-400' : ''
          return (
            <button key={iso} onClick={() => onOpen(iso)}
              className={`relative rounded-xl flex flex-col items-center justify-center min-h-[50px] border-[1.5px] active:scale-95 transition-transform
                ${isToday ? `border-purple-600 border-2 shadow-sm ${trai ? 'bg-emerald-50' : 'bg-purple-50'}` : trai ? 'bg-emerald-50 border-emerald-300' : 'bg-white border-transparent'} ${out ? 'opacity-35' : ''}`}
              aria-label={`Ngày ${d.getDate()}, ${L.day} tháng ${L.month} âm${trai ? ', ngày trai' : ''}${showHair && hairOf(iso)?.good ? ', ngày tốt cắt tóc' : ''}${open ? `, ${open} việc` : ''}${marks[iso] ? ', có mốc Trang sức/Lab' : ''}${etaDays.has(iso) ? ', có hàng đặt đang về' : ''}${flags[iso] ? ', có hạn kế hoạch' : ''}${cycMarks[iso] ? ', có mốc chu kỳ thuốc' : ''}`}>
              <span className={`text-base font-semibold leading-none ${isToday ? 'bg-purple-600 text-white w-7 h-7 rounded-full flex items-center justify-center' : d.getDay() === 0 ? 'text-red-600' : 'text-gray-900'}`}>{d.getDate()}</span>
              <span className={`text-[11px] leading-tight mt-0.5 ${trai ? 'text-emerald-700 font-semibold' : L.day === 1 || L.day === 15 ? 'text-orange-700 font-semibold' : 'text-orange-700'}`}>{lunarLabel(L)}</span>
              {showHair && hairOf(iso)?.good && <span className="absolute bottom-0.5 right-0 text-[10px] leading-none font-bold text-red-600" aria-hidden="true">✂</span>}
              {(marks[iso]?.jewelry || marks[iso]?.lab) && <span className="lich-moc absolute top-1 left-[3px] flex flex-col gap-px leading-none" aria-hidden="true">{marks[iso].jewelry ? '💎' : ''}{marks[iso].lab ? '🧪' : ''}</span>}
              {etaDays.has(iso) && <span className="absolute top-0.5 right-1 text-[10px] leading-none" aria-hidden="true">📦</span>}
              {(flags[iso] || cycMarks[iso]) && <span className="absolute bottom-0.5 left-1 text-[10px] leading-none" aria-hidden="true">{flags[iso] ? '🏁' : '💊'}</span>}
              {mark && <i className={`absolute top-1 ${etaDays.has(iso) ? 'right-4' : open > 1 ? 'right-0' : 'right-1'} ${open > 1 ? 'min-w-[15px] h-[15px] px-0.5 text-[9px] leading-[15px] text-white not-italic' : 'w-2 h-2'} rounded-full ${mark}`}>{open > 1 ? open : ''}</i>}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-2 text-[11px] text-gray-500">
        <span className="flex items-center gap-1 whitespace-nowrap"><i className="w-2.5 h-2.5 rounded bg-emerald-300"/>ngày trai</span>
        <span className="flex items-center gap-1 whitespace-nowrap"><i className="w-2 h-2 rounded-full bg-lam"/>có việc</span>
        <span className="flex items-center gap-1 whitespace-nowrap"><i className="w-2 h-2 rounded-full bg-red-500"/>sót</span>
        <span className="whitespace-nowrap">📦 hàng đặt</span>
        <span className="whitespace-nowrap">💎🧪 mốc</span>
        {Object.keys(flags).length > 0 && <span className="whitespace-nowrap">🏁 hạn kế hoạch</span>}
        {Object.keys(cycMarks).length > 0 && <span className="whitespace-nowrap">💊 đổi đợt thuốc</span>}
        {showHair && <span className="whitespace-nowrap"><b className="text-red-600">✂</b> tốt cắt tóc</span>}
      </div>
      {showHair && (() => {                                  // ngày tốt cắt tóc trong tháng đang xem
        const good = cells.filter(d => d.getMonth() === m - 1).map(d => getLocalDateString(d)).filter(s => hairOf(s)?.good)
        return good.length > 0 && <div className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar items-center">
          <span className="text-xs text-gray-500 flex-shrink-0">✂ Tháng này:</span>
          {good.map(s => <button key={s} onClick={() => onOpen(s)} className={`flex-shrink-0 text-xs px-2.5 py-1.5 rounded-full ${s < today ? 'bg-gray-100 text-gray-400' : 'bg-red-50 text-red-700 font-semibold'}`}
            title={hairOf(s).text}>{dm(s)}</button>)}
        </div>
      })()}
    </div>
  )
}

// ── THẺ SẮP TỚI ──
function Upcoming({ U, today, cfg, onOpen, onOpenDay, onReview, projects = [] }) {
  const planOf = t => t.project_id ? projects.find(p => p.id === t.project_id) : null
  const lateN = { tasks: U.late.filter(x => !x.t.order).length, orders: U.late.filter(x => x.t.order).length }
  let nextTrai = null
  for (let i = 0; i < 31; i++) { const s = addDays(today, i); if (isTraiDay(s, cfg)) { nextTrai = [i, s]; break } }
  return (
    <div>
      {nextTrai && <div onClick={() => onOpenDay?.(nextTrai[1])} className="text-[13px] text-emerald-800 bg-emerald-50 rounded-lg px-3 py-2 my-1.5 cursor-pointer">
        🌿 {nextTrai[0] === 0 ? 'Hôm nay ngày trai — ăn chay' : nextTrai[0] === 1 ? 'Mai là ngày trai' : `Ngày trai tới: ${dm(nextTrai[1])} (${nextTrai[0]} ngày nữa)`}</div>}
      {U.late.length > 0 && <button onClick={onReview} className="w-full flex items-center justify-between gap-2 bg-red-50 border border-red-200 text-red-800 rounded-xl px-3 py-2.5 my-1.5 text-left">
        <span className="text-[14px] font-semibold">⚠️ {[lateN.tasks && `${lateN.tasks} việc quá hạn`, lateN.orders && `${lateN.orders} đơn quá hẹn`].filter(Boolean).join(' · ')}</span><span className="text-[13px] font-semibold whitespace-nowrap">Rà soát ›</span></button>}
      {U.today.map(({ t, date }) => <UpRow key={t.id + date} t={t} date={date} plan={planOf(t)} onOpen={onOpen} tag="Hôm nay" cls="bg-purple-100 text-purple-700"/>)}
      {U.soon.map(({ t, date }) => { const n = daysBetween(date, today); return <UpRow key={t.id + date} t={t} date={date} plan={planOf(t)} onOpen={onOpen} tag={n === 1 ? 'Ngày mai' : `Còn ${n} ngày`} cls={n <= 2 ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'}/> })}
      {!U.late.length && !U.today.length && !U.soon.length && <p className="text-center text-sm text-gray-400 py-5">Không có việc nào trong 7 ngày tới · bấm vào một ngày để thêm</p>}
    </div>
  )
}

// ── THẺ DAILY ──
function DailyPanel({ flash, list, prog, avg, running, runD, now, onStart, onStop, onTick, onCount, onManual, onStats, onAdd, onEdit, projects = [], resting = [], today }) {
  const totalMin = list.filter(d => d.kind === 'time').reduce((a, d) => a + prog(d).minutes, 0)
  const forgot = running && runD && looksForgotten(running, runD, now)
  const reachedNow = running && runD && prog(runD).minutes >= runD.target_min
  return (
    <div>
      <div className="flex items-center gap-3 py-2 border-b border-gray-100">
        <Ring pct={avg} color={avg >= 80 ? '#1D9E75' : avg >= 50 ? '#EF9F27' : '#E24B4A'} size={56} label={avg + '%'}/>
        <div className="flex-1"><div className="font-semibold text-gray-800">Hôm nay hoàn thành {avg}%</div>
          <div className="text-xs text-gray-500">{list.filter(d => prog(d).done).length}/{list.length} Daily đạt · tập trung {du(totalMin)}</div></div>
        <button onClick={onStats} className="text-sm text-purple-700 px-1 py-2">Thống kê ›</button>
      </div>
      {running && runD && (
        <div className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 my-2 text-white ${forgot ? 'bg-amber-600' : 'bg-emerald-600'}`}>
          <span className="text-xl">{runD.emoji}</span>
          <div className="flex-1"><div className="text-xs opacity-90">{forgot ? 'Bạn quên bấm kết thúc?' : reachedNow ? '✓ Đã đủ giờ — bấm Kết thúc hoặc làm thêm' : `Đang làm · từ ${hhmm(running.start_at)}`}</div>
            <div className="font-semibold">{runD.name} · {du(Math.round((now - new Date(running.start_at)) / 60000))}</div></div>
          {forgot && <button onClick={() => onStop(new Date(new Date(running.start_at).getTime() + runD.target_min * 60000))}
            className="bg-white/20 rounded-full px-2.5 py-1.5 text-xs">Chỉ {du(runD.target_min)}</button>}
          <button onClick={() => onStop()} className="bg-white text-emerald-800 rounded-full px-3.5 py-2 text-sm font-semibold">Kết thúc</button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 py-2.5">
        {list.map(d => {
          const p = prog(d), isRun = running?.daily_id === d.id
          return (
            <div key={d.id} id={'daily-' + d.id} className={`bg-gray-50 rounded-2xl p-2.5 flex flex-col gap-2 border-[1.5px] transition-shadow ${isRun ? 'border-emerald-500' : 'border-transparent'} ${flash === d.id ? 'ring-2 ring-amber-400 shadow-lg' : ''}`}>
              <button onClick={() => onEdit?.(d)} aria-label={'Chi tiết ' + d.name} className="flex items-center gap-2 min-w-0 text-left">
                <div className="relative"><Ring pct={p.pct} color={d.color}/><span className="absolute inset-0 flex items-center justify-center text-base">{d.emoji}</span></div>
                <div className="min-w-0"><div className="text-[13px] font-semibold text-gray-800 truncate">{d.name}{d.shared && ' 👥'}</div>
                  <div className="text-xs text-gray-500">{d.kind === 'tick' ? (p.done ? 'Đã xong' : 'Chưa') : `${d.kind === 'count' ? Number(p.minutes).toLocaleString('vi-VN') : du(p.minutes)} / ${dval(d, d.target_min)}`}</div>
                  {(pl => pl && <div className="text-[11px] font-semibold truncate" style={{ color: pl.color }}>🎯 {pl.name}</div>)(d.project_id && projects.find(x => x.id === d.project_id))}
                  {(ph => ph?.state === 'on' && <div className="text-[11px] text-emerald-700 font-semibold">💊 Đợt {ph.round} · ngày {ph.dayNo}/{d.cycle_on}</div>)(cyclePhase(d, today || getLocalDateString()))}</div>
              </button>
              {d.kind === 'count'
                ? <div className="flex gap-1">{quickSteps(d).map(n => <button key={n} onClick={() => onCount(d, n)}
                    className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold bg-emerald-50 text-emerald-800">+{n}</button>)}</div>
                : d.kind === 'tick'
                ? <button onClick={() => onTick(d)} className={`w-full py-2.5 rounded-xl text-[13px] font-semibold ${p.done ? 'bg-gray-200 text-gray-600' : 'bg-emerald-50 text-emerald-800'}`}>{p.done ? '✓ Xong' : 'Đánh dấu xong'}</button>
                : isRun ? <button onClick={() => onStop()} className="w-full py-2.5 rounded-xl text-[13px] font-semibold bg-emerald-600 text-white">■ Dừng</button>
                : <button onClick={() => onStart(d)} className={`w-full py-2.5 rounded-xl text-[13px] font-semibold ${p.done ? 'bg-gray-200 text-gray-600' : 'bg-emerald-50 text-emerald-800'}`}>{p.done ? '✓ Đạt · làm thêm' : p.minutes ? '▶ Tiếp tục' : '▶ Bắt đầu'}</button>}
              {d.kind !== 'tick' && <button onClick={() => onManual(d)} className="text-[12px] text-purple-700 py-1">{d.kind === 'count' ? '✎ Nhập số khác' : '✎ Quên bấm? Nhập tay'}</button>}
            </div>
          )
        })}
        <button onClick={onAdd} className="rounded-2xl border-2 border-dashed border-gray-200 text-sm text-gray-500 min-h-[96px]">+ Thêm Daily</button>
      </div>
      {resting.map(d => { const ph = cyclePhase(d, today || getLocalDateString())
        return (
          <button key={d.id} id={'daily-' + d.id} onClick={() => onEdit?.(d)} className={`w-full mt-2 flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2.5 text-left ${flash === d.id ? 'ring-2 ring-amber-400' : ''}`}>
            <span className="text-lg opacity-60">{d.emoji}</span>
            <span className="flex-1 min-w-0 text-[13px] text-gray-500"><b className="font-semibold text-gray-600">{d.name}</b>
              {ph.state === 'before' ? ` · bắt đầu ${dm(ph.next)} (còn ${ph.left} ngày)` : ` · ⏸ đang nghỉ · còn ${ph.left} ngày · dùng lại ${dm(ph.nextOn)}`}</span>
            <span className="text-gray-300">›</span>
          </button>)
      })}
    </div>
  )
}


// ── CHỌN GIỜ: cả ngày, giờ tuỳ ý tới từng phút, hoặc bấm nhanh giờ hay dùng ──
// Không cuộn ngang: các nút tự xuống dòng nên luôn thấy hết.
// Ô chọn giờ luôn có nhãn ("Chọn giờ…" hoặc giờ đã chọn); ô nhập thật nằm trong suốt phủ lên trên,
// bấm vào là mở bánh xe giờ của điện thoại — tránh ô trống không chữ trên iPhone.
function TimePicker({ value, onChange }) {
  const custom = !!value
  return (
    <div className="flex flex-wrap gap-1.5 items-center">
      <Chip on={!value} onClick={() => onChange('')}>Cả ngày</Chip>
      <label className={`relative inline-flex items-center gap-1 rounded-full px-3 py-2 text-[13px] cursor-pointer border
        ${custom ? 'bg-purple-600 text-white border-purple-600 font-semibold shadow-sm' : 'bg-white text-purple-700 border-purple-200'}`}>
        ⏰ {custom ? value : 'Chọn giờ…'}
        <input type="time" value={value || ''} onChange={e => onChange(e.target.value)} aria-label="Giờ tuỳ chỉnh"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base"/>
      </label>
    </div>
  )
}

// ── THANH LỰA CHỌN: vài lựa chọn ngang nhau, chọn một ──
function Seg3({ value, onChange, options, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex bg-gray-100 rounded-xl p-1 gap-1 mt-1">
      {options.map(([k, l]) => <button key={k} role="radio" aria-checked={value === k} onClick={() => onChange(k)}
        className={`flex-1 min-h-[40px] py-2 rounded-lg text-[13px] whitespace-nowrap ${value === k ? 'bg-white text-purple-800 font-semibold shadow-sm' : 'text-gray-600'}`}>{l}</button>)}
    </div>
  )
}

// ── CHU KỲ DÙNG – NGHỈ: 3 ô số + ngày bắt đầu, xem trước các đợt và mốc nhắc ──
function CycleFields({ f, set, editRm, setEditRm }) {
  const n = (k, label, min = 1) => (
    <input type="number" inputMode="numeric" min={min} max="999" value={f[k] === '' || f[k] == null ? '' : f[k]} aria-label={label}
      onChange={e => set(k, e.target.value === '' ? '' : Math.max(0, Math.min(999, parseInt(e.target.value, 10) || 0)))}
      className="w-14 text-center border border-gray-200 rounded-lg px-1 py-1 text-base mx-1"/>)
  const g = { ...f, cycle_on: Number(f.cycle_on), cycle_off: Number(f.cycle_off) }
  const rs = hasCycle(g) ? cycleRounds(g, 2) : []
  const yy = s => s.slice(2, 4)
  return (
    <div className="mt-3">
      <div className="text-[15px] text-gray-700 leading-[2.4]">
        Dùng{n('cycle_on', 'Dùng liên tục')}ngày, nghỉ{n('cycle_off', 'Rồi nghỉ')}ngày, từ
        <input type="date" value={f.cycle_start || ''} onChange={e => e.target.value && set('cycle_start', e.target.value)} aria-label="Bắt đầu đợt 1"
          className="ml-1 inline-block align-middle w-[9.5rem] h-9 appearance-none border border-gray-200 rounded-lg px-2 py-1 text-base bg-white"/>
      </div>
      {rs.length > 0 && <>
        <div className="flex h-2 rounded overflow-hidden gap-0.5 mt-1" aria-hidden="true">
          {[0, 1].map(i => <React.Fragment key={i}><i className="bg-emerald-600" style={{ flex: g.cycle_on }}/><i className="bg-gray-300" style={{ flex: g.cycle_off }}/></React.Fragment>)}</div>
        <div className="text-xs text-emerald-800 mt-1.5">💊 {dm(rs[0].on)}/{yy(rs[0].on)} → {dm(rs[0].onEnd)}/{yy(rs[0].onEnd)} · ⏸ nghỉ tới {dm(rs[0].offEnd)} · 💊 đợt 2 từ {dm(rs[1].on)}/{yy(rs[1].on)}</div>
      </>}
      {editRm
        ? <div className="text-[13px] text-gray-600 mt-2 leading-[2.4]">🔔 Nhắc trước{n('cycle_warn_end', 'Nhắc trước khi hết đợt', 0)}ngày khi hết đợt ·{n('cycle_warn_back', 'Nhắc trước khi dùng lại', 0)}ngày khi dùng lại (0 = không nhắc)</div>
        : <button onClick={() => setEditRm(true)} className="text-xs text-gray-500 mt-2 text-left">🔔 Nhắc trước {Number(f.cycle_warn_end) || 0} ngày khi hết đợt · {Number(f.cycle_warn_back) || 0} ngày khi dùng lại <b className="text-purple-700 ml-1">sửa</b></button>}
      <div className="text-[11px] text-gray-400 mt-1">Ngày nghỉ Daily tự ẩn, không tính là bỏ sót</div>
    </div>
  )
}

// ── NHẮC TRƯỚC N NGÀY: một ô số, để trống = không nhắc ──
function RemindDays({ value, onChange }) {
  const n = Number(value) || 0
  return (
    <label className="flex items-center gap-2 text-[13px] text-gray-600">
      <span>🔔 Nhắc trước</span>
      <input type="number" inputMode="numeric" min="0" max="365" value={n || ''} placeholder="0" aria-label="Nhắc trước số ngày"
        onChange={e => onChange(Math.max(0, Math.min(365, parseInt(e.target.value, 10) || 0)))}
        className="w-16 text-center border border-gray-200 rounded-lg px-2 py-1.5 text-base"/>
      <span>ngày</span>
      <span className="text-xs text-gray-400">{n ? `· nhắc lúc tóm tắt buổi sáng` : '· để trống là không nhắc'}</span>
    </label>
  )
}

// ── BỘ CHỌN LẶP LẠI ──
// Lựa chọn nhanh + Tuỳ chỉnh (mỗi N ngày/tuần/tháng/năm, bắt đầu, kết thúc) + xem trước các lần tới
const PRESETS = [
  ['', 1, 'Không lặp'], ['day', 1, 'Hằng ngày'], ['week', 1, 'Hằng tuần'], ['week', 2, '2 tuần'],
  ['month', 1, 'Hằng tháng'], ['month', 3, '3 tháng'], ['month', 6, '6 tháng'], ['year', 1, 'Hằng năm'], ['lunar', 1, 'Mùng 1 & Rằm'],
]
function RepeatPicker({ value, onChange }) {
  const v = value, set = patch => onChange({ ...v, ...patch })
  const after = !v.unit && !!v.afterOn                         // đang chọn lặp "sau khi xong" (số ngày có thể đang trống lúc gõ)
  const isPreset = !v.custom && PRESETS.some(([u, n]) => u === v.unit && (u === '' || u === 'lunar' || n === v.every))
  const preview = v.unit ? nextOccurrences({ repeat_unit: v.unit, repeat_every: v.every, repeat_start: v.start, repeat_until: v.until || null }, v.start, 4) : []
  return (
    <div>
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {PRESETS.map(([u, n, label]) => (
          <Chip key={label} on={isPreset && !after && v.unit === u && (u === '' || u === 'lunar' || v.every === n)}
            onClick={() => set({ unit: u, every: n, custom: false, afterOn: false })}>{label}</Chip>))}
        <Chip on={after} onClick={() => set({ unit: '', custom: false, afterOn: true, after: Number(v.after) > 0 ? v.after : 30 })}>Sau khi xong…</Chip>
        <Chip on={!isPreset} onClick={() => set({ custom: true, afterOn: false, unit: !v.unit || v.unit === 'lunar' ? 'week' : v.unit })}>Tuỳ chỉnh…</Chip>
      </div>
      {!isPreset && (
        <div className="bg-gray-50 rounded-2xl p-3 mt-2 flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600 w-[70px]">Mỗi</span>
            <button onClick={() => set({ every: Math.max(1, v.every - 1) })} className="w-10 h-10 rounded-full bg-white text-xl" aria-label="Bớt">−</button>
            <span className="w-8 text-center text-lg font-semibold">{v.every}</span>
            <button onClick={() => set({ every: Math.min(99, v.every + 1) })} className="w-10 h-10 rounded-full bg-white text-xl" aria-label="Thêm">+</button>
            <select value={v.unit} onChange={e => set({ unit: e.target.value })}
              className="flex-1 border border-gray-200 rounded-xl px-2 py-2 text-base bg-white">
              {Object.entries(UNITS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2"><span className="text-sm text-gray-600 w-[70px]">Bắt đầu</span>
            <input type="date" value={v.start} onChange={e => e.target.value && set({ start: e.target.value })} className="flex-1 min-w-0 block appearance-none border border-gray-200 rounded-xl px-3 py-2 text-base bg-white"/></label>
          <div className="flex items-center gap-2"><span className="text-sm text-gray-600 w-[70px]">Kết thúc</span>
            <Chip on={!v.until} onClick={() => set({ until: '' })}>Không bao giờ</Chip>
            <input type="date" value={v.until || ''} min={v.start} onChange={e => set({ until: e.target.value })}
              className={`flex-1 min-w-0 block appearance-none border rounded-xl px-2 py-2 text-base bg-white ${v.until ? 'border-purple-300' : 'border-gray-200'}`}/></div>
        </div>
      )}
      {after && (
        <div className="mt-2 text-[13px] text-gray-600 bg-purple-50 rounded-xl px-3 py-2.5">
          <div className="flex items-center flex-wrap gap-x-1 gap-y-1.5 text-[15px] text-gray-700">
            Lặp lại<input type="number" inputMode="numeric" min="1" max="3650" value={v.after || ''} aria-label="Số ngày sau khi xong"
              onChange={e => set({ after: e.target.value === '' ? '' : Math.max(1, Math.min(3650, parseInt(e.target.value, 10) || 1)) })}
              className="w-16 text-center border border-purple-200 rounded-lg px-1 py-1 text-base bg-white mx-1"/>ngày sau mỗi lần xong
            {[30, 60, 90].map(n => <button key={n} onClick={() => set({ after: n })} className={`ml-1 px-2.5 py-1 rounded-lg text-xs ${v.after === n ? 'bg-purple-600 text-white font-semibold' : 'bg-white text-purple-700'}`}>{n}</button>)}
          </div>
          {!(Number(v.after) > 0) && <div className="mt-1.5 text-red-600" role="alert">Nhập số ngày</div>}
          <div className="mt-1.5">Bấm ✓ khi xong → việc tự hẹn lần sau, tính từ hôm bấm. Làm sớm hay muộn đều tự khớp.</div>
        </div>
      )}
      {v.unit && (
        <div className="mt-2 text-[13px] text-gray-600 bg-purple-50 rounded-xl px-3 py-2">
          <div className="font-medium text-purple-800">↻ {describe({ repeat_unit: v.unit, repeat_every: v.every, repeat_start: v.start, repeat_until: v.until || null })}</div>
          <div className="mt-0.5">Các lần tới: {preview.length ? preview.map(dm).join(' · ') : 'không còn lần nào'}</div>
        </div>
      )}
    </div>
  )
}
const repeatFields = r => r.unit
  ? { repeat_unit: r.unit, repeat_every: r.unit === 'lunar' ? 1 : r.every, repeat_start: r.start, repeat_until: r.until || null, due_date: r.start }
  : { repeat_unit: '', repeat_every: 1, repeat_start: null, repeat_until: null,
      ...(r.afterOn && Number(r.after) > 0 ? { repeat_after: Number(r.after) } : {}) }   // chỉ gửi khi dùng (an toàn nếu chưa chạy SQL)



// Một nhóm mốc (vd "📦 Nhập kho · 4"): mỗi món một dòng, bấm mở đúng món bên Trang sức / Lab
function LinkGroup({ g, onNavigate }) {
  const [all, setAll] = useState(false)
  const shown = all ? g.events : g.events.slice(0, 3)
  return (
    <div className="py-1.5 border-b border-gray-100 last:border-0">
      <div className="flex items-center gap-2 text-[14px] text-gray-800 py-1">
        <span className="text-lg leading-none">{g.icon}</span>
        <span className="font-medium">{g.src === 'jewelry' ? '💎' : '🧪'} {g.label}{g.events.length > 1 ? ` · ${g.events.length}` : ''}</span>
      </div>
      {shown.map((e, i) => (
        <button key={i} onClick={() => onNavigate?.(e.src, e.target)}
          className="w-full flex items-center gap-2 pl-7 pr-1 py-2 text-left text-[13px] text-gray-700 active:bg-gray-50 rounded-lg">
          <span className="flex-1 min-w-0 truncate">{e.text}</span>
          <span className="text-purple-600 text-xs flex-shrink-0">{e.target ? 'Mở ›' : 'Mở tab ›'}</span>
        </button>
      ))}
      {g.events.length > 3 && <button onClick={() => setAll(!all)} className="pl-7 py-1 text-xs text-gray-500">{all ? 'Thu gọn' : `Xem thêm ${g.events.length - 3} món`}</button>}
    </div>
  )
}

// ── HÀNG ĐẶT ──
// Mã tracking: mỗi mã một dòng, có Chép và Tra (17track — tra được hầu hết hãng vận chuyển)
function TrackCodes({ value }) {
  const [copied, setCopied] = useState(null)
  const codes = trackingCodes(value)
  if (!codes.length) return null
  const copy = c => { try { navigator.clipboard?.writeText(c) } catch { /* bỏ qua */ } setCopied(c); setTimeout(() => setCopied(null), 1500) }
  return codes.map(c => (
    <div key={c} className="flex items-center gap-1.5 mt-1.5">
      <code className="flex-1 min-w-0 truncate text-[13px] font-semibold text-gray-800">{c}</code>
      <button onClick={() => copy(c)} className="text-xs px-2.5 py-1.5 rounded-lg bg-purple-50 text-purple-800 flex-shrink-0">{copied === c ? '✓ Đã chép' : 'Chép'}</button>
      <a href={trackUrl(c)} target="_blank" rel="noopener noreferrer" className="text-xs px-2.5 py-1.5 rounded-lg bg-purple-50 text-purple-800 flex-shrink-0">Tra ↗</a>
    </div>
  ))
}
const ETA_CHOICES = [['', 'Chưa rõ'], [7, '~1 tuần'], [14, '~2 tuần'], [30, '~1 tháng']]
function FlagTag({ f }) {
  if (!f) return null
  if (f.kind === 'late') return <span className="text-[11px] px-2 py-0.5 rounded-full bg-red-100 text-red-700 whitespace-nowrap flex-shrink-0">Quá hẹn {f.days} ngày</span>
  if (f.kind === 'slow') return <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 whitespace-nowrap flex-shrink-0">Lâu bất thường</span>
  return <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 whitespace-nowrap flex-shrink-0">{f.days === 0 ? 'Dự kiến về hôm nay' : `Dự kiến ${f.days} ngày nữa`}</span>
}
function OrderRow({ o, today, avg, month, who, onEdit }) {
  const got = !!o.received_at
  return (
    <div className={`py-2.5 border-b border-gray-100 last:border-0 ${got ? 'opacity-70' : ''}`}>
      <button onClick={() => onEdit(o)} className="w-full text-left flex gap-2.5 items-start">
        <span className="text-lg leading-none mt-0.5">{got ? '✅' : '📦'}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-1.5 justify-between">
            <span className="text-[14px] font-semibold text-gray-800">{o.title}{o.shared && ' 👥'}</span>
            {!got && <FlagTag f={orderFlag(o, today, avg)}/>}
          </div>
          <div className="text-xs text-gray-500 mt-0.5">
            {got ? <>Đặt {dm(o.order_date)} → nhận {dm(o.received_at)} · <b>về sau {daysBetween(o.received_at, o.order_date)} ngày</b></>
              : <>Đặt {dm(o.order_date)} · đã {daysBetween(today, o.order_date)} ngày{month && o.order_date.slice(0, 7) < month && <span className="text-amber-700"> · từ tháng {+o.order_date.slice(5, 7)}</span>}
                {o.shared && o.owner !== who && ` · của ${nameOf(o.owner, who)}`}</>}
          </div>
        </div>
        <span className="text-gray-300 text-lg">›</span>
      </button>
    </div>
  )
}
function OrdersPanel({ orders, today, who, onToggle, onEdit, onNew }) {
  const months = useMemo(() => {                       // các tháng có đơn, tới tháng hiện tại
    const set = new Set(orders.map(o => o.order_date.slice(0, 7))); set.add(today.slice(0, 7))
    return [...set].sort().slice(-6)
  }, [orders, today])
  const [month, setMonth] = useState(today.slice(0, 7))
  const S = orderSummary(orders, month, today)
  return (
    <div>
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mt-1 overflow-x-auto no-scrollbar">
        {months.map(m => <button key={m} onClick={() => setMonth(m)}
          className={`flex-1 min-w-[64px] py-1.5 rounded-lg text-[13px] ${m === month ? 'bg-white font-semibold text-gray-800' : 'text-gray-500'}`}>Tháng {+m.slice(5)}</button>)}
      </div>
      <div className="grid grid-cols-4 gap-1.5 mt-2">
        {[[S.total, 'đặt', 'text-gray-800'], [S.received.length, 'đã nhận', 'text-emerald-700'], [S.pending.length, 'chưa về', 'text-amber-700'], [S.avg ?? '–', 'ngày về TB', 'text-gray-800']].map(([v, l, c]) =>
          <div key={l} className="bg-gray-50 rounded-xl py-2 text-center"><div className={`text-xl font-bold ${c}`}>{v}</div><div className="text-[11px] text-gray-500">{l}</div></div>)}
      </div>
      <div className="text-xs text-gray-500 font-semibold mt-3 mb-0.5">Chưa về · {S.pending.length}</div>
      {S.pending.map(o => <OrderRow key={o.id} o={o} today={today} avg={S.avg} month={month} who={who} onEdit={onEdit}/>)}
      {!S.pending.length && <p className="text-sm text-gray-400 py-2">Không còn đơn nào chờ 🎉</p>}
      <div className="text-xs text-gray-500 font-semibold mt-3 mb-0.5">Đã nhận trong tháng · {S.received.length}</div>
      {S.received.map(o => <OrderRow key={o.id} o={o} today={today} avg={S.avg} who={who} onEdit={onEdit}/>)}
      {!S.received.length && <p className="text-sm text-gray-400 py-2">Chưa có</p>}
      <button onClick={onNew} className="w-full my-2 py-3 rounded-xl bg-purple-50 text-purple-800 font-semibold">+ Đơn đặt mới</button>
    </div>
  )
}
// Thêm / sửa đơn
function OrderSheet({ initial, who, today, onSave, onDelete, onClose, onToggle }) {
  const [f, setF] = useState(initial ? { ...initial, tracking: initial.tracking || '', eta: initial.eta || '' }
    : { title: '', tracking: '', order_date: today, eta: '' })
  const [share, setShare] = useState(() => shareOf(initial))
  const [err, setErr] = useState(''), [del, setDel] = useState(false)
  const canEdit = !initial || initial.owner === who || initial.shared
  const setEtaDays = n => setF(x => ({ ...x, eta: n ? addDays(x.order_date, n) : '' }))
  const save = () => {
    if (!f.title.trim()) { setErr('Chưa ghi mua gì'); return }
    if (f.eta && f.eta < f.order_date) { setErr('Ngày dự kiến về không thể trước ngày đặt'); return }
    onSave({ ...(initial ? { id: initial.id } : { owner: who }), title: f.title.trim(), tracking: f.tracking.trim() || null,
      order_date: f.order_date, eta: f.eta || null, ...(!initial || initial.owner === who ? { share_with: share } : {}) })
  }
  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-[70]" onClick={onClose}/>
      <div role="dialog" aria-label="Đơn đặt" className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-2xl bg-white rounded-t-3xl z-[71] px-4 pt-2 overflow-y-auto"
        style={{ maxHeight: '88dvh', paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}>
        <button onClick={onClose} className="block w-10 h-1.5 rounded-full bg-gray-300 mx-auto mb-3" aria-label="Đóng"/>
        <div className="text-[17px] font-bold text-gray-900 mb-2">{initial ? (initial.received_at ? '✅ ' : '📦 ') + initial.title : '📦 Đơn đặt mới'}</div>
        {initial && !initial.received_at && <>
          <div className="bg-amber-50 rounded-xl px-3 py-2.5 text-sm text-amber-900">
            <b>Đang về</b> · đặt {dm(initial.order_date)}, đã {daysBetween(today, initial.order_date)} ngày{initial.eta ? ` · dự kiến ${dm(initial.eta)}` : ''}
            <TrackCodes value={initial.tracking}/>
          </div>
          <button onClick={() => onToggle?.(initial)} className="w-full mt-2 py-3 rounded-xl bg-emerald-600 text-white font-semibold">✓ Đã nhận hàng</button>
          <div className="text-xs text-gray-400 mt-3 mb-1">Sửa thông tin đơn</div>
        </>}
        {initial?.received_at && <div className="bg-emerald-50 rounded-xl px-3 py-2.5 text-sm text-emerald-800 flex items-center justify-between">
          <span>Đã nhận {dm(initial.received_at)} · về sau {daysBetween(initial.received_at, initial.order_date)} ngày</span>
          <button onClick={() => onToggle?.(initial)} className="text-xs underline text-emerald-700">Bỏ đánh dấu</button></div>}
        <input value={f.title} onChange={e => { setF({ ...f, title: e.target.value }); setErr('') }} placeholder="Mua gì? Ví dụ: Cân tiểu ly · 1688" aria-label="Mua gì"
          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-base" autoFocus={!initial}/>
        <input value={f.tracking} onChange={e => setF({ ...f, tracking: e.target.value })} placeholder="Mã tracking (có thể thêm sau)" aria-label="Mã tracking"
          className="w-full mt-2 border border-purple-200 bg-purple-50/40 rounded-xl px-3 py-2.5 text-base"/>
        <div className="flex gap-2 mt-2">
          <label className="flex-1 text-xs text-gray-500">Ngày đặt
            <input type="date" value={f.order_date} onChange={e => e.target.value && setF({ ...f, order_date: e.target.value })}
              className="w-full min-w-0 block appearance-none mt-1 border border-gray-200 rounded-xl px-3 py-2 text-base bg-white"/></label>
          <label className="flex-1 text-xs text-gray-500">Dự kiến về
            <input type="date" value={f.eta} min={f.order_date} onChange={e => setF({ ...f, eta: e.target.value })}
              className="w-full min-w-0 block appearance-none mt-1 border border-gray-200 rounded-xl px-3 py-2 text-base bg-white"/></label>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">{ETA_CHOICES.map(([n, l]) =>
          <Chip key={l} on={n ? f.eta === addDays(f.order_date, n) : !f.eta} onClick={() => setEtaDays(n)}>{l}</Chip>)}</div>
        <span className="text-xs text-gray-500 font-semibold mt-4 mb-1.5 block">Ai thấy</span>
        <SharePick value={share} onChange={setShare} who={who} owner={initial?.owner || who} noun="đơn"/>
        {err && <p className="text-xs text-red-600 mt-2" role="alert">{err}</p>}
        <div className="flex gap-2 mt-3">
          {initial && (initial.owner === who) && <button onClick={() => del ? onDelete(initial.id) : setDel(true)}
            className={`flex-1 py-3 rounded-xl text-sm ${del ? 'bg-red-600 text-white' : 'bg-gray-100 text-red-600'}`}>{del ? 'Xoá đơn?' : 'Xoá'}</button>}
          <button onClick={onClose} className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-600 text-sm">Huỷ</button>
          {canEdit && <button onClick={save} className="flex-[1.4] py-3 rounded-xl bg-purple-600 text-white font-semibold">Lưu</button>}
        </div>
      </div>
    </>
  )
}

// ── NHẬP TAY: đã làm mà quên theo dõi → gõ số phút / số lượng là xong ──
function LogSheet({ daily: d, logs, today, onSave, onDelete, onClose }) {
  const [val, setVal] = useState(''), [day, setDay] = useState(today), [err, setErr] = useState('')
  const yday = addDays(today, -1)
  const dayLogs = logs.filter(l => l.daily_id === d.id && l.day === day)
  const unit = d.kind === 'count' ? (d.unit || '') : 'phút'
  const save = () => { const n = Math.round(Number(val)); if (!(n > 0)) { setErr(`Nhập số ${unit || 'lượng'} lớn hơn 0`); return } onSave(n, day); setVal(''); setErr('') }
  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-[60]" onClick={onClose}/>
      <div role="dialog" aria-label="Nhập tay" className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-2xl bg-white rounded-t-3xl z-[61] px-4 pt-2"
        style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}>
        <button onClick={onClose} className="block w-10 h-1.5 rounded-full bg-gray-300 mx-auto mb-3" aria-label="Đóng"/>
        <div className="text-[17px] font-bold text-gray-900">{d.emoji} {d.name}</div>
        <div className="text-sm text-gray-500 mb-3">{d.kind === 'count' ? 'Đã làm bao nhiêu?' : 'Đã làm bao nhiêu phút?'}</div>
        <div className="flex gap-2 items-center">
          <input type="number" inputMode="numeric" value={val} onChange={e => { setVal(e.target.value); setErr('') }} onKeyDown={e => e.key === 'Enter' && save()}
            placeholder="Ví dụ 45" aria-label="Giá trị" className="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-3 text-lg text-center font-semibold" autoFocus/>
          <span className="text-base text-gray-600 w-12">{unit}</span>
          <button onClick={save} className="bg-purple-600 text-white rounded-xl px-5 py-3 font-semibold">Lưu</button>
        </div>
        {err && <p className="text-xs text-red-600 mt-1" role="alert">{err}</p>}
        <div className="flex flex-wrap gap-1.5 mt-2">
          {quickSteps(d).map(n => <Chip key={n} on={Number(val) === n} onClick={() => { setVal(String(n)); setErr('') }}>{d.kind === 'count' ? n : du(n)}</Chip>)}
        </div>
        <div className="flex gap-1.5 mt-3 items-center">
          <span className="text-xs text-gray-500">Ghi cho</span>
          <Chip on={day === today} onClick={() => setDay(today)}>Hôm nay</Chip>
          <Chip on={day === yday} onClick={() => setDay(yday)}>Hôm qua</Chip>
        </div>
        <div className="text-xs text-gray-400 mt-4 mb-1">Đã ghi {day === today ? 'hôm nay' : 'hôm qua'} · {dval(d, dayLogs.reduce((a, l) => a + (l.end_at ? l.minutes : 0), 0))}</div>
        {dayLogs.length === 0 && <p className="text-sm text-gray-400 py-2">Chưa có</p>}
        {dayLogs.map(l => (
          <div key={l.id} className="flex items-center gap-2 py-2 border-b border-gray-100 last:border-0 text-sm">
            <span className="flex-1 text-gray-600">{l.manual ? 'Nhập tay' : l.end_at && l.end_at !== l.start_at ? `${hhmm(l.start_at)} – ${hhmm(l.end_at)}` : hhmm(l.start_at)}</span>
            <span className="font-semibold text-gray-800">{l.end_at ? dval(d, l.minutes) : 'đang chạy'}</span>
            {l.end_at && <button onClick={() => onDelete(l.id)} className="w-8 h-8 rounded-full bg-red-50 text-red-600 text-xs" aria-label="Xoá lần ghi này">✕</button>}
          </div>
        ))}
      </div>
    </>
  )
}


// ── AI THẤY: chạm chọn người — ai được chọn thì thấy và được nhắc. Dùng chung cho việc, đơn, Daily, kế hoạch ──
function SharePick({ value = [], onChange, who, owner, noun = 'việc' }) {
  const own = owner || who, mine = own === who
  const people = Object.keys(PEOPLE).filter(k => k !== own)
  const on = new Set(value)
  const pick = list => onChange(people.filter(k => list.includes(k)))
  const toggle = k => pick(on.has(k) ? value.filter(x => x !== k) : [...value, k])
  const others = value.filter(k => k !== who).map(k => nameOf(k, who))
  return (
    <div>
      <div className={`flex flex-wrap gap-2 ${mine ? '' : 'opacity-60'}`}>
        {people.map(k => (
          <button key={k} disabled={!mine} onClick={() => toggle(k)} aria-pressed={on.has(k)}
            className={`flex items-center gap-1.5 pl-1 pr-3 py-1 rounded-full border-2 text-sm ${on.has(k) ? 'border-purple-600 bg-purple-50 text-purple-800 font-semibold' : 'border-gray-200 bg-white text-gray-600'}`}>
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold ${AVA[k]}`}>{INI[k]}</span>
            {nameOf(k, who)}{on.has(k) && ' ✓'}</button>))}
      </div>
      {mine && <div className="flex gap-4 mt-2 text-xs">
        <button onClick={() => pick(people)} className="text-purple-700 font-medium">Cả nhà</button>
        {isKid(who) && <button onClick={() => pick(PARENTS)} className="text-purple-700 font-medium">Bố mẹ</button>}
        <button onClick={() => pick([])} className="text-gray-500">Chỉ mình tôi</button></div>}
      <p className="text-xs text-gray-500 mt-1.5">{!mine ? `${noun[0].toUpperCase() + noun.slice(1)} của ${nameOf(own, who)} — chỉ ${nameOf(own, who)} chia sẻ hoặc xoá được. Bạn vẫn sửa được.`
        : others.length ? `${others.join(', ')} thấy ${noun} này và được nhắc.` : '🔒 Chỉ bạn thấy.'}</p>
    </div>
  )
}

// ── CHI TIẾT VIỆC (To-do): chạm vào việc ở bất kỳ đâu đều mở bảng này ──
function TaskSheet({ t, iso, who, projects = [], tasks = [], onSave, onDelete, onTick, onClose }) {
  const series = isSeries(t)
  const [f, setF] = useState({ title: t.title, due_date: t.due_date, due_time: t.due_time || '', share: shareOf(t), project_id: t.project_id || '', group_name: t.group_name || '', remind_days: t.remind_days || 0 })
  const [rep, setRep] = useState(series
    ? { unit: t.repeat_unit, every: t.repeat_every || 1, start: t.repeat_start || t.due_date, until: t.repeat_until || '', custom: false }
    : { unit: '', every: 1, start: t.due_date, until: '', custom: false, after: t.repeat_after || 30, afterOn: !!t.repeat_after })
  const [confirmDel, setConfirmDel] = useState(false), [err, setErr] = useState('')
  const mine = t.owner === who
  const day = iso || t.due_date                                   // lần (ngày) đang xem — với việc lặp
  const done = isDoneOn(t, day)
  const save = () => {
    if (!f.title.trim()) { setErr('Chưa có tên việc'); return }
    const proj = projects.find(p => p.id === f.project_id)
    const base = { title: f.title.trim(), due_time: f.due_time || null,
      ...(mine ? { share_with: [...new Set([...f.share, ...shareOf(proj)])] } : {}),   // vào kế hoạch chung → người của kế hoạch cũng thấy
      project_id: f.project_id || null, group_name: f.project_id ? (f.group_name.trim() || null) : null,
      ...((Number(f.remind_days) || 0) !== (Number(t.remind_days) || 0) ? { remind_days: Number(f.remind_days) || 0 } : {}) }
    // Không lặp: ngày lấy từ ô ngày. Có lặp: ngày bắt đầu lấy từ bộ chọn lặp.
    if (!rep.unit && !f.due_date && !f.project_id) { setErr('Việc không thuộc kế hoạch cần có ngày — nếu không sẽ không hiện ở đâu cả'); return }
    const rolling = !rep.unit && rep.afterOn
    if (rolling && !(Number(rep.after) > 0)) { setErr('Nhập số ngày lặp lại sau khi xong'); return }
    if (rolling && !f.due_date) { setErr('Việc lặp "sau khi xong" cần ngày hẹn lần đầu'); return }
    const clearAfter = t.repeat_after && !rolling ? { repeat_after: null } : {}   // bỏ lặp sau khi xong
    onSave(rep.unit ? { ...base, ...repeatFields(rep), ...clearAfter } : { ...base, due_date: f.due_date || null, ...repeatFields(rep), ...clearAfter })
  }
  const lbl = 'text-xs text-gray-500 font-semibold mt-4 mb-1.5 block'
  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-[70]" onClick={onClose}/>
      <div role="dialog" aria-label="Chi tiết việc" className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-2xl bg-white rounded-t-3xl z-[71] px-4 pt-2 overflow-y-auto"
        style={{ maxHeight: '90dvh', paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}>
        <button onClick={onClose} className="block w-10 h-1.5 rounded-full bg-gray-300 mx-auto mb-2" aria-label="Đóng"/>
        <div className="flex items-center justify-between"><span className="text-xs text-gray-400">To-do{series ? ' · lặp lại' : ''}{day ? ' · ' + dm(day) : ''}</span>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 text-gray-500" aria-label="Đóng">✕</button></div>
        <input value={f.title} onChange={e => { setF({ ...f, title: e.target.value }); setErr('') }} aria-label="Tên việc"
          className="w-full text-lg font-semibold border-0 border-b-2 border-gray-100 rounded-none px-0 py-1.5 mb-3 focus:outline-none focus:border-purple-300"/>
        {(day || !series) && <button onClick={() => onTick(t, day)} className={`w-full py-3 rounded-xl font-bold ${done ? 'bg-gray-100 text-gray-600' : 'bg-emerald-600 text-white'}`}>
          {done ? '↩ Chưa xong' : series ? `✓ Xong lần ${dm(day)}` : isRolling(t) ? `✓ Xong · hẹn lần sau ${dm(rollNext(t, getLocalDateString()))}` : '✓ Xong'}</button>}

        <span className={lbl}>Ai thấy</span>
        <SharePick value={f.share} onChange={v => setF({ ...f, share: v })} who={who} owner={t.owner}/>

        <span className={lbl}>Khi nào</span>
        {!rep.unit && <div className="flex gap-2 items-center">
          <input type="date" value={f.due_date || ''} onChange={e => (e.target.value || f.project_id) && setF({ ...f, due_date: e.target.value || null })}
            className="flex-1 min-w-0 block appearance-none border border-gray-200 rounded-xl px-3 py-2.5 text-base bg-white" aria-label="Ngày"/>
          {f.project_id && f.due_date && <button onClick={() => setF({ ...f, due_date: null })} className="text-xs text-gray-500 underline">Bỏ ngày</button>}
        </div>}
        <div className="mt-2"><TimePicker value={f.due_time} onChange={h => setF({ ...f, due_time: h })}/></div>
        {(f.due_date || rep.unit) && <div className="mt-2"><RemindDays value={f.remind_days} onChange={n => setF({ ...f, remind_days: n })}/></div>}
        <div className="mt-2"><RepeatPicker value={rep} onChange={r => setRep(r.unit && !rep.unit ? { ...r, start: r.start || f.due_date || getLocalDateString() } : r)}/></div>
        {series && <p className="text-xs text-gray-500 mt-1.5">Sửa ở đây áp dụng cho cả chuỗi. Các lần đã tick vẫn được giữ.</p>}

        {projects.length > 0 && <><span className={lbl}>Thuộc kế hoạch</span>
          <div className="flex gap-2">
            <select value={f.project_id} onChange={e => setF({ ...f, project_id: e.target.value })} aria-label="Kế hoạch" className="flex-1 min-w-0 border border-gray-200 rounded-xl px-2 py-2.5 text-base bg-white">
              <option value="">Không thuộc kế hoạch</option>
              {projects.filter(p => !p.archived || p.id === f.project_id).map(p => <option key={p.id} value={p.id}>{p.emoji} {p.name}</option>)}
            </select>
            {f.project_id && <input value={f.group_name} onChange={e => setF({ ...f, group_name: e.target.value })} placeholder="Nhóm" list={'g-' + f.project_id}
              className="w-[38%] min-w-0 border border-gray-200 rounded-xl px-3 py-2.5 text-base"/>}
            {f.project_id && <datalist id={'g-' + f.project_id}>{projectGroups(f.project_id, tasks).map(x => <option key={x} value={x}/>)}</datalist>}
          </div></>}

        {err && <p className="text-xs text-red-600 mt-3" role="alert">{err}</p>}
        <div className="flex gap-2 mt-5 pt-3 border-t border-gray-100">
          {mine && <button onClick={() => series && !confirmDel ? setConfirmDel(true) : onDelete(t.id)}
            className={`px-4 py-3 rounded-xl text-sm ${confirmDel ? 'bg-red-600 text-white' : 'text-red-600'}`}>{confirmDel ? 'Xoá cả chuỗi?' : 'Xoá'}</button>}
          <button onClick={onClose} className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-600 text-sm">Huỷ</button>
          <button onClick={save} className="flex-[1.4] py-3 rounded-xl bg-purple-600 text-white font-semibold">Lưu</button>
        </div>
      </div>
    </>
  )
}


// ============================================
// 🔍 TÌM KIẾM — việc, đơn hàng (cả mã vận đơn), dự án, Daily
// Không cần dấu, không phân biệt hoa thường, gõ vài số cuối mã cũng ra.
// ============================================
const plainChar = c => c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
const plainStr = s => Array.from(String(s || '')).map(plainChar).join('')
const compactStr = s => plainStr(s).replace(/[\s,.;·\-_/]/g, '')
// Khớp khi MỌI từ gõ vào đều có trong nội dung; hoặc khi bỏ hết dấu cách/dấu chấm vẫn khớp (cho mã vận đơn)
function searchMatch(text, q) {
  const words = plainStr(q).split(/\s+/).filter(Boolean)
  if (!words.length) return false
  const t = plainStr(text)
  return words.every(w => t.includes(w)) || (compactStr(q).length >= 3 && compactStr(text).includes(compactStr(q)))
}
// Tô vàng phần khớp — ánh xạ từng ký tự gốc sang dạng không dấu, nên không lệch kể cả chữ dán từ nơi khác
function Hl({ text, q }) {
  const chars = Array.from(String(text || ''))
  const words = plainStr(q).split(/\s+/).filter(Boolean)
  if (!words.length) return <>{text}</>
  let p = '', owner = []                                         // owner[k] = chỉ số ký tự gốc của ký tự không dấu thứ k
  chars.forEach((c, i) => { const x = plainChar(c); p += x; for (let k = 0; k < x.length; k++) owner.push(i) })
  const mark = new Array(chars.length).fill(false)
  for (const w of words) { for (let i = p.indexOf(w); i >= 0; i = p.indexOf(w, i + 1)) for (let k = i; k < i + w.length; k++) mark[owner[k]] = true }
  chars.forEach((c, i) => { if (i && !plainChar(c)) mark[i] = mark[i - 1] })   // dấu tách rời đi cùng chữ cái đứng trước, không bị cắt khỏi chữ
  const out = []; let buf = '', on = false
  chars.forEach((c, i) => { if (mark[i] !== on) { if (buf) out.push(on ? <mark key={out.length} className="bg-amber-100 rounded px-px">{buf}</mark> : <span key={out.length}>{buf}</span>); buf = ''; on = mark[i] } buf += c })
  if (buf) out.push(on ? <mark key={out.length} className="bg-amber-100 rounded px-px">{buf}</mark> : <span key={out.length}>{buf}</span>)
  return <>{out}</>
}
const MAX_PER_GROUP = 30

// Khối kết quả: khai báo ngoài để React không dựng lại mỗi lần gõ
const SearchGroup = ({ label, items, render }) => items.length ? <>
  <div className="text-xs text-gray-500 font-semibold mt-4 mb-1.5 px-1">{label} · {items.length}</div>
  <div className="bg-white rounded-2xl overflow-hidden">{items.slice(0, MAX_PER_GROUP).map(render)}
    {items.length > MAX_PER_GROUP && <p className="text-xs text-gray-400 px-3 py-2">… còn {items.length - MAX_PER_GROUP} kết quả — gõ thêm chữ để thu hẹp</p>}</div></> : null
const SearchRow = ({ onClick, icon, title, sub, extra, status }) => (
  <button onClick={onClick} className="w-full flex items-center gap-2.5 px-3 py-2.5 border-b border-gray-50 last:border-0 text-left active:bg-gray-50">
    <span className="text-lg leading-none w-6 text-center flex-shrink-0">{icon}</span>
    <span className="flex-1 min-w-0"><span className="block text-[14px] text-gray-800">{title}</span>
      {sub && <span className="block text-xs text-gray-500 mt-0.5">{sub}</span>}{extra}</span>
    {status}
  </button>)

function SearchOverlay({ today, who, tasks, orders, projects, daily, notes = [], me, onClose, onOpenTask, onOpenOrder, onOpenProject, onOpenDaily, onOpenNote }) {
  const [q, setQ] = useState('')
  const inputRef = useRef(null)
  useEffect(() => { const t = setTimeout(() => inputRef.current?.focus(), 50); return () => clearTimeout(t) }, [])
  const projName = id => { const p = projects.find(x => x.id === id); return p ? `${p.emoji} ${p.name}` : '' }
  const r = useMemo(() => {
    if (!q.trim()) return null
    const tk = tasks.filter(t => searchMatch([t.title, t.note, projName(t.project_id), t.group_name].filter(Boolean).join(' '), q))
    // chưa xong lên trước (gần nhất trước), đã xong sau (mới nhất trước)
    const open = tk.filter(t => isSeries(t) || !t.done).sort((a, b) => String(a.due_date || '9999').localeCompare(String(b.due_date || '9999')))
    const done = tk.filter(t => !isSeries(t) && t.done).sort((a, b) => String(b.due_date || '').localeCompare(String(a.due_date || '')))
    const od = orders.filter(o => searchMatch(o.title + ' ' + (o.tracking || ''), q))
      .sort((a, b) => (a.received_at ? 1 : 0) - (b.received_at ? 1 : 0) || b.order_date.localeCompare(a.order_date))
    return { tasks: [...open, ...done], orders: od,
      projects: projects.filter(p => searchMatch(p.name, q)), daily: daily.filter(d => searchMatch(d.name, q)),
      notes: notes.filter(n => searchMatch(plain(n), q)) }
  }, [q, tasks, orders, projects, daily, notes])                       // eslint-disable-line react-hooks/exhaustive-deps
  const n = r ? r.tasks.length + r.orders.length + r.projects.length + r.daily.length + r.notes.length : 0
  const pill = (text, cls) => <span className={`text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0 ${cls}`}>{text}</span>
  const taskStatus = t => {
    if (isSeries(t)) { const nx = nextOccurrences(t, today, 1)[0]; return nx ? pill(nx === today ? 'Hôm nay' : 'Lần tới ' + dm(nx), 'bg-purple-50 text-purple-700') : pill('Đã hết lặp', 'bg-gray-100 text-gray-500') }
    if (t.done) return pill('✓ Đã xong', 'bg-emerald-50 text-emerald-700')
    if (!t.due_date) return pill('Chưa có ngày', 'bg-gray-100 text-gray-500')
    if (t.due_date < today) return pill(`Quá ${daysBetween(today, t.due_date)} ngày`, 'bg-red-100 text-red-700')
    return pill(t.due_date === today ? 'Hôm nay' : `Còn ${daysBetween(t.due_date, today)} ngày`, 'bg-gray-100 text-gray-600')
  }
  const orderStatus = o => o.received_at ? pill('✅ Về ' + dm(o.received_at), 'bg-emerald-50 text-emerald-700')
    : o.eta && o.eta < today ? pill(`Quá hẹn ${daysBetween(today, o.eta)} ngày`, 'bg-red-100 text-red-700')
    : pill(`Đang về · ${daysBetween(today, o.order_date)} ngày`, 'bg-amber-100 text-amber-800')
  return (
    <div className="fixed inset-0 z-[65] bg-gray-100 flex flex-col" role="dialog" aria-label="Tìm kiếm" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
      <div className="bg-white border-b border-gray-200"><div className="max-w-2xl mx-auto flex items-center gap-2 px-3 py-2.5">
        <span className="text-lg">🔍</span>
        <input ref={inputRef} value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm việc, mã vận đơn, kế hoạch…" aria-label="Nội dung tìm"
          enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} className="flex-1 min-w-0 text-base py-1.5 outline-none bg-transparent"/>
        {q && <button onClick={() => { setQ(''); inputRef.current?.focus() }} className="w-7 h-7 rounded-full bg-gray-100 text-gray-500 text-xs" aria-label="Xoá chữ">✕</button>}
        <button onClick={onClose} className="text-sm font-semibold text-purple-700 px-1">Đóng</button>
      </div></div>
      <div className="flex-1 overflow-y-auto" style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}><div className="max-w-2xl mx-auto px-3">
        {!r && <div className="bg-white rounded-2xl p-3.5 mt-3 text-[13px] text-gray-600 leading-relaxed">
          <b>Gõ bất kỳ phần nào:</b><br/>• tên việc, không cần dấu — "an co" vẫn ra "ăn cỗ"<br/>• vài số cuối mã vận đơn — "4982"<br/>• tên kế hoạch, tên Daily, nội dung ghi chú</div>}
        {r && n === 0 && <p className="text-center text-sm text-gray-400 mt-10">Không tìm thấy "{q}"<br/><span className="text-xs">Thử bỏ bớt từ, hoặc gõ vài số cuối của mã</span></p>}
        {r && <>
          <SearchGroup label="☑️ Việc" items={r.tasks} render={t => <SearchRow key={t.id} onClick={() => onOpenTask(t, isSeries(t) ? (nextOccurrences(t, today, 1)[0] || t.repeat_start) : t.due_date)}
            icon={isSeries(t) ? '↻' : '☑️'} title={<Hl text={t.title} q={q}/>} status={taskStatus(t)}
            sub={[t.due_date && !isSeries(t) && dm(t.due_date), t.due_time, isSeries(t) && describe(t), isRolling(t) && `↻ ${t.repeat_after} ngày sau khi xong`, t.project_id && <Hl key="p" text={projName(t.project_id)} q={q}/>,
              t.shared && (t.owner === who ? '👥' : '👥 của ' + nameOf(t.owner, who))].filter(Boolean).reduce((a, x, i) => i ? [...a, ' · ', x] : [x], [])}/>}/>
          <SearchGroup label="📦 Đơn hàng" items={r.orders} render={o => { const hit = trackingCodes(o.tracking).find(c => compactStr(c).includes(compactStr(q)) && compactStr(q).length >= 3)
            return <SearchRow key={o.id} onClick={() => onOpenOrder(o)} icon={o.received_at ? '✅' : '📦'} title={<Hl text={o.title} q={q}/>} status={orderStatus(o)}
              sub={`Đặt ${dm(o.order_date)}${o.received_at ? ` → về ${dm(o.received_at)} (sau ${daysBetween(o.received_at, o.order_date)} ngày)` : ''}`}
              extra={hit && <span className="block text-xs text-purple-800 font-mono mt-0.5">🔎 <Hl text={hit} q={q}/></span>}/> }}/>
          <SearchGroup label="🎯 Kế hoạch" items={r.projects} render={p => <SearchRow key={p.id} onClick={() => onOpenProject(p.id)} icon={p.emoji} title={<Hl text={p.name} q={q}/>}
            sub={(g => `${g.done}/${g.total} việc xong${p.archived ? ' · đã lưu trữ' : ''}`)(projectProgress(p.id, tasks, today))}/>}/>
          <SearchGroup label="◎ Daily" items={r.daily} render={d => <SearchRow key={d.id} onClick={() => onOpenDaily(d)} icon={d.emoji} title={<Hl text={d.name} q={q}/>}
            sub={`Daily · ${d.kind === 'tick' ? 'đánh dấu' : dval(d, d.target_min)}${d.archived ? ' · đã lưu trữ' : ''}`}/>}/>
          <SearchGroup label="📝 Ghi chú" items={r.notes} render={x => <SearchRow key={x.id} onClick={() => onOpenNote(x.id)} icon="📝" title={<Hl text={x.title || 'Ghi chú không tên'} q={q}/>}
            sub={[notePreview(x).slice(0, 60), noteRole(x, me) !== 'own' && 'của ' + nameOf(x.owner, me)].filter(Boolean).join(' · ')}/>}/>
        </>}
      </div></div>
    </div>
  )
}


// ── RÀ SOÁT VIỆC QUÁ HẠN: xử lý từng việc ngay tại dòng ──
function ReviewSheet({ late, lateOrders = [], today, who, onDone, onMove, onDelete, onOpen, onMoveAll, onReceive, onOpenOrder, onMarkMissed, onClose }) {
  const [confirmDel, setConfirmDel] = useState(null)
  const missedOf = t => occurrencesBetween(t, addDays(today, -30), addDays(today, -1)).filter(d => !isDoneOn(t, d))
  const movable = late.filter(({ t }) => !isSeries(t))
  const btn = 'px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap'
  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-[60]" onClick={onClose}/>
      <div role="dialog" aria-label="Rà soát việc quá hạn" className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-2xl bg-white rounded-t-3xl z-[61] px-4 pt-2 overflow-y-auto"
        style={{ maxHeight: '88dvh', paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}>
        <button onClick={onClose} className="block w-10 h-1.5 rounded-full bg-gray-300 mx-auto mb-2" aria-label="Đóng"/>
        <div className="flex items-center justify-between mb-1">
          <div className="text-[17px] font-bold text-gray-900">⚠️ Việc quá hạn chưa làm</div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 text-gray-500" aria-label="Đóng">✕</button>
        </div>
        {!late.length && !lateOrders.length ? <p className="text-center text-emerald-700 py-8 text-[15px]">✓ Đã rà soát xong — không còn việc quá hạn</p> : <>
          <p className="text-xs text-gray-500 mb-2">Mỗi việc: đã làm thì ✓, chưa làm thì dời ngày, không cần nữa thì xoá. Chạm tên để xem chi tiết.</p>
          {late.length > 0 && <div className="text-xs text-gray-500 font-semibold mt-1 mb-1">☑️ Việc · {late.length}</div>}
          {movable.length > 1 && <button onClick={() => onMoveAll(movable.map(x => x.t))} className="w-full mb-2 py-2.5 rounded-xl bg-purple-50 text-purple-800 text-sm font-semibold">Dời cả {movable.length} việc sang hôm nay</button>}
          {late.map(({ t, date }) => {
            const series = isSeries(t), mine = t.owner === who
            const missed = series ? missedOf(t) : []
            return (
              <div key={t.id + date} className="border-b border-gray-100 py-2.5">
                <button onClick={() => onOpen(t, date)} className="w-full text-left">
                  <div className="text-[15px] text-gray-800">{series && '↻ '}{t.title}{t.shared && ' 👥'}</div>
                  <div className="text-xs text-red-600 mt-0.5">{series && missed.length > 1
                    ? `Lỡ ${missed.length} lần · từ ${dm(missed[0])} đến ${dm(missed[missed.length - 1])}`
                    : `Quá ${daysBetween(today, date)} ngày · ${dm(date)}${t.due_time ? ' · ' + t.due_time : ''}${series ? ' · lần lặp bị lỡ' : ''}`}</div>
                </button>
                <div className="flex gap-1.5 mt-2 flex-wrap">
                  {series && missed.length > 1
                    ? <button onClick={() => onMarkMissed(t, missed)} className={`${btn} bg-emerald-600 text-white`}>✓ Đánh dấu cả {missed.length} lần</button>
                    : <button onClick={() => onDone(t, date)} className={`${btn} bg-emerald-600 text-white`}>{series ? '✓ Đã làm' : '✓ Xong'}</button>}
                  {series
                    ? (missed.length > 1
                      ? <button onClick={() => onDone(t, date)} className={`${btn} bg-gray-100 text-gray-600`}>Chỉ lần {dm(date)}</button>
                      : <button onClick={() => onDone(t, date)} className={`${btn} bg-gray-100 text-gray-600`}>Bỏ qua lần này</button>)
                    : <>
                      <button onClick={() => onMove(t, today)} className={`${btn} bg-purple-600 text-white`}>→ Hôm nay</button>
                      <button onClick={() => onMove(t, addDays(today, 1))} className={`${btn} bg-purple-50 text-purple-800`}>→ Mai</button>
                      {mine && (confirmDel === t.id
                        ? <button onClick={() => { onDelete(t); setConfirmDel(null) }} className={`${btn} bg-red-600 text-white`}>Xoá thật?</button>
                        : <button onClick={() => setConfirmDel(t.id)} className={`${btn} text-red-600`}>Xoá</button>)}
                    </>}
                </div>
              </div>)
          })}
          {lateOrders.length > 0 && <div className="text-xs text-gray-500 font-semibold mt-4 mb-1">📦 Đơn quá ngày dự kiến về · {lateOrders.length}</div>}
          {lateOrders.map(o => (
            <div key={o.id} className="border-b border-gray-100 py-2.5">
              <button onClick={() => onOpenOrder(o)} className="w-full text-left">
                <div className="text-[15px] text-gray-800">📦 {o.title}{o.shared && ' 👥'}</div>
                <div className="text-xs text-red-600 mt-0.5">Quá hẹn {daysBetween(today, o.eta)} ngày · dự kiến {dm(o.eta)} · đặt {dm(o.order_date)}</div>
              </button>
              <div className="flex gap-1.5 mt-2">
                <button onClick={() => onReceive(o)} className={`${btn} bg-emerald-600 text-white`}>✓ Đã nhận</button>
                <button onClick={() => onOpenOrder(o)} className={`${btn} bg-gray-100 text-gray-700`}>Xem đơn, sửa ngày về</button>
              </div>
            </div>))}
        </>}
      </div>
    </>
  )
}


function FocusCard({ projects, tasks, today, onPull, onOpenPlan }) {
  const rows = projects.filter(p => !p.archived && p.deadline).map(p => ({ p, n: nextPlanTask(p, tasks) })).filter(x => x.n)
    .sort((a, b) => (a.n.group.due || a.p.deadline).localeCompare(b.n.group.due || b.p.deadline)).slice(0, 3)
  if (!rows.length) return null
  return (
    <div className="bg-white rounded-2xl border-2 border-purple-600 px-3 pt-2.5 pb-1 mt-3" aria-label="Trọng tâm hôm nay">
      <div className="text-[15px] font-bold text-gray-900">🎯 Trọng tâm hôm nay</div>
      {rows.map(({ p, n }) => {
        const gDue = n.group.due, gLate = gDue && gDue < today, gSoon = gDue && !gLate && daysBetween(gDue, today) <= 14
        return (
          <div key={p.id} className="flex items-center gap-2.5 py-2 border-t border-gray-100 first:border-0">
            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: p.color }}/>
            <button onClick={() => onOpenPlan(p.id)} className="flex-1 min-w-0 text-left">
              <span className="block text-[14px] text-gray-800 truncate">{n.t.title}</span>
              <span className="block text-xs text-gray-500 truncate">{p.emoji} {p.name} · {n.group.name}
                {gLate ? <b className="text-red-600 font-normal"> · hạng mục quá hạn</b> : gSoon ? <b className="text-amber-700 font-normal"> · hạn {dm(gDue)}</b> : null}</span>
            </button>
            <button onClick={() => onPull(n.t)} className="bg-purple-600 text-white text-xs font-semibold rounded-xl px-3 py-2 whitespace-nowrap">＋ Hôm nay</button>
          </div>)
      })}
    </div>
  )
}

function DaySheet({ iso, today, who, cfg, showHair = true, tasks, projects = [], orders = [], flags = [], cycEvents = [], onOpenPlan, onAddOrder, onToggleOrder, onEditOrder, onOpenTask, daily, logs, now, links = [], onNavigate, onClose, onAdd, onEdit, onDelete, onTick }) {
  const [text, setText] = useState('')
  const [opt, setOpt] = useState({ due_time: '', share: [], project_id: '', remind_days: 0 })
  const [track, setTrack] = useState(false), [trk, setTrk] = useState(''), [etaN, setEtaN] = useState('')   // 📦 Theo dõi hàng
  const [rep, setRep] = useState({ unit: '', every: 1, start: iso, until: '', custom: false })
  const d = pdate(iso), L = lunarOf(iso), trai = isTraiDay(iso, cfg)
  const hair = hairOf(iso)
  const nextGood = hair && !hair.good ? (() => { for (let i = 1; i <= 10; i++) { const s = addDays(iso, i); if (hairOf(s)?.good) return s } return null })() : null
  const dayOrders = orders.filter(o => o.order_date === iso || (o.eta === iso && !o.received_at))
  const list = tasks.filter(t => occurrencesBetween(t, iso, iso).length).sort((a, b) => (a.due_time || '99').localeCompare(b.due_time || '99'))
  const ds = daily.filter(x => isDailyDay(x, iso))
  const add = () => {
    if (!rep.unit && rep.afterOn && !(Number(rep.after) > 0)) return   // đang chọn "sau khi xong" mà chưa nhập số ngày
    const t = text.trim(); if (!t) return
    if (track) {                                     // đơn đặt: ngày đang mở là ngày đặt
      onAddOrder?.({ owner: who, title: t, tracking: trk.trim() || null, order_date: iso, eta: etaN ? addDays(iso, etaN) : null, share_with: opt.share })
      setText(''); setTrk(''); setEtaN(''); setTrack(false); return
    }
    onAdd({ title: t, due_date: iso, due_time: opt.due_time || null, share_with: opt.share, project_id: opt.project_id || null, ...repeatFields(rep),
      ...(opt.remind_days ? { remind_days: opt.remind_days } : {}) })   // chỉ gửi khi có nhắc (an toàn nếu chưa chạy SQL)
    setText(''); setOpt({ due_time: '', share: [], project_id: '', remind_days: 0 }); setRep({ unit: '', every: 1, start: iso, until: '', custom: false })
  }
  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-[60]" onClick={onClose}/>
      <div role="dialog" aria-label="Chi tiết ngày" className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-2xl bg-white rounded-t-3xl z-[61] overflow-y-auto px-4 pt-2"
        style={{ maxHeight: '88dvh', paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}>
        <button onClick={onClose} className="block w-10 h-1.5 rounded-full bg-gray-300 mx-auto mb-3" aria-label="Đóng"/>
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <div className="text-lg font-bold text-gray-900">{iso === today ? 'Hôm nay' : WD_FULL[d.getDay()]}, {d.getDate()}/{d.getMonth() + 1}</div>
            <div className="text-sm text-orange-700">{L.day === 15 ? 'Rằm' : 'Mùng ' + L.day} tháng {L.month}{L.leap ? ' nhuận' : ''} âm{L.len === 29 && <span className="text-gray-400"> · tháng thiếu</span>}</div>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-gray-100 text-gray-500" aria-label="Đóng">✕</button>
        </div>
        {trai && <div className="mt-3 bg-emerald-50 text-emerald-800 rounded-xl px-3 py-2.5 text-sm font-semibold">🌿 Ngày trai — ăn chay{isMakeupDay(iso) ? ' · ăn bù ngày 27 tháng thiếu' : ''}</div>}
        {showHair && hair && (
          <div className={`mt-2 rounded-xl px-3 py-2.5 border-[1.5px] ${hair.good ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'}`}>
            <div className="text-xs text-gray-500">✂️ Cắt tóc, cắt móng tay</div>
            <div className={`text-[16px] mt-0.5 ${hair.good ? 'text-red-700 font-bold' : 'text-gray-900'}`}>{hair.text}</div>
            <div className={`text-xs mt-0.5 ${hair.good ? 'text-red-600' : 'text-gray-500'}`}>
              {hair.good ? 'Ngày tốt' : 'Không nên'}{!hair.good && nextGood && ` · ngày tốt gần nhất ${dm(nextGood)}: ${hairOf(nextGood).text}`}</div>
          </div>
        )}
        {cycEvents.map((e, i) => (
          <div key={'c' + i} className={`mt-2 flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] ${e.kind === 'start' ? 'bg-emerald-50 text-emerald-900' : e.kind === 'rest' ? 'bg-gray-100 text-gray-700' : 'bg-amber-50 text-amber-900'}`}>
            <span>{e.kind === 'start' ? '💊' : e.kind === 'rest' ? '⏸' : e.kind === 'warnEnd' ? '⏳' : '🔔'}</span>
            <span className="flex-1 min-w-0"><b>{e.kind === 'start' ? `Bắt đầu đợt ${e.round}` : e.kind === 'rest' ? `Bắt đầu nghỉ · dùng lại ${dm(e.back)}`
              : e.kind === 'warnEnd' ? `Còn ${e.days} ngày hết đợt ${e.round} (${dm(e.end)})` : `Còn ${e.days} ngày dùng lại (${dm(e.back)})`}</b> · {e.d.emoji} {e.d.name}</span>
          </div>))}
        {flags.map((f, i) => (
          <button key={i} onClick={() => onOpenPlan?.(f.p.id)} className="mt-2 w-full flex items-center gap-2 rounded-xl px-3 py-2.5 bg-amber-50 text-amber-900 text-[13px] text-left">
            <span>🏁</span><span className="flex-1 min-w-0"><b>{f.label}</b> · {f.p.emoji} {f.p.name}</span><span className="text-purple-700 font-semibold whitespace-nowrap">Mở ›</span>
          </button>))}

        <div className="flex gap-2 mt-3">
          <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()}
            placeholder={track ? 'Mua gì? Ví dụ: Cân tiểu ly · 1688' : '+ Thêm việc cho ngày này…'} className="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-2.5 text-base"/>
          <button onClick={add} className="bg-purple-600 text-white rounded-xl px-4 font-semibold">Thêm</button>
        </div>
        {track && <>
          <input value={trk} onChange={e => setTrk(e.target.value)} placeholder="Mã tracking (có thể thêm sau)" aria-label="Mã tracking"
            className="w-full mt-2 border border-purple-200 bg-purple-50/40 rounded-xl px-3 py-2.5 text-base"/>
          <div className="flex flex-wrap gap-1.5 mt-2 items-center"><span className="text-xs text-gray-500">Đặt {dm(iso)} · dự kiến về:</span>
            {ETA_CHOICES.map(([n, l]) => <Chip key={l} on={etaN === n} onClick={() => setEtaN(n)}>{l}</Chip>)}</div>
        </>}
        {!track && <div className="pt-2"><TimePicker value={opt.due_time} onChange={h => setOpt(o => ({ ...o, due_time: h }))}/></div>}
        {!track && <div className="pt-2"><RemindDays value={opt.remind_days} onChange={n => setOpt(o => ({ ...o, remind_days: n }))}/></div>}
        <div className="flex flex-wrap gap-1.5 pt-1.5">
          {Object.keys(PEOPLE).filter(k => k !== who).map(k => <Chip key={k} on={opt.share.includes(k)}
            onClick={() => setOpt(o => ({ ...o, share: o.share.includes(k) ? o.share.filter(x => x !== k) : [...o.share, k] }))}>👥 {nameOf(k, who)}</Chip>)}
          <button onClick={() => setTrack(!track)} aria-pressed={track}
            className={`text-[13px] px-3 py-2 rounded-full whitespace-nowrap border-[1.5px] ${track ? 'bg-purple-600 text-white border-purple-600 font-semibold shadow-sm' : 'bg-white text-purple-700 border-purple-300 border-dashed'}`}>📦 Theo dõi hàng</button>
        </div>
        {!track && <div className="pt-1.5"><RepeatPicker value={rep} onChange={setRep}/></div>}
        {!track && projects.some(p => !p.archived) && <div className="flex gap-1.5 overflow-x-auto pt-1.5 no-scrollbar">
          <Chip on={!opt.project_id} onClick={() => setOpt(o => ({ ...o, project_id: '' }))}>Không thuộc kế hoạch</Chip>
          {projects.filter(p => !p.archived).map(p => <Chip key={p.id} on={opt.project_id === p.id} onClick={() => setOpt(o => ({ ...o, project_id: p.id, share: [...new Set([...o.share, ...shareOf(p)])].filter(k => k !== who) }))}>{p.emoji} {p.name}</Chip>)}
        </div>}

        <div className="text-[13px] text-gray-400 mt-4 mb-1">To-do · {list.filter(t => !isDoneOn(t, iso)).length + dayOrders.filter(o => !o.received_at).length} việc</div>
        {dayOrders.map(o => (
          <div key={'o' + o.id} className={`border-b border-gray-100 py-2 ${o.received_at ? 'opacity-70' : ''}`}>
            <button onClick={() => onEditOrder?.(o)} className="w-full text-left flex items-start gap-3">
              <span className="w-8 text-center text-xl leading-none mt-0.5">{o.received_at ? '✅' : '📦'}</span>
              <div className="flex-1 min-w-0">
                <div className={`text-[15px] ${o.received_at ? 'text-gray-400' : 'text-gray-800'}`}>{o.title}</div>
                <div className="text-xs text-gray-400 mt-0.5">{o.received_at ? `Đã nhận ${dm(o.received_at)}` : `${o.order_date === iso ? 'Đặt ngày này' : 'Dự kiến về ngày này'} · chạm để xem, đánh dấu đã nhận`}</div>
              </div>
              <span className="text-gray-300 text-lg">›</span>
            </button>
            {!o.received_at && <div className="pl-11"><TrackCodes value={o.tracking}/></div>}
          </div>
        ))}
        {list.length === 0 && dayOrders.length === 0 && <p className="text-sm text-gray-400 text-center py-4">Chưa có việc — gõ vào ô ở trên để thêm</p>}
        {list.map(t => {
          const done = isDoneOn(t, iso), next = isSeries(t) ? nextOccurrences(t, addDays(iso, 1), 1)[0] : null
          return (
              <div key={t.id} className="flex items-center gap-4 border-b border-gray-100">
                <button onClick={() => onTick(t, iso)} aria-label={done ? 'Bỏ đánh dấu' : 'Đánh dấu xong'}
                  className={`w-8 h-8 rounded-full border-2 flex-shrink-0 flex items-center justify-center text-white ${done ? 'bg-emerald-500 border-emerald-500' : 'border-gray-300'}`}>{done && '✓'}</button>
                <button onClick={() => onOpenTask(t, iso)} className="flex-1 text-left py-3 min-w-0">
                  <div className={`text-[15px] ${done ? 'line-through text-gray-400' : 'text-gray-800'}`}>{t.title}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{[t.due_time && '⏰ ' + t.due_time,
                    t.project_id && (p => p ? p.emoji + ' ' + p.name + (t.group_name ? ' · ' + t.group_name : '') : null)(projects.find(p => p.id === t.project_id)),
                    t.shared && (t.owner === who ? '👥 ' + shareOf(t).map(k => nameOf(k, who)).join(', ') : '👥 của ' + nameOf(t.owner, who))].filter(Boolean).join(' · ')}</div>
                  {isSeries(t) && <div className="text-xs text-purple-700 mt-0.5">↻ {describe(t)}{next ? ` · lần tới ${dm(next)}` : ' · lần cuối'}</div>}
                  {isRolling(t) && <div className="text-xs text-purple-700 mt-0.5">↻ {t.repeat_after} ngày sau khi xong{t.done_dates?.length ? ` · lần trước ${dm(t.done_dates[t.done_dates.length - 1])}` : ''}</div>}
                </button>
                <span className="text-gray-300 text-lg">›</span>
              </div>
            )
        })}

        {links.length > 0 && <>
          <div className="text-[13px] text-gray-400 mt-4 mb-1">Từ Trang sức & Lab · bấm để mở đúng món</div>
          {links.map(g => <LinkGroup key={g.kind} g={g} onNavigate={onNavigate}/>)}
        </>}

        {ds.length > 0 && iso <= today && <>
          <div className="text-[13px] text-gray-400 mt-4 mb-1">Daily {iso === today ? 'hôm nay' : 'ngày này'}</div>
          <div className="flex gap-3 overflow-x-auto py-1 no-scrollbar">
            {ds.map(x => { const p = dailyProgress(x, logs, iso, now); return (
              <div key={x.id} className="flex flex-col items-center flex-shrink-0">
                <div className="relative"><Ring pct={p.pct} color={x.color} size={40}/><span className="absolute inset-0 flex items-center justify-center text-sm">{x.emoji}</span></div>
                <span className="text-[11px] text-gray-500">{p.pct}%</span></div>) })}
          </div>
          {iso === today && <p className="text-xs text-gray-400">Bấm giờ ở thẻ Daily bên dưới lịch</p>}
        </>}
      </div>
    </>
  )
}


// ── DỰ ÁN ──
const P_EMOJI = ['📁', '🧪', '💎', '✈️', '🏠', '📚', '💻', '🍵', '🎯', '🛠️', '🌿', '⭐']
function ProjectForm({ initial, who, onSave, onCancel, onDelete }) {
  const [f, setF] = useState(initial ? { ...initial, goal: initial.goal || '', deadline: initial.deadline || '' }
    : { name: '', emoji: '🎯', color: '#7F77DD', goal: '', deadline: '' })
  const [share, setShare] = useState(() => shareOf(initial))
  const [err, setErr] = useState(''), [look, setLook] = useState(false), [confirm, setConfirm] = useState(false)
  const save = () => {
    if (!f.name.trim()) { setErr('Nhập tên mục tiêu lớn'); return }
    if (!f.deadline) { setErr('Chọn ngày hoàn thành'); return }
    onSave({ name: f.name.trim(), emoji: f.emoji, color: f.color, ...(!initial || initial.owner === who ? { share_with: share } : {}), goal: f.goal.trim() || null, deadline: f.deadline })
  }
  const canShare = !initial || initial.owner === who
  const lbl = 'text-xs text-gray-500 font-semibold flex flex-col gap-1'
  return (
    <div className="bg-white rounded-2xl p-4 flex flex-col gap-3.5">
      {!initial && <div className="text-base font-bold text-gray-800">① Tạo mục tiêu lớn</div>}
      <label className={lbl}>Mục tiêu lớn
        <input value={f.name} onChange={e => { setF({ ...f, name: e.target.value }); setErr('') }} placeholder="Ví dụ: Khai trương Tứ Quý Đường"
          aria-label="Tên kế hoạch" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-base font-normal" autoFocus={!initial}/></label>
      <label className={lbl}><span>Kết quả cụ thể muốn đạt <span className="font-normal text-gray-400">(không bắt buộc)</span></span>
        <input value={f.goal} onChange={e => setF({ ...f, goal: e.target.value })} placeholder="Ví dụ: đủ menu 12 món, 30 khách tuần đầu" aria-label="Mục tiêu"
          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-base font-normal"/></label>
      <label className={lbl}>Ngày hoàn thành
        <input type="date" value={f.deadline} onChange={e => { setF({ ...f, deadline: e.target.value }); setErr('') }} aria-label="Hạn chót"
          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-base block appearance-none min-w-0 bg-white font-normal"/></label>
      <div><span className="text-xs text-gray-500 font-semibold mb-1.5 block">Ai thấy</span>
        <SharePick value={share} onChange={setShare} who={who} owner={initial?.owner || who} noun="kế hoạch"/></div>
      <button onClick={() => setLook(!look)} className="self-start text-xs text-gray-500">{f.emoji} Biểu tượng & màu {look ? '▾' : '▸'}</button>
      {look && <>
        <div className="flex flex-wrap gap-1.5 -mt-1">{P_EMOJI.map(e => <Chip key={e} on={f.emoji === e} onClick={() => setF({ ...f, emoji: e })} cls="text-lg px-2.5 py-1">{e}</Chip>)}</div>
        <div className="flex flex-wrap gap-2.5">{COLORS.map(c => <button key={c} onClick={() => setF({ ...f, color: c })} aria-label={'Màu ' + c}
          aria-pressed={f.color === c} className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold" style={{ background: c, outline: f.color === c ? '3px solid #1F2937' : 'none', outlineOffset: 2 }}>{f.color === c && '✓'}</button>)}</div>
      </>}
      {err && <p className="text-xs text-red-600" role="alert">{err}</p>}
      <div className="flex gap-2">
        {initial && canShare && <button onClick={() => confirm ? onDelete() : setConfirm(true)}
          className={`flex-1 py-2.5 rounded-xl text-sm ${confirm ? 'bg-red-600 text-white' : 'bg-gray-100 text-red-600'}`}>{confirm ? 'Xoá? Việc vẫn giữ' : 'Xoá'}</button>}
        <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-600 text-sm">Huỷ</button>
        <button onClick={save} className="flex-1 py-2.5 rounded-xl bg-purple-600 text-white text-sm font-semibold">{initial ? 'Lưu' : 'Tạo kế hoạch'}</button>
      </div>
    </div>
  )
}

const WD_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
// Màu theo tình trạng: xong · đúng tiến độ · có nguy cơ trễ · trễ
const PSTATE = {
  done: ['border-emerald-300', 'text-emerald-700', '✓ Xong'], ok: ['border-emerald-500', 'text-emerald-700', 'Đúng tiến độ'],
  risk: ['border-amber-400', 'text-amber-700 font-semibold', 'Có nguy cơ trễ'], late: ['border-red-500', 'text-red-600 font-semibold', 'Trễ'],
  empty: ['border-gray-200', 'text-gray-400', 'Chưa có việc'], nodue: ['border-gray-200', 'text-gray-400', 'Chưa có hạn'] }
const LIGHT = { ok: ['bg-emerald-800', '🟢 Đúng tiến độ'], done: ['bg-emerald-800', '✅ Đã hoàn thành'], risk: ['bg-amber-800', '🟠 Có nguy cơ trễ'], late: ['bg-red-800', '🔴 Trễ'], empty: ['bg-gray-600', 'Chưa có mục tiêu nhỏ'], notask: ['bg-gray-600', 'Chưa có việc nào — thêm việc vào mục tiêu nhỏ'] }
const lightText = g => g.light === 'late' ? `🔴 Trễ: ${g.late} mục tiêu nhỏ quá hạn` : g.light === 'risk' ? `🟠 Có nguy cơ trễ: ${g.risk} mục tiêu nhỏ` : LIGHT[g.light][1]

function ProjectCard({ p, tasks, today, onOpen }) {
  const g = planProgress(p, tasks, today)
  return (
    <button onClick={() => onOpen(p.id)} className="w-full bg-white rounded-2xl p-3.5 text-left active:scale-[0.99] flex items-center gap-3">
      <Ring pct={g.pct} color={p.color} size={48} label={g.pct + '%'}/>
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <span className="text-[15px] font-semibold text-gray-800 truncate">{p.emoji} {p.name}{p.shared && ' 👥'}</span>
        <span className="text-xs text-gray-500">{p.deadline ? `Hoàn thành ${dm(p.deadline)}${g.daysLeft >= 0 ? ` · còn ${g.daysLeft} ngày` : ''} · ` : ''}{g.done}/{g.total} việc</span>
        <span className="text-xs text-gray-600">{lightText(g)}</span>
      </div>
      <span className="text-gray-300 text-xl">›</span>
    </button>
  )
}

function ProjectsPage({ who, projects, tasks, today, onOpen, onSave, onBack }) {
  const [adding, setAdding] = useState(false), [showArch, setShowArch] = useState(false)
  const active = projects.filter(p => !p.archived), arch = projects.filter(p => p.archived)


  return (
    <div className="pb-6">
      <header className="dau-man bg-white border-b border-gray-200 sticky top-0 z-30"><div className="max-w-2xl mx-auto px-2 py-2 flex items-center">
        <button onClick={onBack} className="w-11 h-11 text-2xl text-gray-500" aria-label="Quay lại">‹</button>
        <h2 className="flex-1 text-center text-lg font-bold text-gray-800">Kế hoạch</h2>
        <button onClick={() => setAdding(true)} className="w-11 h-11 text-2xl text-purple-600" aria-label="Thêm kế hoạch">+</button></div></header>
      <div className="max-w-2xl mx-auto px-3 pt-3 flex flex-col gap-2.5">
        {adding && <ProjectForm who={who} onCancel={() => setAdding(false)} onSave={f => { onSave({ owner: who, start_date: today, ...f }); setAdding(false) }}/>}
        {active.map(p => <ProjectCard key={p.id} p={p} tasks={tasks} today={today} onOpen={onOpen}/>)}
        {!active.length && !adding && <button onClick={() => setAdding(true)} className="bg-white rounded-2xl p-6 text-center text-sm text-gray-500 border-2 border-dashed border-gray-200">
          Chưa có kế hoạch nào · bấm để tạo kế hoạch đầu tiên</button>}
        {arch.length > 0 && <button onClick={() => setShowArch(!showArch)} className="text-xs text-gray-400 py-2">{showArch ? '▾' : '▸'} Đã lưu trữ · {arch.length}</button>}
        {showArch && arch.map(p => <div key={p.id} className="opacity-60"><ProjectCard p={p} tasks={tasks} today={today} onOpen={onOpen}/></div>)}
      </div>
    </div>
  )
}

function ProjectDetail({ who, project: p, tasks, today, daily = [], logs = [], onSaveProject, onDeleteProject, onAdd, onTick, onOpenTask, onRemoveGroup, onAdoptGroup, onBack }) {
  const [editP, setEditP] = useState(false)
  const [open, setOpen] = useState(() => new Set())
  const [newSubs, setNewSubs] = useState(''), [subErr, setSubErr] = useState('')
  const g = planProgress(p, tasks, today)
  const fixed = useRef(null)
  useEffect(() => {                                     // mục tiêu nhỏ cũ "Bàn pha chế shop 5/11" → tên "Bàn pha chế shop", hạn 5/11
    if (fixed.current === p.id || !(p.owner === who || p.shared)) return
    fixed.current = p.id
    const ng = normalizeGroups(p.groups, p.start_date || today)
    if (ng) onSaveProject({ id: p.id, groups: ng })    // đổi tên cùng vị trí → việc trong đó tự chuyển theo
  }, [p.id])   // eslint-disable-line react-hooks/exhaustive-deps -- chỉ một lần khi mở kế hoạch
  const groups = [...g.groups].sort((x, y) => (x.due || '9999').localeCompare(y.due || '9999'))
  const canEdit = p.owner === who || p.shared
  const toggle = name => setOpen(s => { const n = new Set(s); n.has(name) ? n.delete(name) : n.add(name); return n })
  const taken = name => g.groups.some(y => y.name.toLowerCase() === name.toLowerCase())   // gồm cả nhóm "Chung"
  const addSubs = () => {
    const lines = parseGroupLines(newSubs, today), dup = lines.filter(x => taken(x.name))
    const add = lines.filter(x => !taken(x.name)).filter((x, i, a) => a.findIndex(y => y.name.toLowerCase() === x.name.toLowerCase()) === i)
    if (add.length) { onSaveProject({ id: p.id, groups: [...(p.groups || []), ...add] }); setOpen(s => new Set([...s, add[0].name])) }
    if (dup.length) { setSubErr(`Đã có mục tiêu nhỏ "${dup.map(x => x.name).join('", "')}" — đổi tên khác`); setNewSubs(dup.map(x => x.name + (x.due ? ' ' + dm(x.due) : '')).join('\n')) }
    else { setSubErr(''); setNewSubs('') }
  }
  // sửa / xoá một mục tiêu nhỏ (mục chưa khai báo như "Chung" chỉ đặt được hạn)
  const saveSub = (oldName, line) => {                 // trả về lỗi (chuỗi) hoặc '' nếu đã lưu
    const x = parseGoalLine(line, today); if (!x.name) return 'Nhập tên mục tiêu nhỏ'
    if (x.name.toLowerCase() !== oldName.toLowerCase() && taken(x.name)) return `Đã có mục tiêu nhỏ "${x.name}" — đổi tên khác`
    const list = [...(p.groups || [])], i = list.findIndex(y => y.name === oldName)
    if (i < 0 && x.name === oldName && !x.due) return ''                    // "Chung" không đổi gì → chỉ đóng ô sửa
    if (i >= 0) { list[i] = x; onSaveProject({ id: p.id, groups: list }) }   // đổi tên cùng vị trí → việc tự chuyển theo tên mới
    else onAdoptGroup(p, oldName, x)                                         // "Chung" → mục tiêu nhỏ thật, việc chuyển theo
    return ''
  }
  const removeSub = name => onRemoveGroup(p, name, tasks.some(t => t.project_id === p.id && (t.group_name || 'Chung') === name))   // việc giữ lại, về "Chung"
  return (
    <div className="pb-6">
      <header className="dau-man bg-white border-b border-gray-200 sticky top-0 z-30"><div className="max-w-2xl mx-auto px-2 py-2 flex items-center">
        <button onClick={onBack} className="w-11 h-11 text-2xl text-gray-500" aria-label="Quay lại">‹</button>
        <h2 className="flex-1 text-center text-lg font-bold text-gray-800 truncate">{p.emoji} {p.name}</h2>
        <button onClick={() => setEditP(!editP)} className="w-11 h-11 text-lg" aria-label="Sửa kế hoạch">✏️</button></div></header>
      <div className="max-w-2xl mx-auto px-3 pt-3 flex flex-col gap-2.5">
        {editP ? <ProjectForm initial={p} who={who} onCancel={() => setEditP(false)} onDelete={() => onDeleteProject(p.id)}
            onSave={f => { onSaveProject({ id: p.id, ...f }); setEditP(false) }}/>
          : <BigGoal p={p} g={g} onEdit={() => setEditP(true)}/>}
        {daily.filter(d => d.project_id === p.id && !d.archived).map(d => { const st = periodStats([d], logs, addDays(today, -13), today)[0]
          return <div key={d.id} className="text-xs text-blue-800 bg-blue-50 rounded-lg px-2.5 py-1.5">◎ Daily gắn kèm: <b>{d.emoji} {d.name}</b> · giữ được {st.hit}/{st.planned} ngày gần nhất</div> })}

        <div className="text-xs font-bold text-gray-500 px-1 mt-2">Mục tiêu nhỏ</div>
        {!groups.length && <div className="bg-white border-2 border-dashed border-purple-200 rounded-2xl p-3 text-[13px] text-gray-600 leading-relaxed">
          <b className="block text-gray-800 text-sm mb-0.5">② Chia mục tiêu lớn thành vài mục tiêu nhỏ</b>
          Mỗi mục tiêu nhỏ có một ngày hoàn thành. Gõ ở ô dưới, ngày ở cuối: <i>Chốt menu 30/10</i>. Nhiều dòng = nhiều mục tiêu nhỏ.</div>}
        {groups.map(sg => <SubGoal key={sg.name} sg={sg} p={p} today={today} isOpen={open.has(sg.name)} onToggle={() => toggle(sg.name)} canEdit={canEdit}
          onAdd={onAdd} onTick={onTick} onOpenTask={onOpenTask} onSave={line => saveSub(sg.name, line)} onRemove={() => removeSub(sg.name)}/>)}

        {canEdit && <div className="flex flex-col gap-1.5">
          <textarea value={newSubs} onChange={e => { setNewSubs(e.target.value); setSubErr('') }} rows={groups.length ? 1 : 3} aria-label="Thêm mục tiêu nhỏ"
            placeholder="＋ Mục tiêu nhỏ — vd: Chốt menu 30/10" className="w-full bg-white border-2 border-dashed border-purple-200 rounded-xl px-3 py-2.5 text-base"/>
          {newSubs.trim() && <div className="flex items-center gap-2">
            <span className="flex-1 text-xs text-gray-500">{parseGroupLines(newSubs, today).map(x => x.name + (x.due ? ' · ' + dm(x.due) : ' · chưa có hạn')).join(' — ')}</span>
            <button onClick={addSubs} className="bg-purple-600 text-white rounded-xl px-4 py-2 text-sm font-semibold">Thêm</button></div>}
          {subErr && <p className="text-xs text-red-600" role="alert">{subErr}</p>}
        </div>}
        {canEdit && <button onClick={() => onSaveProject({ id: p.id, archived: !p.archived })} className="text-xs text-gray-400 py-2">{p.archived ? 'Bỏ lưu trữ' : 'Xong kế hoạch · lưu trữ'}</button>}
      </div>
    </div>
  )
}

// Khung mục tiêu lớn: %, ngày hoàn thành, X/Y việc, đèn đúng hạn
function BigGoal({ p, g, onEdit }) {
  const L = LIGHT[g.light] || LIGHT.empty
  return (
    <div className="bg-gray-900 text-white rounded-2xl p-4">
      {p.goal ? <div className="text-[13px] text-gray-300">{p.goal}</div>
        : <button onClick={onEdit} className="text-[13px] text-gray-400 underline decoration-dotted">＋ Ghi kết quả cụ thể muốn đạt</button>}
      <div className="flex items-center gap-4 mt-3">
        <div className="w-[72px] h-[72px] rounded-full flex-shrink-0 flex items-center justify-center" style={{ background: `conic-gradient(#5DCAA5 ${g.pct * 3.6}deg, #444441 0)` }}>
          <div className="w-[58px] h-[58px] rounded-full bg-gray-900 flex items-center justify-center text-lg font-bold">{g.pct}%</div></div>
        <div className="flex-1 min-w-0 text-[13px] text-gray-300 flex flex-col gap-1">
          <div>🏁 Hoàn thành <b className="text-white">{p.deadline ? `${WD_SHORT[new Date(p.deadline + 'T00:00:00').getDay()]} ${dm(p.deadline)}` : '—'}</b>{g.daysLeft != null && (g.daysLeft >= 0 ? ` · còn ${g.daysLeft} ngày` : ` · quá ${-g.daysLeft} ngày`)}</div>
          <div><b className="text-white">{g.done}/{g.total}</b> việc đã xong · <b className="text-white">{g.groupsDone}/{g.groups.length}</b> mục tiêu nhỏ xong</div>
          <div><span className={`inline-block rounded-lg px-2.5 py-0.5 text-white font-semibold ${L[0]}`}>{lightText(g)}</span></div>
        </div>
      </div>
    </div>
  )
}

// Một mục tiêu nhỏ: hạn, %, x/y việc, tình trạng; mở ra là danh sách việc + ô thêm việc chọn "khi nào làm"
function SubGoal({ sg, p, today, isOpen, onToggle, canEdit, onAdd, onTick, onOpenTask, onSave, onRemove }) {
  const [title, setTitle] = useState(''), [when, setWhen] = useState('due'), [pick, setPick] = useState(today)
  const [edit, setEdit] = useState(false), [line, setLine] = useState(''), [confirmDel, setConfirmDel] = useState(false), [editErr, setEditErr] = useState('')
  const S = PSTATE[sg.state] || PSTATE.empty
  const label = sg.state === 'late' ? `Trễ ${-sg.daysLeft} ngày` : sg.state === 'ok' ? (sg.daysLeft === 0 ? 'Hạn hôm nay' : `Đúng tiến độ · còn ${sg.daysLeft} ngày`)
    : sg.state === 'risk' ? `Có nguy cơ trễ · còn ${sg.daysLeft} ngày` : sg.state === 'nodue' ? '' : S[2]
  const dueOf = () => sg.due || p.deadline || today
  const add = () => {
    const t = title.trim(); if (!t) return
    const base = { title: t, project_id: p.id, group_name: sg.name === 'Chung' ? null : sg.name, share_with: shareOf(p) }   // việc theo người của kế hoạch
    if (when === 'daily') { const until = dueOf() < today ? today : dueOf()
      onAdd({ ...base, due_date: today, repeat_unit: 'day', repeat_every: 1, repeat_start: today, repeat_until: until }) }
    else onAdd({ ...base, due_date: when === 'today' ? today : when === 'tmr' ? addDays(today, 1) : when === 'pick' ? (pick || today) : dueOf(), repeat_unit: '', repeat_every: 1 })
    setTitle('')
  }
  const order = t => [jobProgress(t) >= 1 ? 1 : 0, (isSeries(t) ? t.repeat_start : t.due_date) || '9999', t.title]
  const list = [...sg.list].sort((a, b) => { const x = order(a), y = order(b); return x[0] - y[0] || x[1].localeCompare(y[1]) || x[2].localeCompare(y[2]) })
  const over = sg.due && p.deadline && sg.due > p.deadline
  return (
    <div className={`bg-white rounded-2xl border-l-[5px] overflow-hidden ${S[0]} ${sg.state === 'done' ? 'opacity-80' : ''}`}>
      <button onClick={onToggle} aria-expanded={isOpen} className="w-full flex items-center gap-3 px-3 py-3 text-left">
        <span className="flex-1 min-w-0"><span className="block text-[15px] font-semibold text-gray-800">{sg.name}</span>
          <span className="block text-xs text-gray-500 mt-0.5">{sg.due ? `Hạn ${WD_SHORT[new Date(sg.due + 'T00:00:00').getDay()]} ${dm(sg.due)}` : 'Chưa có hạn'}{label && <> · <span className={S[1]}>{label}</span></>}</span></span>
        <span className="flex flex-col items-end gap-1"><b className="text-sm text-gray-800">{sg.pct}%</b>
          <span className="block w-16 h-1.5 rounded-full bg-gray-100 overflow-hidden"><span className="block h-full bg-emerald-500" style={{ width: sg.pct + '%' }}/></span>
          <span className="text-[11px] text-gray-400">{sg.done}/{sg.total} việc</span></span>
        <span className="text-gray-300 w-3">{isOpen ? '▾' : '▸'}</span>
      </button>
      {over && <p className="mx-3 mb-2 text-xs bg-amber-50 text-amber-900 rounded-lg px-2.5 py-1.5">⚠ Hạn {dm(sg.due)} muộn hơn ngày hoàn thành mục tiêu lớn {dm(p.deadline)}</p>}
      {isOpen && <div className="border-t border-gray-100 px-3 pb-3">
        {!list.length && <p className="text-[13px] text-gray-600 bg-purple-50/60 rounded-lg px-2.5 py-2 mt-2 leading-relaxed"><b>③ Thêm việc cần làm</b> — gõ tên việc, chọn <b>khi nào làm</b>, rồi bấm Thêm. Việc sẽ hiện trong lịch hằng ngày đúng ngày đó.</p>}
        {list.map(t => { const series = isSeries(t), done = jobProgress(t) >= 1, late = !series && !t.done && t.due_date && t.due_date < today
          const inRange = series && today >= (t.repeat_start || t.due_date) && (!t.repeat_until || today <= t.repeat_until), todayDone = series && (t.done_dates || []).includes(today)
          const occ = series && t.repeat_until ? occurrencesBetween(t, t.repeat_start || t.due_date, t.repeat_until).length : 0
          const ticked = series ? todayDone : t.done
          return (
            <div key={t.id} className="flex items-center gap-3 py-1.5 border-b border-gray-50 last:border-0">
              <button onClick={() => series ? (inRange && onTick(t, today)) : onTick(t)} disabled={series && !inRange}
                aria-label={ticked ? 'Bỏ đánh dấu' : 'Đánh dấu xong'} title={series ? 'Đánh dấu hôm nay' : undefined}
                className={`w-7 h-7 rounded-full border-2 flex-shrink-0 flex items-center justify-center text-white text-sm ${ticked ? 'bg-emerald-500 border-emerald-500' : 'border-purple-200'} disabled:opacity-40`}>{ticked && '✓'}</button>
              <button onClick={() => onOpenTask(t, series ? (inRange ? today : (t.repeat_start || t.due_date)) : t.due_date)} className="flex-1 min-w-0 text-left py-1.5">
                <span className={`text-[15px] ${done ? 'line-through text-gray-400' : 'text-gray-800'}`}>{t.title}</span>
                {series && occ > 0 && <span className="text-[11px] text-gray-400"> {(t.done_dates || []).filter(d => d >= (t.repeat_start || '') && d <= t.repeat_until).length}/{occ} ngày</span>}
              </button>
              <span className={`text-[11px] rounded-lg px-2 py-0.5 whitespace-nowrap ${series ? 'bg-emerald-50 text-emerald-800' : late ? 'bg-red-50 text-red-700' : t.due_date === today ? 'bg-purple-50 text-purple-800 font-semibold' : 'bg-gray-100 text-gray-600'}`}>
                {series ? `↻ ${t.repeat_unit === 'day' && t.repeat_every === 1 ? 'hằng ngày' : describe(t)}${t.repeat_until ? ' → ' + dm(t.repeat_until) : ''}`
                  : t.due_date ? (t.due_date === today ? 'hạn hôm nay' : (late ? 'quá hạn ' : 'hạn ') + dm(t.due_date)) : 'chưa có hạn'}</span>
            </div>) })}
        {canEdit && <>
          <div className="flex gap-2 mt-2">
            <input value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder="＋ Việc cần làm…" aria-label={'Thêm việc vào ' + sg.name}
              className="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-2 text-base"/>
            <button onClick={add} className="bg-purple-600 text-white rounded-xl px-4 font-semibold text-sm">Thêm</button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-2 text-xs text-gray-500" role="radiogroup" aria-label="Khi nào làm">
            <span>Hạn:</span>
            {[['due', sg.due ? 'hạn ' + dm(sg.due) : 'hạn'], ['today', 'hôm nay'], ['tmr', 'mai'], ['pick', '📅 ngày khác'], ['daily', '↻ hằng ngày']].map(([k, l]) =>
              <button key={k} role="radio" aria-checked={when === k} onClick={() => setWhen(k)}
                className={`px-2.5 py-1 rounded-lg ${when === k ? 'bg-purple-600 text-white font-semibold' : 'bg-gray-100 text-gray-600'}`}>{l}</button>)}
            {when === 'pick' && <input type="date" value={pick} onChange={e => e.target.value && setPick(e.target.value)} aria-label="Ngày làm"
              className="block appearance-none border border-gray-200 rounded-lg px-2 py-1 text-base bg-white w-[9.5rem]"/>}
          </div>
          {when === 'daily' && <p className="text-[11px] text-gray-400 mt-1">Hiện trong lịch mỗi ngày từ hôm nay tới {dm(dueOf())}</p>}
          {(d => sg.due && d && d > sg.due && <p className="text-[11px] text-amber-700 mt-1" role="alert">⚠ Hạn {dm(d)} sau hạn {sg.name} {dm(sg.due)}</p>)(when === 'today' ? today : when === 'tmr' ? addDays(today, 1) : when === 'pick' ? pick : null)}
          <div className="mt-2.5 text-right">
            {edit ? <div className="flex gap-2 items-center">
                <input value={line} onChange={e => { setLine(e.target.value); setEditErr('') }} aria-label="Sửa mục tiêu nhỏ" className="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-2 text-base"/>
                <button onClick={() => { const e = onSave(line); if (e) setEditErr(e); else setEdit(false) }} className="text-sm font-semibold text-purple-700 px-1">Lưu</button>
                <button onClick={() => confirmDel ? onRemove() : setConfirmDel(true)} className={`text-sm px-1 ${confirmDel ? 'text-white bg-red-600 rounded-lg px-2 py-1' : 'text-red-600'}`}>{confirmDel ? 'Xoá? việc giữ lại' : 'Xoá'}</button></div>
              : <button onClick={() => { setLine(sg.name + (sg.due ? ' ' + dm(sg.due) : '')); setEdit(true); setConfirmDel(false); setEditErr('') }} className="text-xs text-gray-400">Sửa tên / hạn mục tiêu nhỏ</button>}
            {editErr && <p className="text-xs text-red-600 text-left mt-1" role="alert">{editErr}</p>}
          </div>
        </>}
      </div>}
    </div>
  )
}

// ── THỐNG KÊ ──
function StatsPage({ daily, logs, today, now, onBack }) {
  const [p, setP] = useState('day')
  const from = p === 'day' ? today : p === 'week' ? addDays(today, -6) : addDays(today, -29)
  const rows = useMemo(() => periodStats(daily, logs, from, today), [daily, logs, from, today])
  const todayRows = daily.filter(d => isDailyDay(d, today)).map(d => ({ daily: d, ...dailyProgress(d, logs, today, now) }))
  const parts = (p === 'day' ? todayRows.map(r => ({ v: r.minutes, d: r.daily })) : rows.map(r => ({ v: r.minutes, d: r.daily })))
    .filter(x => x.v > 0 && x.d.kind === 'time')
  const tot = parts.reduce((a, x) => a + x.v, 0)
  let a0 = -Math.PI / 2
  const R = 75, HOLE = 46
  return (
    <div className="pb-6">
      <header className="dau-man bg-white border-b border-gray-200 sticky top-0 z-30"><div className="max-w-2xl mx-auto px-2 py-2 flex items-center">
        <button onClick={onBack} className="w-11 h-11 text-2xl text-gray-500" aria-label="Quay lại">‹</button>
        <h2 className="flex-1 text-center text-lg font-bold text-gray-800">Thống kê Daily</h2><span className="w-11"/></div></header>
      <div className="max-w-2xl mx-auto px-3 pt-3">
        <div className="flex gap-1 bg-gray-200/70 rounded-xl p-1 mb-3">
          {[['day', 'Hôm nay'], ['week', '7 ngày'], ['month', '30 ngày']].map(([k, v]) =>
            <button key={k} onClick={() => setP(k)} className={`flex-1 py-2 rounded-lg text-sm ${p === k ? 'bg-white font-semibold text-gray-800' : 'text-gray-500'}`}>{v}</button>)}
        </div>
        <div className="bg-white rounded-2xl p-3 mb-3">
          <div className="text-[13px] text-gray-500 mb-2">Thời gian cho từng Daily · tổng {du(tot)}</div>
          {tot === 0 ? <p className="text-sm text-gray-400 text-center py-6">Chưa có phiên bấm giờ nào trong khoảng này</p> :
            <div className="flex items-center gap-3">
              <svg width="150" height="150" viewBox="0 0 150 150" className="flex-shrink-0" role="img" aria-label="Biểu đồ tròn thời gian">
                {parts.map(x => {
                  const a1 = a0 + x.v / tot * Math.PI * 2, lg = a1 - a0 > Math.PI ? 1 : 0, pc = Math.round(x.v / tot * 100), mid = (a0 + a1) / 2
                  const P = (r, a) => `${75 + r * Math.cos(a)} ${75 + r * Math.sin(a)}`
                  const path = x.v / tot > 0.999
                    ? <circle key={x.d.id} cx="75" cy="75" r={(R + HOLE) / 2} fill="none" stroke={x.d.color} strokeWidth={R - HOLE}/>
                    : <path key={x.d.id} d={`M${P(R, a0)}A${R} ${R} 0 ${lg} 1 ${P(R, a1)}L${P(HOLE, a1)}A${HOLE} ${HOLE} 0 ${lg} 0 ${P(HOLE, a0)}Z`} fill={x.d.color} stroke="#fff" strokeWidth="1.5"/>
                  const lab = pc >= 9 && <text key={x.d.id + 't'} x={75 + (R + HOLE) / 2 * Math.cos(mid)} y={75 + (R + HOLE) / 2 * Math.sin(mid)} textAnchor="middle" dominantBaseline="central" style={{ fontSize: 12, fontWeight: 600, fill: '#fff' }}>{pc}%</text>
                  a0 = a1
                  return [path, lab]
                })}
              </svg>
              <div className="flex-1 min-w-0">{[...parts].sort((a, b) => b.v - a.v).map(x =>
                <div key={x.d.id} className="flex items-center gap-1.5 text-[13px] py-1"><i className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: x.d.color }}/>
                  <span className="flex-1 truncate">{x.d.emoji} {x.d.name}</span><b>{Math.round(x.v / tot * 100)}%</b></div>)}</div>
            </div>}
        </div>
        <div className="bg-white rounded-2xl p-3">
          <div className="text-[13px] text-gray-500 mb-2">{p === 'day' ? 'Mức hoàn thành hôm nay' : 'Số ngày đạt mục tiêu'}</div>
          <div className="grid grid-cols-3 gap-3">
            {(p === 'day' ? todayRows.map(r => ({ d: r.daily, pct: r.pct, sub: r.daily.kind === 'tick' ? (r.done ? 'xong' : 'chưa') : dval(r.daily, r.minutes) }))
              : rows.map(r => ({ d: r.daily, pct: r.pct, sub: `${r.hit}/${r.planned} ngày` }))).map(r =>
              <div key={r.d.id} className="flex flex-col items-center gap-1">
                <Ring pct={r.pct} color={r.d.color} size={58} label={r.pct + '%'}/>
                <span className="text-xs text-gray-700 text-center leading-tight">{r.d.emoji} {r.d.name}</span>
                <span className="text-[11px] text-gray-400">{r.sub}</span></div>)}
          </div>
        </div>
      </div>
    </div>
  )
}


// ── THÔNG BÁO ──
function NotifySection({ who }) {
  const toast = useToast()
  const [sp] = useState(pushSupport)
  const [on, setOn] = useState(null)               // null = đang kiểm tra
  const [prefs, setPrefs] = useState(DEFAULT_PREFS)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    isRegistered().then(setOn).catch(() => setOn(false))
    getPrefs(who).then(setPrefs).catch(() => {})
  }, [who])
  const act = async (fn, ok) => { if (busy) return; setBusy(true); try { await fn(); ok && toast.success(ok) } catch (e) { toast.error(e.message) } setBusy(false) }
  const upd = p => { setPrefs(p); savePrefs(who, p).catch(e => toast.error('Lỗi: ' + e.message)) }
  const status = !sp.supported
    ? (sp.ios ? 'iPhone: cần thêm app vào màn hình chính (Chia sẻ → Thêm vào MH chính) rồi mở từ biểu tượng đó' : 'Trình duyệt này không hỗ trợ thông báo')
    : sp.permission === 'denied' ? 'Điện thoại đang chặn thông báo của app — vào Cài đặt điện thoại để cho phép'
    : on === null ? 'Đang kiểm tra…' : on ? `Máy này đang nhận thông báo của ${PEOPLE[who]}` : 'Máy này chưa bật thông báo'
  const dis = !prefs.all
  return (
    <div className="bg-white rounded-2xl px-4">
      <div className="text-xs text-gray-400 pt-3">Thông báo</div>
      <div className={`text-sm mt-2 rounded-xl px-3 py-2.5 ${on ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>{on ? '🔔 ' : '🔕 '}{status}</div>
      {sp.supported && sp.permission !== 'denied' && (
        <div className="flex gap-2 py-3">
          {!on && <button disabled={busy} onClick={() => act(async () => { await enablePush(who); setOn(true) }, 'Đã bật thông báo')}
            className="flex-1 py-3 rounded-xl bg-purple-600 text-white font-semibold disabled:opacity-50">Bật thông báo</button>}
          {on && <button disabled={busy} onClick={() => act(sendTest, 'Đã gửi — xem thông báo trên máy')} className="flex-1 py-3 rounded-xl bg-purple-50 text-purple-800 font-semibold disabled:opacity-50">Gửi thử</button>}
          {on && <button disabled={busy} onClick={() => act(async () => { await disablePush(); setOn(false) }, 'Đã tắt trên máy này')} className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-600 disabled:opacity-50">Tắt trên máy này</button>}
        </div>
      )}
      <SetRow title="Nhận nhắc nhở" sub={`Áp dụng cho ${PEOPLE[who]} trên mọi máy`}><Switch on={prefs.all} onClick={() => upd({ ...prefs, all: !prefs.all })} label="Nhận nhắc nhở"/></SetRow>
      <div className={dis ? 'opacity-40 pointer-events-none' : ''}>
        <SetRow title="To-do có giờ" sub="Báo đúng giờ hẹn"><Switch on={prefs.todo} onClick={() => upd({ ...prefs, todo: !prefs.todo })} label="To-do có giờ"/></SetRow>
        <SetRow title="Daily tới giờ" sub="Daily có bật nhắc và có giờ bắt đầu"><Switch on={prefs.daily} onClick={() => upd({ ...prefs, daily: !prefs.daily })} label="Daily tới giờ"/></SetRow>
        <SetRow title="Báo hết giờ Daily" sub="Đang bấm giờ mà đủ mục tiêu thì báo, kể cả khi khoá màn hình"><Switch on={prefs.timeup !== false} onClick={() => upd({ ...prefs, timeup: prefs.timeup === false })} label="Báo hết giờ Daily"/></SetRow>
        <SetRow title="Nhắc trước hạn việc" sub="Việc có đặt 'Nhắc trước N ngày' — báo lúc tóm tắt buổi sáng"><Switch on={prefs.pre !== false} onClick={() => upd({ ...prefs, pre: prefs.pre === false })} label="Nhắc trước hạn việc"/></SetRow>
        <SetRow title="Chu kỳ dùng – nghỉ" sub="Sắp hết đợt, bắt đầu nghỉ, sắp dùng lại, dùng lại"><Switch on={prefs.cyc !== false} onClick={() => upd({ ...prefs, cyc: prefs.cyc === false })} label="Chu kỳ dùng – nghỉ"/></SetRow>
        <SetRow title="Quên bấm kết thúc" sub="Khi đồng hồ chạy quá 3 lần mục tiêu"><Switch on={prefs.forgot} onClick={() => upd({ ...prefs, forgot: !prefs.forgot })} label="Quên bấm kết thúc"/></SetRow>
        <SetRow title="Tóm tắt buổi sáng" sub="Việc và Daily trong ngày">
          <input type="time" value={prefs.moAt} onChange={e => e.target.value && upd({ ...prefs, moAt: e.target.value })} aria-label="Giờ tóm tắt sáng" className="w-[104px] min-w-0 block appearance-none border border-gray-200 rounded-lg px-2 py-2 text-base bg-white text-center mr-2"/>
          <Switch on={prefs.mo} onClick={() => upd({ ...prefs, mo: !prefs.mo })} label="Tóm tắt buổi sáng"/></SetRow>
        <SetRow title="Tổng kết cuối ngày" sub="Làm được gì, bao lâu, bỏ lỡ gì">
          <input type="time" value={prefs.evAt} onChange={e => e.target.value && upd({ ...prefs, evAt: e.target.value })} aria-label="Giờ tổng kết" className="w-[104px] min-w-0 block appearance-none border border-gray-200 rounded-lg px-2 py-2 text-base bg-white text-center mr-2"/>
          <Switch on={prefs.ev} onClick={() => upd({ ...prefs, ev: !prefs.ev })} label="Tổng kết cuối ngày"/></SetRow>
      </div>
      <p className="text-xs text-gray-400 pb-3">Ngày trai nhắc theo giờ đặt ở mục Ngày trai, gửi cho cả nhà.</p>
    </div>
  )
}

// ── CÀI ĐẶT ──
function SettingsPage({ who, kid, cfg, onCfg, daily, onEditDaily, onSwitch, onBack, linkPrefs = DEFAULT_LINKS, onLinkPrefs }) {
  const toast = useToast()
  const [pinMode, setPinMode] = useState(false), [p1, setP1] = useState('')
  const changePin = async () => {
    try { await setPin(who, p1); toast.success('Đã đổi mã PIN'); setPinMode(false); setP1('') } catch (e) { toast.error(e.message) }
  }
  return (
    <div className="pb-6">
      <header className="dau-man bg-white border-b border-gray-200 sticky top-0 z-30"><div className="max-w-2xl mx-auto px-2 py-2 flex items-center">
        <button onClick={onBack} className="w-11 h-11 text-2xl text-gray-500" aria-label="Quay lại">‹</button>
        <h2 className="flex-1 text-center text-lg font-bold text-gray-800">Cài đặt Việc</h2><span className="w-11"/></div></header>
      <div className="max-w-2xl mx-auto px-3 pt-3 flex flex-col gap-3">
        {kid ? <div className="bg-white rounded-2xl px-4 py-3">
          <div className="text-xs text-gray-400">Ngày trai · chung cả nhà</div>
          <p className="text-sm text-gray-600 mt-1">{cfg.trai ? `Lịch đánh dấu 10 ngày trai${cfg.bu27 ? ', tháng thiếu ăn bù ngày 27' : ''} · nhắc lúc ${cfg.traiAt}.` : 'Đang tắt đánh dấu ngày trai.'} Bố mẹ cài đặt phần này.</p>
        </div> : <div className="bg-white rounded-2xl px-4">
          <div className="text-xs text-gray-400 pt-3">Ngày trai · chung cả nhà</div>
          <SetRow title="Đánh dấu 10 ngày trai" sub="Mùng 1, 8, 14, 15, 18, 23, 24, 28, 29, 30 âm"><Switch on={cfg.trai} onClick={() => onCfg({ ...cfg, trai: !cfg.trai })} label="Đánh dấu ngày trai"/></SetRow>
          <SetRow title="Tháng thiếu ăn bù ngày 27" sub="Tháng âm 29 ngày không có ngày 30"><Switch on={cfg.bu27} onClick={() => onCfg({ ...cfg, bu27: !cfg.bu27 })} label="Ăn bù ngày 27"/></SetRow>
          <SetRow title="Nhắc ngày trai lúc" sub="Gửi cho cả nhà (ai không muốn thì tự tắt nhắc nhở)">
            <input type="time" value={cfg.traiAt} onChange={e => e.target.value && onCfg({ ...cfg, traiAt: e.target.value })} aria-label="Giờ nhắc ngày trai" className="w-[104px] min-w-0 block appearance-none border border-gray-200 rounded-lg px-2 py-2 text-base bg-white text-center"/></SetRow>
        </div>}
        <NotifySection who={who}/>
        <div className="bg-white rounded-2xl px-4">
          <div className="text-xs text-gray-400 pt-3">Hiện thêm trên lịch · chỉ xem</div>
          {!kid && <SetRow title="💎 Trang sức" sub="Đặt hàng, hàng dự kiến về, nhập kho, hẹn giao khách"><Switch on={linkPrefs.jewelry} onClick={() => onLinkPrefs({ ...linkPrefs, jewelry: !linkPrefs.jewelry })} label="Mốc Trang sức"/></SetRow>}
          {!kid && <SetRow title="🧪 Lab" sub="Làm lô, đặt nguyên liệu, nguyên liệu về"><Switch on={linkPrefs.lab} onClick={() => onLinkPrefs({ ...linkPrefs, lab: !linkPrefs.lab })} label="Mốc Lab"/></SetRow>}
          <SetRow title="✂️ Ngày cắt tóc, móng tay" sub="Ngày tốt có dấu ✂ đỏ; kết quả hiện trong chi tiết ngày"><Switch on={linkPrefs.hair !== false} onClick={() => onLinkPrefs({ ...linkPrefs, hair: linkPrefs.hair === false })} label="Ngày cắt tóc"/></SetRow>
          <p className="text-xs text-gray-400 pb-3">Bật tắt riêng cho {PEOPLE[who]}. Không gửi thông báo cho các mốc này.</p>
        </div>
        <div className="bg-white rounded-2xl px-4">
          <div className="flex items-center pt-3"><span className="text-xs text-gray-400 flex-1">Daily của {PEOPLE[who]}</span>
            <button onClick={() => onEditDaily(null)} className="text-sm text-purple-700 font-medium py-1">+ Thêm</button></div>
          {daily.filter(d => d.owner === who || d.shared).map(d => (
            <button key={d.id} onClick={() => onEditDaily(d)} className={`w-full flex items-center gap-3 py-3 border-b border-gray-100 last:border-0 text-left ${d.archived ? 'opacity-45' : ''}`}>
              <span className="text-xl">{d.emoji}</span>
              <div className="flex-1 min-w-0"><div className="text-[15px] text-gray-800">{d.name}{d.shared && ' 👥'}{d.archived && ' · đã lưu trữ'}</div>
                <div className="text-xs text-gray-500">{[d.start_time, d.kind === 'tick' ? 'đánh dấu' : dval(d, d.target_min), d.weekdays === '1234567' ? 'mỗi ngày' : d.weekdays.split('').map(n => WD[n - 1]).join(', ')].filter(Boolean).join(' · ')}</div></div>
              <span className="text-gray-300 text-xl">›</span></button>))}
          {daily.length === 0 && <p className="text-sm text-gray-400 py-4 text-center">Chưa có Daily nào</p>}
        </div>
        {kid && <KidAccount who={who}/>}
        {!kid && <div className="bg-white rounded-2xl px-4">
          <div className="text-xs text-gray-400 pt-3">Tài khoản</div>
          <SetRow title="Đổi mã PIN" sub={`Mã riêng của ${PEOPLE[who]}`}><button onClick={() => setPinMode(!pinMode)} className="text-sm text-purple-700">{pinMode ? 'Đóng' : 'Đổi'}</button></SetRow>
          {pinMode && <div className="flex gap-2 pb-3"><input inputMode="numeric" maxLength={4} value={p1} onChange={e => setP1(e.target.value.replace(/\D/g, ''))}
            placeholder="4 số mới" className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-base"/>
            <button onClick={changePin} className="bg-purple-600 text-white rounded-xl px-4 font-semibold">Lưu</button></div>}
          <SetRow title={`Đổi sang ${PEOPLE[otherOf(who)]}`} sub="Máy này sẽ hỏi mã PIN của người kia"><button onClick={onSwitch} className="text-sm text-red-600">Đổi người</button></SetRow>
        </div>}
      </div>
    </div>
  )
}

// Tài khoản con: đổi mật khẩu, đăng xuất (bố mẹ làm ở Home)
function KidAccount({ who }) {
  const toast = useToast()
  const [open, setOpen] = useState(false), [cur, setCur] = useState(''), [pw, setPw] = useState(''), [busy, setBusy] = useState(false)
  const change = async () => {
    if (pw.length < 8) { toast.error('Mật khẩu mới tối thiểu 8 ký tự'); return }
    setBusy(true)
    try { await changePasswordChecked(cur, pw); toast.success('Đã đổi mật khẩu'); setOpen(false); setCur(''); setPw('') }
    catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }
  return (
    <div className="bg-white rounded-2xl px-4">
      <div className="text-xs text-gray-400 pt-3">Tài khoản · {PEOPLE[who]}</div>
      <SetRow title="Đổi mật khẩu"><button onClick={() => setOpen(!open)} className="text-sm text-purple-700">{open ? 'Đóng' : 'Đổi'}</button></SetRow>
      {open && <div className="flex flex-col gap-2 pb-3">
        <input type="password" value={cur} onChange={e => setCur(e.target.value)} placeholder="Mật khẩu hiện tại" autoComplete="current-password" className="border border-gray-200 rounded-xl px-3 py-2.5 text-base"/>
        <input type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder="Mật khẩu mới (tối thiểu 8 ký tự)" autoComplete="new-password" className="border border-gray-200 rounded-xl px-3 py-2.5 text-base"/>
        <button disabled={busy || !cur || !pw} onClick={change} className="py-2.5 rounded-xl bg-purple-600 text-white font-semibold disabled:opacity-50">{busy ? 'Đang lưu…' : 'Lưu mật khẩu mới'}</button></div>}
      <SetRow title="Đăng xuất khỏi máy này"><button onClick={() => confirm('Đăng xuất khỏi máy này?') && signOut()} className="text-sm text-red-600">Đăng xuất</button></SetRow>
    </div>
  )
}

// ── THÊM / SỬA DAILY ──
function DailyForm({ initial, who, projects = [], onSave, onBack, onStart, onManual }) {
  const hadCycle = hasCycle(initial)
  const [f, setF] = useState(() => { const base = initial ? { ...initial } : { name: '', emoji: '⭐', color: '#7F77DD', kind: 'time', target_min: 30, start_time: '', weekdays: '1234567', remind: false }
    return { ...base, share: shareOf(base), cycleOn: hadCycle, cycle_on: base.cycle_on || 90, cycle_off: base.cycle_off || 21, cycle_start: base.cycle_start || getLocalDateString(),
      cycle_warn_end: base.cycle_warn_end ?? 7, cycle_warn_back: base.cycle_warn_back ?? 3 } })
  const [cycErr, setCycErr] = useState('')
  const [pick, setPick] = useState(false)                 // bảng chọn biểu tượng + màu
  const [editRm, setEditRm] = useState(false)             // sửa số ngày nhắc của chu kỳ
  // Lịch: Hằng ngày · Chọn thứ · Theo đợt — gộp "Ngày làm" và "Chu kỳ" làm một câu hỏi
  const sched = f.cycleOn ? 'cycle' : (f.weekdays === '1234567' && !f.pickDays) ? 'daily' : 'week'
  const setSched = s => { setCycErr('')
    setF(x => s === 'daily' ? { ...x, cycleOn: false, pickDays: false, weekdays: '1234567' }
      : s === 'week' ? { ...x, cycleOn: false, pickDays: true }
      : { ...x, cycleOn: true, pickDays: false, weekdays: x.cycleOn ? x.weekdays : '1234567' }) }
  const set = (k, v) => setF(x => ({ ...x, [k]: v }))
  const toggleDay = n => set('weekdays', f.weekdays.includes(n) ? f.weekdays.replace(n, '') : [...f.weekdays + n].sort().join(''))
  const save = () => {
    if (!f.name.trim()) return
    if (!f.weekdays) return
    const { id, name, emoji, color, kind, target_min, start_time, weekdays, remind, share, archived, unit, project_id } = f
    const cyc = f.cycleOn ? { cycle_on: Math.max(1, Number(f.cycle_on) || 0), cycle_off: Math.max(1, Number(f.cycle_off) || 0), cycle_start: f.cycle_start || getLocalDateString(),
      cycle_warn_end: Math.max(0, Number(f.cycle_warn_end) || 0), cycle_warn_back: Math.max(0, Number(f.cycle_warn_back) || 0) }
      : hadCycle ? { cycle_on: null, cycle_off: null, cycle_start: null } : {}       // tắt chu kỳ → xoá; chưa từng có → không gửi cột mới
    if (f.cycleOn && (!(Number(f.cycle_on) > 0) || !(Number(f.cycle_off) > 0))) { setCycErr('Nhập số ngày dùng và số ngày nghỉ'); return }
    onSave({ ...(id ? { id } : {}), name: name.trim(), emoji, color, kind, target_min: kind === 'tick' ? 1 : Math.max(1, Math.round(Number(target_min) || 1)),
      unit: kind === 'count' ? ((unit || '').trim() || null) : null,
      start_time: start_time || null, weekdays, remind: !!(remind && start_time), ...(!initial || initial.owner === who ? { share_with: share } : {}), archived: !!archived,
      ...(project_id !== undefined ? { project_id: project_id || null } : {}), ...cyc })   // chỉ gửi khi cột đã có hoặc vừa chọn
  }
  return (
    <div className="pb-6">
      <header className="dau-man bg-white border-b border-gray-200 sticky top-0 z-30"><div className="max-w-2xl mx-auto px-2 py-2 flex items-center">
        <button onClick={onBack} className="w-11 h-11 text-2xl text-gray-500" aria-label="Quay lại">‹</button>
        <h2 className="flex-1 text-center text-lg font-bold text-gray-800">{initial ? 'Sửa Daily' : 'Thêm Daily'}</h2><span className="w-11"/></div></header>
      <div className="max-w-2xl mx-auto px-3 pt-3">
      {initial && !initial.archived && initial.kind !== 'tick' && <div className="flex gap-2 mb-3">
        {initial.kind === 'time' && <button onClick={() => onStart?.(initial)} className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-bold">▶ Bắt đầu</button>}
        <button onClick={() => onManual?.(initial)} className="flex-1 py-3 rounded-xl bg-white text-emerald-800 font-semibold border border-emerald-200">✎ Nhập tay</button>
      </div>}
      <div className="bg-white rounded-2xl p-4 flex flex-col gap-4">
        <div className="text-[11px] font-bold tracking-wider text-gray-400">VIỆC GÌ</div>
        <div className="flex gap-2 -mt-1">
          <button onClick={() => setPick(x => !x)} aria-label="Biểu tượng và màu" aria-expanded={pick}
            className="w-12 h-12 flex-shrink-0 rounded-xl border-2 text-2xl flex items-center justify-center" style={{ borderColor: f.color, background: f.color + '22' }}>{f.emoji}</button>
          <input value={f.name} onChange={e => set('name', e.target.value)} placeholder="Ví dụ: Học tiếng Trung" aria-label="Tên"
            className="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-2.5 text-base"/>
        </div>
        {pick && <div className="bg-gray-50 rounded-xl p-3 flex flex-col gap-3 -mt-1">
          <div className="flex flex-wrap gap-1.5">{EMOJI.map(e => <Chip key={e} on={f.emoji === e} onClick={() => set('emoji', e)} cls="text-lg px-2.5 py-1">{e}</Chip>)}</div>
          <div className="flex flex-wrap gap-2.5">{COLORS.map(c =>
            <button key={c} onClick={() => set('color', c)} aria-label={'Màu ' + c} aria-pressed={f.color === c} className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold" style={{ background: c, outline: f.color === c ? '3px solid #1F2937' : 'none', outlineOffset: 2 }}>{f.color === c && '✓'}</button>)}</div>
          <button onClick={() => setPick(false)} className="self-end text-sm font-semibold text-purple-700 px-2">Xong</button>
        </div>}
        <div><span className="text-xs text-gray-500">Theo dõi bằng</span>
          <Seg3 value={f.kind} onChange={k => setF(x => k === x.kind ? x : k === 'time' ? { ...x, kind: 'time', target_min: 30 } : k === 'count' ? { ...x, kind: 'count', target_min: 100, unit: x.unit || 'cái' } : { ...x, kind: 'tick' })}
            options={[['time', '⏱ Bấm giờ'], ['count', '🔢 Đếm'], ['tick', '✓ Đánh dấu']]} label="Theo dõi bằng"/></div>
        {f.kind === 'time' && <div><span className="text-xs text-gray-500">Mỗi ngày</span><div className="flex flex-wrap gap-1.5 mt-1">
          {[15, 20, 30, 45, 60, 90, 120].map(m => <Chip key={m} on={f.target_min === m} onClick={() => set('target_min', m)}>{du(m)}</Chip>)}</div></div>}
        {f.kind === 'count' && <div><span className="text-xs text-gray-500">Mỗi ngày</span>
          <div className="flex gap-2 mt-1">
            <input type="number" inputMode="numeric" value={f.target_min || ''} onChange={e => set('target_min', Math.max(1, Math.round(Number(e.target.value) || 0)))} aria-label="Số lượng mục tiêu"
              className="w-28 min-w-0 border border-gray-200 rounded-xl px-3 py-2.5 text-base text-center font-semibold"/>
            <input value={f.unit || ''} onChange={e => set('unit', e.target.value)} placeholder="đơn vị" aria-label="Đơn vị" maxLength={12}
              className="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-2.5 text-base"/>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-1.5">{['cái', 'lần', 'trang', 'km', 'ly', 'bài'].map(u => <Chip key={u} on={f.unit === u} onClick={() => set('unit', u)}>{u}</Chip>)}</div>
        </div>}

        <div className="text-[11px] font-bold tracking-wider text-gray-400 border-t border-gray-100 pt-4 mt-1">KHI NÀO</div>
        <div className="-mt-1"><span className="text-xs text-gray-500">Lịch</span>
          <Seg3 value={sched} onChange={setSched} options={[['daily', 'Hằng ngày'], ['week', 'Chọn thứ'], ['cycle', 'Theo đợt']]} label="Lịch"/>
          {sched === 'week' && <><div className="flex gap-1.5 mt-2">
            {WD.map((w, i) => { const on = f.weekdays.includes(String(i + 1))
              return <button key={w} onClick={() => toggleDay(String(i + 1))} aria-pressed={on}
                className={`flex-1 py-2 rounded-lg text-[13px] ${on ? 'bg-purple-100 text-purple-800 font-bold' : 'bg-gray-100 text-gray-500'}`}>{w}</button> })}</div>
            {!f.weekdays && <p className="text-xs text-red-500 mt-1">Chọn ít nhất một ngày</p>}</>}
          {sched === 'cycle' && <CycleFields f={f} set={(k, val) => { set(k, val); setCycErr('') }} editRm={editRm} setEditRm={setEditRm}/>}
          {cycErr && <p className="text-xs text-red-600 mt-2" role="alert">{cycErr}</p>}
        </div>
        <div><span className="text-xs text-gray-500">Giờ</span>
          <div className="flex gap-2 mt-1 items-center">
            <Chip on={!f.start_time} onClick={() => setF(x => ({ ...x, start_time: '', remind: false }))}>Lúc nào cũng được</Chip>
            <label className={`relative flex-1 min-w-0 flex items-center justify-center rounded-xl px-3 py-2.5 text-[15px] cursor-pointer border
              ${f.start_time ? 'bg-purple-600 text-white border-purple-600 font-semibold shadow-sm' : 'bg-white text-purple-700 border-purple-200'}`}>
              ⏰ {f.start_time || 'Chọn giờ…'}
              <input type="time" value={f.start_time || ''} aria-label="Giờ bắt đầu"
                onChange={e => setF(x => ({ ...x, start_time: e.target.value, remind: e.target.value ? (x.start_time ? x.remind : true) : false }))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base"/>
            </label>
          </div>
          {f.start_time && <div className="flex items-center gap-3 mt-3">
            <div className="flex-1"><div className="text-[15px] text-gray-800">Nhắc khi tới giờ</div><div className="text-xs text-gray-500">Gửi thông báo lúc {f.start_time} những ngày có làm</div></div>
            <Switch on={!!f.remind} onClick={() => set('remind', !f.remind)} label="Nhắc khi tới giờ"/>
          </div>}
        </div>
        {projects.some(p => !p.archived) && <label className="text-xs text-gray-500">Thuộc kế hoạch
          <select value={f.project_id || ''} onChange={e => set('project_id', e.target.value)} aria-label="Thuộc kế hoạch"
            className="mt-1 w-full border border-gray-200 rounded-xl px-2 py-2.5 text-base bg-white text-gray-800">
            <option value="">Không thuộc kế hoạch nào</option>
            {projects.filter(p => !p.archived || p.id === f.project_id).map(p => <option key={p.id} value={p.id}>{p.emoji} {p.name}</option>)}
          </select></label>}
        <div><span className="text-xs text-gray-500">Ai thấy</span><div className="mt-1">
          <SharePick value={f.share} onChange={x => set('share', x)} who={who} owner={initial?.owner || who} noun="Daily"/></div></div>
      </div>
      <div className="flex gap-2 mt-3">
        {initial && initial.owner === who && <button onClick={() => onSave({ id: initial.id, archived: !initial.archived })} className="flex-1 py-3 rounded-xl bg-white text-gray-600">{initial.archived ? 'Bỏ lưu trữ' : 'Lưu trữ'}</button>}
        <button onClick={save} className="flex-[2] py-3 rounded-xl bg-purple-600 text-white font-semibold">{initial ? 'Lưu' : 'Thêm Daily'}</button>
      </div>
      <p className="text-xs text-gray-400 text-center mt-2">Lưu trữ thì ẩn khỏi lịch nhưng giữ nguyên lịch sử thống kê</p></div>
    </div>
  )
}
