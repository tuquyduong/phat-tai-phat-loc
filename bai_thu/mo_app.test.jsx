// Mở app như người dùng: từng tab phải mở được, không trắng màn. Tài khoản con chỉ thấy tab Việc.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { datLai, phienCua, gia } from './supabase_gia'
import { homNayVN, congNgay } from '../src/lib/tqd'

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
const oTQD = () => [...hop.querySelectorAll('.luoi button')].find(b => b.textContent.includes('Tứ Quý Đường'))
const tab = ten => [...hop.querySelectorAll('.fixed.bottom-0 button')].find(b => b.textContent.includes(ten))

beforeEach(() => { loi = []; localStorage.clear(); vi.spyOn(console, 'error').mockImplementation(() => {}) })
afterEach(async () => { await act(async () => goc?.unmount()); hop?.remove(); vi.restoreAllMocks() })

describe('Tài khoản Linh / Mai', () => {
  beforeEach(() => datLai(phienCua('linh', 'full')))
  it('mở Home rồi lần lượt mọi tab', async () => {
    await moApp()
    await cho(() => hop.textContent.includes('Phát Tài Phát Lộc'))
    for (const [ten, chu] of [['Thu Chi', 'Thu Chi'], ['Lab', 'Lab'], ['Trang sức', 'Trang sức'], ['Việc', 'Việc'], ['Trang chủ', 'Phát Tài Phát Lộc']]) {
      await act(async () => { tab(ten).click() })
      await cho(() => { const man = hop.querySelector('.min-h-screen'); return man && !/Đang mở/.test(hop.textContent) && man.textContent.replace(/Trang chủThu Chi.*$/, '').includes(chu) })
      expect(loi, 'tab ' + ten).toEqual([])
    }
  }, 60000)
  it('chỉ mở xem thì không ghi gì vào dữ liệu', async () => {
    await moApp()
    await cho(() => hop.textContent.includes('Phát Tài Phát Lộc'))
    expect(gia.ghi.filter(g => g.viec)).toEqual([])
  })
})

describe('Trang chủ: ba con số', () => {
  const viec = (id, t) => ({ id, title: t, due_date: congNgay(homNayVN(), -1), done: false, shared: true })
  it('tiền tính tới hết tháng như màn Thu Chi, có số mới hoặc quay lại app thì tự cập nhật', async () => {
    datLai(phienCua('linh', 'full')); localStorage.setItem('viec_who', 'linh')
    let tien = 1000000; const moc = []
    gia.rpc.expense_totals_v3 = a => { moc.push(a.p_before); return [{ type: 'income', payment_method: 'cash', total: tien, amount: tien, sum: tien }] }
    gia.bang.viec_tasks = [viec('v1', 'Gọi thợ')]
    await moApp(); await cho(() => hop.querySelector('.hd-so') && hop.textContent.includes('1 việc quá hạn'))
    const n = new Date(), dauThangSau = new Date(n.getFullYear(), n.getMonth() + 1, 1).toLocaleDateString('sv-SE')
    expect(moc.at(-1)).toBe(dauThangSau)
    const cu = hop.querySelector('.hd-so').textContent
    tien = 9000000; gia.bang.viec_tasks = []; gia.bang.viec_orders = [{ id: 'd1', title: 'Túi giấy', eta: congNgay(homNayVN(), -2), received_at: null }]
    await act(async () => { window.dispatchEvent(new Event('sb-fresh')) })
    await cho(() => hop.textContent.includes('Túi giấy') && !hop.textContent.includes('Gọi thợ'))
    expect(hop.querySelector('.hd-so').textContent).not.toBe(cu); expect(hop.textContent).toContain('1 việc quá hạn')
    gia.bang.viec_orders = []; await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    await cho(() => hop.textContent.includes('Không có việc')); expect(gia.ghi.filter(g => g.viec)).toEqual([]); expect(loi).toEqual([])
  }, 30000)
})

