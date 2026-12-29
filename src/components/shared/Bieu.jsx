// Biểu tượng nổi khối của app Chi Mai (hình vẽ bằng Google Flow, nền trong).
// Bieu k="lab"  → theo tên khu · Bieu e="🍜" → theo emoji đang lưu trong dữ liệu (dữ liệu không đổi, chỉ đổi lúc hiện)
const HINH = import.meta.glob('../../../demo/dep/bt/*.webp', { eager: true, query: '?url', import: 'default' })
const url = (bo, k) => HINH[`../../../demo/dep/bt/${bo}_${k}.webp`]
const TU = { '🍜': 'an', '🍚': 'an', '🍲': 'an', '🥘': 'an', '🥬': 'cho', '🛒': 'cho', '🥗': 'cho', '🧺': 'cho', '🏠': 'home', '🏡': 'home', '🚗': 'xe', '⛽': 'xe', '🚕': 'xe', '🛵': 'xe', '📚': 'sach', '📖': 'sach', '🎓': 'sach',
  '💊': 'thuoc', '🩹': 'thuoc', '💼': 'cap', '💎': 'jewelry', '💍': 'jewelry', '📿': 'vong', '🎁': 'qua', '🧧': 'qua', '📦': 'goi', '🚚': 'goi', '🎯': 'dich', '💰': 'expenses', '💵': 'tien', '💸': 'tien', '🪙': 'xu', '🔄': 'xu', '🏦': 'bank', '💳': 'the',
  '🏷': 'gia', '🔎': 'kinh', '🔍': 'kinh', '⚖': 'can', '📝': 'so', '🧾': 'so', '🔔': 'chuong', '📅': 'viec', '🍵': 'tqd', '☕': 'tqd', '🧪': 'lab', '🔬': 'lab', '🌿': 'hu', '🔐': 'ket' }
const CAM = { tien: 'xu', chuong: 'viec', so: 'sach', gia: 'goi', kinh: 'dich', can: 'bank', ket: 'xu', hu: 'lab', vong: 'jewelry' }   // bộ cam đào chưa có hình này thì dùng hình gần nghĩa
export default function Bieu({ k, e, size = 28, className = '' }) {
  const ten = k || TU[String(e || '').replace('\uFE0F', '')]
  const cam = document.documentElement.dataset.gd === 'C', u = ten && (cam ? url('cam', CAM[ten] || ten) : url('men', ten))
  if (!u) return <span className={className} style={{ fontSize: size * .8, lineHeight: 1 }}>{e}</span>
  return <img src={u} width={size} height={size} alt="" draggable="false" className={'bieu ' + className} style={{ width: size, height: size }} />
}
