// Chỉ dùng ở bản thử: ?k=cuoi hoặc ?k=nuoc đổi 16 hình chính sang kiểu khác để so
const T = import.meta.glob('./kieu/*/*.webp', { eager: true, query: '?url', import: 'default' }), k = new URLSearchParams(location.search).get('k')
if (k === 'cuoi' || k === 'nuoc') globalThis.__BIEU_THU = Object.fromEntries(Object.entries(T).filter(([p]) => p.includes(`/${k}/`)).map(([p, u]) => [p.split('/').pop().slice(0, -5), u]))
