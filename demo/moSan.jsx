// Mở sẵn màn báo cáo (và một tấm nếu có #...) để hình trong trang duyệt hiện đúng chỗ đang hỏi.
import { useEffect } from 'react'
const bam = async (tim, lan = 200) => { for (let i = 0; i < lan; i++) { const b = tim(); if (b) { b.click(); return } await new Promise(r => setTimeout(r, 40)) } }
const nut = chu => () => [...document.querySelectorAll('button')].find(b => b.textContent.includes(chu))
export function MemoGiu({ children }) {
  useEffect(() => { (async () => {
    const dich = location.hash.slice(1)
    if (dich === 'home') return
    await bam(nut('Tứ Quý Đường · Báo cáo'))
    if (dich === 'thang') await bam(nut('Theo tháng'))
    if (dich === 'chi') await bam(nut('Chi phí'))
    if (dich === 'tm') await bam(nut('Tiền mặt'))
    if (dich === 'tk') await bam(nut('Tài khoản'))
    if (dich === 'ds') { await bam(nut('Tài khoản')); await bam(nut('Đối soát')) }
    if (dich === 'dung') { await bam(nut('Theo tháng')); await bam(() => { const b = [...document.querySelectorAll('h3')].find(h => h.textContent.includes('dùng gì')); return b && { click: () => window.scrollTo(0, b.getBoundingClientRect().top + scrollY - 64) } }) }
    if (dich === 'khach') await bam(nut('Đang giữ của khách'))
  })() }, [])
  return children
}
