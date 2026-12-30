import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './AppShell.jsx'
// Font cài sẵn trong app (không tải từ Google mỗi lần mở → mở nhanh, mất mạng vẫn đúng font)
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import './index.css'
import './giao_dien/mau.css'
import './giao_dien/giao_dien.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// Màn mở nằm ngoài #root (index.html): app dựng xong thì mờ đi rồi bỏ hẳn, không giữ người dùng lại
const mo = document.getElementById('mo')
if (mo) setTimeout(() => { mo.classList.add('xong'); setTimeout(() => mo.remove(), 450) }, 700)
