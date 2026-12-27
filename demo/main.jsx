// Demo = CHÍNH app Chi Mai (AppShell thật), chỉ thay Supabase bằng bản giả và số quán bằng số mẫu.
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '../src/AppShell.jsx'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '../src/index.css'
import { MemoGiu } from './moSan'

ReactDOM.createRoot(document.getElementById('root')).render(<MemoGiu><App /></MemoGiu>)
