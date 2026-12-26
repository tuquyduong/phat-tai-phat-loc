// Các phép tính dùng khắp app: đơn vị, giá vốn, tiền, ngày lặp, ngày âm, chi theo mục.
import { describe, it, expect } from 'vitest'
import { convertUnit, calcFormulaCost, calcFormulaWeight, scaleIngredients, calcTotalCost } from '../src/lib/lab'
import { moneyFull, getLocalDateString } from '../src/lib/helpers'
import { occursOn, nextOccurrences, diffDays, addDaysIso } from '../src/lib/recur'
import { lunarOf } from '../src/lib/lunar'
import { hit, inMuc, mucOf } from '../src/lib/muc'

describe('Đổi đơn vị (sai là sai 1.000 lần)', () => {
  it('g ↔ kg, ml ↔ lít', () => {
    expect(convertUnit(500, 'g', 'kg')).toBe(0.5)
    expect(convertUnit(1.5, 'kg', 'g')).toBe(1500)
    expect(convertUnit(250, 'ml', 'lít')).toBe(0.25)
    expect(convertUnit(7, 'cái', 'cái')).toBe(7)
  })
  it('khác loại thì từ chối, không tự đoán', () => {
    expect(convertUnit(1, 'kg', 'lít')).toBeNull()
    expect(convertUnit(1, 'cái', 'g')).toBeNull()
  })
})

describe('Giá vốn công thức', () => {
  it('đổi đơn vị trước khi nhân giá', () => {
    const mon = [{ quantity: 6, unit: 'g', ingredient: { unit: 'kg', price_per_unit: 1200000 } }, { quantity: 1, unit: 'cái', ingredient: { unit: 'cái', price_per_unit: 900 } }]
    expect(calcFormulaCost(mon)).toBeCloseTo(8100, 6)
    expect(calcTotalCost(8100, [{ amount: '500' }, { amount: null }])).toBe(8600)
  })
  it('nhân số phần và cộng khối lượng', () => {
    expect(scaleIngredients([{ quantity: 6 }], 1, 10)[0].scaledQty).toBe(60)
    expect(calcFormulaWeight([{ quantity: 1.2, unit: 'kg' }, { quantity: 300, unit: 'g' }, { quantity: 2, unit: 'cái' }])).toEqual({ g: 1500, ml: 0, other: { cái: 2 } })
  })
})

describe('Tiền và ngày', () => {
  it('viết tiền kiểu Việt Nam', () => {
    expect(moneyFull(8750000)).toBe('8.750.000đ')
    expect(moneyFull(-1000)).toBe('-1.000đ')
    expect(moneyFull(null)).toBe('0đ')
    expect(moneyFull(0.5)).toBe('0,5đ')
  })
  it('ngày lấy theo giờ máy, không bị lùi một ngày', () => {
    expect(getLocalDateString(new Date(2026, 11, 26, 0, 30))).toBe('2026-12-26')
  })
})

describe('Việc lặp lại', () => {
  it('ngày 31 hằng tháng rơi vào ngày cuối tháng ngắn', () => {
    const t = { repeat_unit: 'month', repeat_every: 1, repeat_start: '2026-01-31' }
    expect(nextOccurrences(t, '2026-01-31', 4)).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30'])
    expect(occursOn(t, '2026-03-30')).toBe(false)
  })
  it('cộng trừ ngày qua năm mới', () => {
    expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01')
    expect(diffDays('2027-01-01', '2026-12-26')).toBe(6)
  })
})

describe('Ngày âm', () => {
  it('Tết Bính Ngọ và Tết Đinh Mùi', () => {
    expect(lunarOf('2026-02-17')).toMatchObject({ day: 1, month: 1, year: 2026 })
    expect(lunarOf('2027-02-06')).toMatchObject({ day: 1, month: 1, year: 2027 })
  })
})

describe('Chi theo mục', () => {
  const ds = [{ k: 'cho', kw: ['chợ'], ex: [] }, { k: 'cf', kw: ['cf', 'cà phê'], ex: [] }]
  it('khớp trọn từ, bỏ dấu', () => {
    expect(hit('đi cho sáng', 'chợ')).toBe(true)
    expect(hit('choo ăn sáng', 'chợ')).toBe(false)
    expect(inMuc(ds[1], 'Cafe với bạn')).toBe(false)
    expect(mucOf(ds, 'chợ + cf')).toBe('many')
  })
})
