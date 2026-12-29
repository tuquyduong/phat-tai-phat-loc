// ============================================
// APP SHELL - v2 (thêm ToastProvider cho module mới)
// (App.jsx — module Đơn hàng cũ — đã ẩn, không còn được nạp)
// ============================================
import { useState, useEffect, lazy, Suspense } from 'react'
import { ToastProvider } from './components/Toast'
import BottomTabs from './components/shared/BottomTabs'
import Home from './pages/Home'
// Mỗi tab là một phần riêng, chỉ đọc khi mở — mở app nhẹ hơn (các phần đều đã lưu sẵn trong máy)
const Expenses = lazy(() => import('./pages/Expenses'))
const Lab      = lazy(() => import('./pages/Lab'))
const Jewelry  = lazy(() => import('./pages/Jewelry'))
const Viec     = lazy(() => import('./pages/Viec'))
const TuQuyDuong = lazy(() => import('./pages/TuQuyDuong'))
import OfflineBadge from './components/OfflineBadge'
import { onFresh, clearOffline } from './lib/offline'
import { supabase } from './lib/supabase'
import { mustChangePassword } from './lib/auth'
import Login, { SetNewPassword } from './components/Login'
import { getActiveModules } from './lib/config'

export default function AppShell() {
  // Mở từ thông báo (…/?tab=viec) thì vào thẳng tab Việc
  // go=daily:<id> | task:<id>:<ngày> → tab Việc mở thẳng mục đó
  const [viecGo, setViecGo] = useState(() => {
    try { const g = new URLSearchParams(window.location.search).get('go'); return g ? { go: g, n: Date.now() } : null } catch { return null }
  })
  const [activeModule, setActiveModule] = useState(() => {
    try {
      if (new URLSearchParams(window.location.search).get('tab') !== 'viec') return 'home'
      window.history.replaceState(null, '', window.location.pathname)   // bỏ ?tab=viec để tải lại không bị kéo về
      return 'viec'
    } catch { return 'home' }
  })
  // Mở thẳng một món từ lịch: { type: 'product' | 'sale' | 'batch' | 'ingredient', id }
  // Xoá ngay khi tab đích đã mở xong, để lần sau vào tab đó không bị nhảy lại món cũ
  const [deepLink, setDeepLink] = useState(null)
  const openFromCalendar = (tab, target) => { setDeepLink(target ? { ...target, tab } : null); setActiveModule(tab) }
  const doneDeepLink = () => setDeepLink(null)
  // App đang mở sẵn mà bấm thông báo → Service Worker nhắn chuyển tab
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const onMsg = e => {
      if (e.data?.type !== 'open-tab' || !e.data.tab) return
      setActiveModule(e.data.tab)
      if (e.data.go) setViecGo({ go: e.data.go, n: Date.now() })
    }
    navigator.serviceWorker.addEventListener('message', onMsg)
    return () => navigator.serviceWorker.removeEventListener('message', onMsg)
  }, [])
  // Phiên đăng nhập Supabase: undefined = đang đọc, null = chưa đăng nhập
  const [session, setSession] = useState(undefined)
  const isAuthenticated = !!session && !mustChangePassword(session)
  const [activeModules, setActiveModulesState] = useState(['expenses', 'lab', 'jewelry'])

  useEffect(() => {
    let alive = true
    // Đọc phiên đã lưu trong máy. Phiên quá hạn mà đang mất mạng → Supabase trả lỗi nhưng VẪN giữ phiên trong máy:
    // khi đó đứng chờ, có mạng lại thì đọc lại — không đá ra màn đăng nhập.
    const load = () => supabase.auth.getSession().then(({ data, error }) => {
      if (alive && !(error && !data.session)) setSession(data.session || null)
    })
    load()
    const { data: sub } = supabase.auth.onAuthStateChange((e, s) => {
      if (e === 'SIGNED_OUT') clearOffline()                 // thoát tài khoản → xoá dữ liệu nhớ trong máy
      if (alive) setSession(s || null)
    })
    window.addEventListener('online', load)
    return () => { alive = false; sub.subscription.unsubscribe(); window.removeEventListener('online', load) }
  }, [])

  // Màu của từng khu (phương án C) đổi theo màn đang mở
  useEffect(() => { document.documentElement.dataset.khu = activeModule }, [activeModule])

  // Load module config
  useEffect(() => {
    if (!isAuthenticated) return
    const load = () => getActiveModules().then(m => setActiveModulesState(m)).catch(() => {})
    load()
    return onFresh(load)
  }, [isAuthenticated])

  if (session === undefined) return (                                            // đang đọc phiên / chờ có mạng
    <div className="min-h-screen flex items-center justify-center text-sm text-gray-400">Đang kết nối…</div>
  )
  if (!session) return <Login />
  if (mustChangePassword(session)) return <SetNewPassword email={session.user?.email} />

  // Vai trò ghi trong tài khoản: 'viec' = tài khoản con, chỉ có tab Việc (máy chủ cũng chặn phần còn lại)
  const account = { who: session.user?.app_metadata?.who, role: session.user?.app_metadata?.role || 'full' }
  if (account.role === 'viec') return (
    <ToastProvider>
      <div className="min-h-screen nen-app">
        <Suspense fallback={<div className="text-center text-gray-400 py-20">Đang mở Việc…</div>}>
          <Viec account={account} go={viecGo} onGoDone={() => setViecGo(null)} />
        </Suspense>
        <OfflineBadge bottom={false}/>
      </div>
    </ToastProvider>
  )

  // Module khác → cần ToastProvider riêng (vì nằm ngoài App.jsx)
  const renderModule = () => {
    switch (activeModule) {
      case 'home':
        return (
          <Home
            onNavigate={setActiveModule}
            activeModules={activeModules}
            email={session.user?.email}
          />
        )
      case 'expenses':
        return <Expenses />
      case 'lab':
        return <Lab openTarget={deepLink?.tab === 'lab' ? deepLink : null} onTargetDone={doneDeepLink} />
      case 'tqd':
        return <TuQuyDuong onBack={() => setActiveModule('home')} />
      case 'jewelry':
        return <Jewelry openTarget={deepLink?.tab === 'jewelry' ? deepLink : null} onTargetDone={doneDeepLink} />
      case 'viec':
        return (
          <Suspense fallback={<div className="text-center text-gray-400 py-20">Đang mở Việc…</div>}>
            <Viec onNavigate={openFromCalendar} account={account} go={viecGo} onGoDone={() => setViecGo(null)} />
          </Suspense>
        )
      default:
        return null
    }
  }

  return (
    <ToastProvider>
      <div className="min-h-screen nen-app pb-16">
        <Suspense fallback={<div className="text-center text-gray-400 py-20 text-sm">Đang mở…</div>}>
          {renderModule()}
        </Suspense>
        <OfflineBadge/>
        <BottomTabs
          activeTab={activeModule === 'tqd' ? 'home' : activeModule}
          onTabChange={setActiveModule}
          activeModules={activeModules}
        />
      </div>
    </ToastProvider>
  )
}
