// @vitest-environment node
// Kho mã đang công khai: không được có khoá thật trong mã.
import { it, expect } from 'vitest'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const CAM = [
  ['khoá kết nối POS', /cmk_[A-Za-z0-9_-]{20,}/],
  ['mã đăng nhập / khoá Supabase', /eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/],
  ['khoá bí mật Supabase', /sb_secret_[A-Za-z0-9_-]{10,}/],
  ['khoá GitHub', /gh[pousr]_[A-Za-z0-9]{20,}/],
  ['khoá riêng', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
]
const tep = () => {
  try { return execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean) } catch { return null }
}
it('không có khoá bí mật trong kho', () => {
  const ds = tep()
  if (!ds?.length) return                                     // máy dựng không có git: đã kiểm ở GitHub
  const thay = []
  for (const f of ds) {
    if (/\.(png|ico|jpg|jpeg|webp|woff2?|zip)$/i.test(f) || f === 'package-lock.json') continue
    let s; try { s = readFileSync(f, 'utf8') } catch { continue }
    for (const [ten, mau] of CAM) if (mau.test(s)) thay.push(`${f}: ${ten}`)
  }
  expect(thay).toEqual([])
})
