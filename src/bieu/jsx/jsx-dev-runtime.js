// Bản dùng lúc phát triển và trong bài thử. laTinh: con viết sẵn trong mã (không phải danh sách), React không đòi key
import { jsx, jsxs } from './jsx-runtime'
export { Fragment } from './jsx-runtime'
export const jsxDEV = (t, p, k, laTinh) => (laTinh ? jsxs : jsx)(t, p, k)
