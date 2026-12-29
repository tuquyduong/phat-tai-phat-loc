// Mở sẵn màn báo cáo (và một tấm nếu có #...) để hình trong trang duyệt hiện đúng chỗ đang hỏi.
import { useEffect } from 'react'
const bam = async (tim, lan = 200) => { for (let i = 0; i < lan; i++) { const b = tim(); if (b) { b.click(); return } await new Promise(r => setTimeout(r, 40)) } }
const nut = chu => () => [...document.querySelectorAll('button')].find(b => b.textContent.includes(chu))
export function MemoGiu({ children }) {
  useEffect(() => { (async () => {
    const dich = location.hash.slice(1).replace(/^[ABC]-?/, '')
    if (!dich || dich === 'home') return
    const tab = { chitieu: 'expenses', lab: 'lab', trangsuc: 'jewelry', viec: 'viec' }[dich]
    if (tab) return bam(() => document.querySelector(`.nut-tab[data-k=${tab}]`))
    await bam(() => [...document.querySelectorAll('.o')].find(b => b.textContent.includes('Tứ Quý')))
    if (dich === 'thang') await bam(nut('Theo tháng'))
    if (dich === 'chi') await bam(nut('Chi phí'))
    if (dich === 'tm') await bam(nut('Tiền mặt'))
    if (dich === 'tk') await bam(nut('Tài khoản'))
    if (dich === 'ds') { await bam(nut('Tiền mặt')); await bam(nut('Đối soát')) }
    if (dich === 'dstk') { await bam(nut('Tài khoản')); await bam(nut('Đối soát')) }
    if (dich === 'khoang') await bam(nut('Chọn ngày'))
    if (dich === 'loc') { await bam(nut('Theo tháng')); await bam(nut('Lọc ngày')) }
    if (dich === 'thu') { await new Promise(r => setTimeout(r, 300)); for (let i = 0; i < 40 && !document.body.textContent.includes(', 24/12'); i++) { await bam(() => document.querySelector('[aria-label="Lùi"]')); await new Promise(r => setTimeout(r, 40)) } await bam(nut('Doanh thu')) }
    if (dich === 'dung') { await bam(nut('Theo tháng')); await bam(() => { const b = [...document.querySelectorAll('h3')].find(h => h.textContent.includes('dùng gì')); return b && { click: () => window.scrollTo(0, b.getBoundingClientRect().top + scrollY - 64) } }) }
    if (dich === 'khach') await bam(nut('Đang giữ của khách'))
  })() }, [])
  return children
}
