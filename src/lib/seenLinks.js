// Nhớ các link đã bấm (giống link đã xem chuyển màu tím trên trình duyệt).
// Lưu trong máy, riêng từng người: Bố bấm rồi thì máy Bố đổi màu, máy các con vẫn như cũ.
const KEY = me => 'seen-links:' + (me || 'x')
const MAX = 1000

export function seenLinks(me) {
  try { return JSON.parse(localStorage.getItem(KEY(me)) || '[]') } catch { return [] }
}
export function markLinkSeen(me, href) {
  if (!href) return
  try {
    const list = seenLinks(me).filter(h => h !== href)
    list.push(href)
    localStorage.setItem(KEY(me), JSON.stringify(list.slice(-MAX)))
    window.dispatchEvent(new Event('seen-links'))
  } catch { /* máy không cho lưu: bỏ qua */ }
}
// CSS tô màu các link đã bấm trong ô ghi chú
export function seenCss(list) {
  const esc = s => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '')
  return list.length
    ? list.map(h => `.note-ed .ProseMirror a[href="${esc(h)}"]`).join(',\n') + '{color:#7e22ce;text-decoration-color:#d8b4fe}'
    : ''
}
