// Demo = CHÍNH app Chi Mai (AppShell thật), chỉ thay Supabase bằng bản giả và số quán bằng số mẫu.
import './thuKieu'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '../src/AppShell.jsx'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '@fontsource/nunito/500.css'
import '@fontsource/nunito/600.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import '../src/index.css'
import './dep/mau.css'
import './dep/dep.css'
import Login from '../src/components/Login.jsx'
import { MemoGiu } from './moSan'

try { localStorage.setItem('viec_who', 'linh') } catch { /* bỏ qua */ }

// #vao = màn đăng nhập · #mo = giữ nguyên màn mở · còn lại: màn mở 1,8 giây rồi vào app
const h = location.hash.slice(1), mo = document.getElementById('mo')
ReactDOM.createRoot(document.getElementById('root')).render(h === 'vao' ? <Login /> : <MemoGiu><App /></MemoGiu>)
if (h !== 'mo') setTimeout(() => mo.classList.add('xong'), h ? 0 : 1800)
