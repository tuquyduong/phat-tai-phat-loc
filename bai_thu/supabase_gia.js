// Supabase giả: mọi câu đọc trả bảng rỗng (hoặc dữ liệu đặt ở `gia.bang`), mọi câu ghi chỉ được ghi lại để bài thử kiểm.
export const gia = { bang: {}, rpc: {}, ghi: [], phien: null }

export const phienCua = (who, role) => ({ access_token: 'gia', user: { id: who, email: who + '@gia.invalid', app_metadata: { who, role }, user_metadata: {} } })

export function datLai(phien = phienCua('linh', 'full')) {
  gia.bang = {}; gia.rpc = {}; gia.ham = {}; gia.cham = 0; gia.ghi = []; gia.phien = phien
}
datLai()

function cauHoi(bang) {
  let motDong = false, viec = 'select'
  const q = new Proxy({}, {
    get(_, ten) {
      if (ten === 'then') {
        const ds = viec === 'select' ? (gia.bang[bang] || []) : []
        const kq = { data: motDong ? (ds[0] ?? null) : ds, error: null, count: ds.length }
        return (ok, loi) => Promise.resolve(kq).then(ok, loi)
      }
      return (...a) => {
        if (['insert', 'update', 'upsert', 'delete'].includes(ten)) { viec = ten; gia.ghi.push({ bang, viec: ten, du_lieu: a[0] }) }
        if (ten === 'single' || ten === 'maybeSingle') motDong = true
        return q
      }
    },
  })
  return q
}

export function taoGia() {
  return {
    from: cauHoi,
    rpc: async (ten, thamSo) => { gia.ghi.push({ rpc: ten, du_lieu: thamSo }); if (gia.cham) await new Promise(r => setTimeout(r, gia.cham)); if (typeof gia.rpc[ten] === 'function') return { data: gia.rpc[ten](thamSo), error: null }; return { data: gia.rpc[ten] ?? null, error: null } },
    functions: { invoke: async ten => ({ data: gia.ham?.[ten]?.() ?? null, error: null }) },
    storage: { from: () => ({ list: async () => ({ data: [], error: null }), getPublicUrl: () => ({ data: { publicUrl: '' } }), upload: async () => ({ data: {}, error: null }),
      remove: async () => ({ data: [], error: null }), download: async () => ({ data: null, error: null }), createSignedUrl: async () => ({ data: null, error: null }),
      createSignedUrls: async () => ({ data: [], error: null }) }) },
    channel: () => { const k = { on: () => k, subscribe: () => k, unsubscribe() {} }; return k },
    removeChannel() {},
    auth: {
      storageKey: 'gia-phien',
      getSession: async () => ({ data: { session: gia.phien }, error: null }),
      getUser: async () => ({ data: { user: gia.phien?.user ?? null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signInWithPassword: async () => ({ data: { session: gia.phien }, error: null }),
      signOut: async () => ({ error: null }), updateUser: async () => ({ data: {}, error: null }),
    },
  }
}
