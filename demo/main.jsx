// Demo = CHÍNH app Chi Mai (AppShell thật), chỉ thay Supabase bằng bản giả và số quán bằng số mẫu.
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '../src/AppShell.jsx'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '../src/index.css'
import './dep/mau.css'
import './dep/dep.css'
import { MemoGiu } from './moSan'

const gd = v => { if (/^[ABC]$/.test(v || '')) document.documentElement.dataset.gd = v }
gd(new URLSearchParams(location.search).get('gd') || location.hash.match(/^#([ABC])\b/)?.[1] || 'A')
addEventListener('message', e => gd(e.data?.gd))           // trang duyệt đổi phương án mà không mất chỗ đang xem
try { localStorage.setItem('viec_who', 'linh') } catch { /* bỏ qua */ }

ReactDOM.createRoot(document.getElementById('root')).render(<MemoGiu><App /></MemoGiu>)
