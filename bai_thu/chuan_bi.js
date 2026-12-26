// Chạy trước mọi bài thử: thay thư viện Supabase bằng bản giả, chặn mọi lần gọi mạng.
import { vi } from 'vitest'
import { taoGia } from './supabase_gia'

vi.mock('@supabase/supabase-js', () => ({ createClient: () => taoGia() }))

globalThis.fetch = async (u) => { throw new Error('Bài thử không được gọi mạng: ' + u) }
globalThis.IS_REACT_ACT_ENVIRONMENT = true
if (typeof window !== 'undefined') {
  window.matchMedia ||= () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
  window.scrollTo = () => {}
  Element.prototype.scrollIntoView ||= () => {}
  class RongObserver { observe() {} unobserve() {} disconnect() {} }
  globalThis.ResizeObserver ||= RongObserver
  globalThis.IntersectionObserver ||= RongObserver
}