describe('Tứ Quý Đường · Báo cáo (đọc qua Supabase, không phải bản demo)', () => {
  const rong = () => ({ dong: {}, cai_dat: {}, gia: {}, moc: [], ghi: [], nhan: {}, noi: {} })
  const mo = async d => {
    datLai(phienCua('mai', 'full')); gia.rpc.tqd_doc = d
    await moApp()
    await cho(oTQD); await act(async () => { oTQD().click() })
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

describe('Đối soát tiền mặt trên màn thật', () => {
  const n = homNayVN(), nut = chu => [...hop.querySelectorAll('button')].filter(b => b.textContent.includes(chu)).at(-1), bam = async (...ds) => act(async () => { ds.forEach(b => b.click()) })
  const go = async (nhan, v) => act(async () => { const o = hop.querySelector(`[aria-label="${nhan}"]`); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(o, v); o.dispatchEvent(new Event('input', { bubbles: true })) })
  let banThem, luc
  const mo = async () => {
    banThem = 0; luc = new Date().toISOString()
    datLai(phienCua('linh', 'full'))
    gia.rpc.tqd_doc = () => ({ cai_dat: { lan_lay: { luc, ngay: n, ban3: true } }, gia: {}, ghi: [], nhan: {}, noi: {}, moc: [{ id: 'm', ho: 0, ngay: congNgay(n, -1), luc: congNgay(n, -1) + 'T14:00:00+00:00', so_du: 1000, da_vao: 0, chenh: null }],
      dong: { '/tien': [{ ma: 't', ngay: n, ho: 1, cach: 'tien_mat', ban: 500 + banThem, thu_no: 0, nap: 0, tra_ra: 0, rong: 500 + banThem }] } })
    gia.ham['pos-lay-so'] = () => { luc = new Date().toISOString(); return { ok: true, luc } }
    await moApp(); await cho(oTQD); await bam(oTQD()); await cho(() => nut('Tiền mặt')); await bam(nut('Tiền mặt')); await cho(() => nut('Đối soát'))
  }
  const luu = () => gia.ghi.filter(g => g.rpc === 'tqd_doi_soat')
  it('khách trả thêm trong lúc đang đếm: chưa lưu, tính lại; bấm lại mới lưu, đúng số mới. Bấm đúp chỉ lưu một lần', async () => {
    await mo(); await bam(nut('Đối soát')); await cho(() => hop.textContent.includes('Máy tính phải có'))
    expect(hop.textContent).toContain('1.500đ'); await go('Tiền mặt đếm được', '1550'); banThem = 50
    await bam(nut('Lưu đối soát')); await cho(() => hop.textContent.includes('Số vừa thay đổi')); expect(luu()).toHaveLength(0); expect(hop.textContent).toContain('1.550đ')
    gia.cham = 30; const b = nut('Lưu đối soát'); await bam(b, b); await cho(() => luu().length > 0); await cho(() => !hop.textContent.includes('Lưu đối soát'))
    expect(luu()).toHaveLength(1); expect(luu()[0].du_lieu.p_moc).toMatchObject({ ho: 0, so_du: 1550, da_vao: 550, chenh: 0 }); expect(luu()[0].du_lieu.p_moc.id).toMatch(/^[0-9a-f-]{36}$/)
  }, 30000)
  it('đối soát LẦN ĐẦU mà khách trả thêm trong lúc đếm: cũng phải báo', async () => {
    await mo(); const cu = gia.rpc.tqd_doc; gia.rpc.tqd_doc = () => ({ ...cu(), moc: [] })
    await bam(nut('Đối soát')); await cho(() => hop.textContent.includes('Lần đầu')); await go('Tiền mặt đếm được', '500'); banThem = 50
    await bam(nut('Lưu đối soát')); await cho(() => hop.textContent.includes('Số vừa thay đổi')); expect(luu()).toHaveLength(0)
    await bam(nut('Lưu đối soát')); await cho(() => luu().length > 0); expect(luu()[0].du_lieu.p_moc).toMatchObject({ so_du: 500, da_vao: 550, chenh: null })
  }, 30000)
  it('máy chủ trả lại số cũ: không cho đối soát', async () => {
    await mo(); const cu = luc; gia.ham['pos-lay-so'] = () => ({ ok: true, luc: new Date(Date.parse(cu) + 5000).toISOString() })
    await bam(nut('Đối soát')); await cho(() => hop.textContent.includes('chưa đối soát được')); expect(nut('Lưu đối soát')).toBeUndefined()
  }, 30000)
  it('bấm đúp Lưu khoản lấy ra: một khoản', async () => {
    await mo(); await bam(nut('Ghi tiền lấy ra')); await go('Số tiền', '500'); gia.cham = 30; const b = nut('Lưu'); await bam(b, b); await cho(() => !hop.textContent.includes('Cho việc gì'))
    expect(gia.ghi.filter(g => g.bang === 'tqd_ghi')).toHaveLength(1)
  }, 30000)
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
