// Mở app như người dùng: từng tab phải mở được, không trắng màn. Tài khoản con chỉ thấy tab Việc.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { datLai, phienCua, gia } from './supabase_gia'

let goc, hop, loi
// Chờ tới khi điều kiện đúng (tối đa 20 giây), quá thì báo đang thấy gì trên màn
async function cho(dk, ms = 20000) {
  for (const het = Date.now() + ms; ;) {
    await act(async () => { await new Promise(r => setTimeout(r, 20)) })
    if (dk()) return
    if (Date.now() > het) throw new Error('Chờ mãi không thấy. Màn đang có: ' + hop.textContent.slice(0, 400) + ' · lỗi: ' + loi.map(String).join(' | '))
  }
}
async function moApp() {
  const { default: App } = await import('../src/AppShell.jsx')
  hop = document.body.appendChild(document.createElement('div'))
  goc = createRoot(hop, { onUncaughtError: e => loi.push(e) })
  await act(async () => { goc.render(<App />) })
}
const tab = ten => [...hop.querySelectorAll('.fixed.bottom-0 button')].find(b => b.textContent.includes(ten))

beforeEach(() => { loi = []; localStorage.clear(); vi.spyOn(console, 'error').mockImplementation(() => {}) })
afterEach(async () => { await act(async () => goc?.unmount()); hop?.remove(); vi.restoreAllMocks() })

describe('Tài khoản Linh / Mai', () => {
  beforeEach(() => datLai(phienCua('linh', 'full')))
  it('mở Home rồi lần lượt mọi tab', async () => {
    await moApp()
    await cho(() => hop.textContent.includes('Phát Tài Phát Lộc'))
    for (const [ten, chu] of [['Thu Chi', 'Thu Chi'], ['Lab', 'Lab'], ['Trang sức', 'Trang sức'], ['Việc', 'Việc'], ['Home', 'Phát Tài Phát Lộc']]) {
      await act(async () => { tab(ten).click() })
      await cho(() => { const man = hop.querySelector('.min-h-screen'); return man && !/Đang mở/.test(hop.textContent) && man.textContent.replace(/HomeThu Chi.*$/, '').includes(chu) })
      expect(loi, 'tab ' + ten).toEqual([])
    }
  }, 60000)
  it('chỉ mở xem thì không ghi gì vào dữ liệu', async () => {
    await moApp()
    await cho(() => hop.textContent.includes('Phát Tài Phát Lộc'))
    expect(gia.ghi.filter(g => g.viec)).toEqual([])
  })
})

describe('Tứ Quý Đường · Báo cáo (đọc qua Supabase, không phải bản demo)', () => {
  const rong = () => ({ dong: {}, cai_dat: {}, gia: {}, moc: [], ghi: [], nhan: {}, noi: {} })
  const mo = async d => {
    datLai(phienCua('mai', 'full')); gia.rpc.tqd_doc = d
    await moApp()
    const the = () => [...hop.querySelectorAll('button')].find(b => b.textContent.includes('Tứ Quý Đường · Báo cáo'))
    await cho(the); await act(async () => { the().click() })
  }
  it('chưa lấy số lần nào: nhắc bấm Lấy số, không hiện số 0', async () => {
    await mo(rong()); await cho(() => hop.textContent.includes('Chưa có số nào'))
    expect(hop.textContent).not.toContain('Còn lại sau chi phí'); expect(loi).toEqual([])
  })
  it('POS chưa gửi phần tiền: có báo cáo, ô tiền mặt / tài khoản nói đang chờ, không hiện số sai; mở màn không ghi gì', async () => {
    const n = new Date().toLocaleDateString('sv-SE')
    await mo({ ...rong(), cai_dat: { lan_lay: { luc: new Date().toISOString(), ngay: n } }, dong: { '/doanh-thu': [{ ma: 'dt', ngay: n, ho: 1, so_don: 1, don_huy: 0, doanh_thu: 45000, tien_goi: 0, hoan: 0, phi_giao_that: 0, phi_huy_giao: 0, tien_mat: 45000 }],
      '/tieu-hao': [{ ma: 'th', ngay: n, ho: 1, ma_nl: 99, loai: 'ban', luong: 6 }] } })
    await cho(() => hop.textContent.includes('Còn lại sau chi phí'))
    expect(hop.textContent).toContain('45.000đ'); expect(hop.textContent).toContain('khi POS gửi thêm số'); expect(hop.textContent).toContain('Nguyên liệu số 99 chưa có giá')
    expect(gia.ghi.filter(g => g.viec)).toEqual([]); expect(loi).toEqual([])
  })
})

describe('Tài khoản con (Choo, Moon)', () => {
  it('chỉ có tab Việc, không thấy Thu Chi, Lab, Trang sức', async () => {
    datLai(phienCua('choo', 'viec'))
    await moApp()
    await cho(() => !/Đang mở|Đang kết nối/.test(hop.textContent) && hop.textContent.length > 20)
    expect(tab('Thu Chi')).toBeUndefined()
    expect(hop.textContent).not.toMatch(/Trang sức|Thu Chi|Lab Hub|Sao lưu|Tứ Quý Đường/)
    expect(loi).toEqual([])
  }, 30000)
})

describe('Chưa đăng nhập', () => {
  it('chỉ thấy màn đăng nhập', async () => {
    datLai(null)
    await moApp()
    await cho(() => hop.querySelector('input[type="password"]'))
    expect(tab('Thu Chi')).toBeUndefined()
  })
})
