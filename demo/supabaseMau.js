// Supabase mẫu cho bản demo: bảng mẫu + lọc cơ bản, để từng màn hiện như đang dùng thật.
import { taoGia } from '../bai_thu/supabase_gia'
import { BANG } from './dep/duLieuMau'
function hoi(bang) {
  let ds = [...(BANG[bang] || [])], mot = false, viec = 'select', gui = null
  const loc = f => { ds = ds.filter(f); return q }
  const q = {
    select: () => q, order: () => q, limit: () => q, range: () => q, or: () => q, not: () => q, ilike: () => q,
    eq: (k, v) => loc(x => x[k] === undefined || x[k] === v), neq: (k, v) => loc(x => x[k] !== v), in: (k, v) => loc(x => v.includes(x[k])), is: (k, v) => loc(x => (x[k] ?? null) === v),
    gte: (k, v) => loc(x => x[k] >= v), lte: (k, v) => loc(x => x[k] <= v), gt: (k, v) => loc(x => x[k] > v), lt: (k, v) => loc(x => x[k] < v),
    single: () => { mot = true; return q }, maybeSingle: () => { mot = true; return q },
    then: (ok, loi) => {
      if (viec === 'insert' || viec === 'upsert') { const t = [].concat(gui).map((x, i) => ({ id: 'moi' + Date.now() + i, created_at: new Date().toISOString(), ...x, ...(bang === 'transactions' ? { category: BANG.app_config.find(c => c.id === x.category_id) } : {}) })); if (BANG[bang]) BANG[bang].unshift(...t); ds = t }
      if (viec === 'update') ds.forEach(x => Object.assign(x, gui))
      if (viec === 'delete' && BANG[bang]) BANG[bang] = BANG[bang].filter(x => !ds.includes(x))
      return Promise.resolve({ data: mot ? ds[0] ?? null : ds.map(x => ({ ...x })), error: null, count: ds.length }).then(ok, loi)
    },
  }
  for (const v of ['insert', 'update', 'upsert', 'delete']) q[v] = x => { viec = v; gui = x; return q }
  return q
}
export const createClient = () => ({ ...taoGia(), from: hoi })
