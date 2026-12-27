// pos-lay-so — nút "Lấy số" của màn Tứ Quý Đường · Báo cáo: đọc /api/chimai của POS rồi thay số trong bảng tqd_dong.
// Khoá POS nằm ở Supabase › Edge Functions › Secrets, tên POS_CHIMAI_KHOA. Không bao giờ trả khoá hay lời lỗi gốc về app.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { layHet, ngayVN, LoiLay } from './loi.js'

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const tra = (o: unknown) => new Response(JSON.stringify(o), { headers: { ...CORS, 'Content-Type': 'application/json' } })
const env = (k: string) => Deno.env.get(k) || ''

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  try {
    const nguoi = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } })
    const q = await nguoi.rpc('is_full')
    if (q.error || q.data !== true) return tra({ error: 'Tài khoản này không có quyền.' })
    const khoa = env('POS_CHIMAI_KHOA').trim()
    if (!khoa) return tra({ error: 'Chưa có khoá nối với POS.' })
    const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'))
    const cu = await db.from('tqd_cai_dat').select('gia_tri').eq('khoa', 'lan_lay').maybeSingle()
    if (cu.error) throw cu.error
    const luc = Date.now(), kq = await layHet(cu.data?.gia_tri ?? null, ngayVN(luc), { khoa })
    const g = await db.rpc('tqd_thay', { p_goi: kq.goi, p_lan_lay: { ...kq.lanLay, luc: new Date(luc).toISOString() } })
    if (g.error) throw g.error
    return tra({ ok: true, luc: new Date(luc).toISOString() })
  } catch (e) {
    if (e instanceof LoiLay) return tra({ error: e.message })
    console.error('pos-lay-so', (e as Error)?.message)
    return tra({ error: 'Chưa lưu được số mới, thử lại sau.' })
  }
})
