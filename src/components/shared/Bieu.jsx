// Biểu tượng nổi khối đỏ vàng (vẽ bằng Google Flow). Bieu k="lab" theo tên · Bieu e="🍜" theo emoji đang lưu trong dữ liệu
import { HINH, bo, co, kieu } from '../../bieu/bang'
export default function Bieu({ k, e, size = 28, className = '' }) {
  const ten = k || HINH[bo(e)]
  if (!ten || !co(ten)) return <span className={className} style={{ fontSize: size * .8, lineHeight: 1 }}>{e}</span>
  return <span aria-hidden="true" className={'bieu ' + className} style={{ width: size, height: size, ...kieu(ten, size > 26) }} />
}
