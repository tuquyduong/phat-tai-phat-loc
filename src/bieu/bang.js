// Bảng đổi biểu tượng: dữ liệu vẫn lưu emoji như cũ, chỉ lúc hiện mới thay bằng hình đỏ vàng của Chi Mai.
import TO from './to_chung.json'
import CHU from './chu.json'
import toChung from './to_chung.webp'
const LOI = Object.fromEntries(Object.entries(import.meta.glob('./loi/*.webp', { eager: true, query: '?url', import: 'default' })).map(([p, u]) => [p.slice(6, -5), u]))
const O = Object.fromEntries(TO.ten.map((t, i) => [t, i]))
const b = `📦 goi|👥 hai_nguoi|⚠ canh_bao|📝 so|💡 den|💰 tui_tien|🏦 bank|💳 the|🧪 lab|✈ may_bay|💊 thuoc|💵 tien|💸 tien|🎯 dich|⚖ can|📌 ghim|🔑 chia_khoa|💎 kim_cuong|🏷 gia|🔬 kinh_hv|✅ duoc|⭐ sao|🌟 huy_chuong|✨ lap_lanh|🌿 thao_duoc|🍃 la|🔒 o_khoa|🔐 ket|🔍 kinh|🔎 kinh|🎁 qua|📚 sach|📖 sach_mo|📒 sach_mo|⚙ banh_rang|⏰ dong_ho|⏱ dong_ho|⌚ dh_tay|🔔 chuong|🏠 home|🏡 nha_vuon|🛒 xe_day|📿 trang_hat|🍜 mi|📷 may_anh|📸 may_anh|🏁 co|💬 loi_nhan|⚡ set|🎂 sinh_nhat|☕ ca_phe|💍 jewelry|🍵 tra|🧾 hoa_don|📈 len|📉 xuong|📊 cot|🩺 ong_nghe|📋 bang_kep|📅 viec|🗓 viec|🥬 rau|🪙 xu|🚗 o_to|⛽ xang|💻 laptop|🔧 co_le|🎤 micro|💼 cap|🍲 lau|🥘 com_chao|🍚 com|🥗 salad|🧧 li_xi|🛵 xe_may|🏍 mo_to|🚕 taxi|🧘 yoga|🏃 chay|🩹 bang_dan|🎓 mu_tn|📁 thu_muc|📂 thu_muc|🗂 hop_ho_so|🧺 do_giat|🎉 phao_giay|⏳ dong_ho_cat|🚚 xe_tai|🔄 doi|🔁 doi|♻ doi|👍 duoc|👤 nam|🥇 huy_chuong|🥈 hc_bac|🥉 hc_dong|❤ tim|💚 tim|💕 hai_tim|👶 em_be|🧒 be_trai|👦 be_trai|👧 be_gai|👨 nam|🧑 nam|👩 nu|👴 ong|👵 ba|🤱 me_be|🐣 ga_con|🌙 trang|🧋 tra_sua|🥤 cu_nuoc|🍎 tao|🍰 banh_ngot|🍪 banh_quy|🍺 bia|🍷 vang|🍗 ga_quay|🍖 ga_quay|🦐 tom|🛍 tui_do|👗 vay|👕 ao|👖 quan|🧦 tat|🧢 mu|👟 giay|👜 tui_xach|🎒 ba_lo|💄 son|🧴 kem|🚌 buyt|🚢 tau_thuy|🅿 do_xe|🗺 ban_do|🚲 xe_dap|🛣 duong|🎫 ve|🎪 leu|🎰 may_quay|🏥 benh_vien|⚕ benh_vien|💪 ta|🏋 ta|🦷 rang|👓 kinh_mat|🕶 kinh_ram|💉 tiem|🙏 chap_tay|🪷 sen|🕯 nen|⛩ cong|🛕 chua|☯ am_duong|📱 dien_thoai|📞 dt_ban|🛠 dung_cu|🧰 hop_do|🏭 nha_may|🏢 cao_oc|🏨 khach_san|🏪 cua_hang|🛋 sofa|🪑 ghe|🛏 giuong|🧹 choi|🧽 xa_phong|🧼 xa_phong|🔌 o_cam|🚿 voi_sen|🚽 bon_cau|🐶 cho|🐾 dau_chan|🐱 meo|🐟 ca|🎣 can_cau|🐔 ga|🔨 bua|🔥 lua|💧 giot|🧊 da|🌡 nhiet_ke|🧯 binh_cc|🎵 nhac|🎬 phim|🎮 game|🀄 mat_chuoc|⚽ bong|🏸 cau_long|🎨 ve_tranh|🍀 co_4_la|🎈 bong_bay|🍱 hop_com|🍣 sushi|🍊 cam|🥭 xoai|🍌 chuoi|🍅 ca_chua|🍉 dua_hau|🥛 sua|🍫 so_co_la|🥖 banh_mi|🥟 ha_cao|🍳 trung|🚆 tau_hoa|🚂 dau_may|🏖 bien|🧳 va_li|⛰ nui|🌏 dia_cau|🌸 mai|💐 hoa|🖥 man_hinh|✉ phong_bi|📧 phong_bi|🪴 chau_cay|📺 tivi|📶 wifi|🌈 cau_vong|☀ mat_troi|🌧 mua|🎀 no|🧸 gau|🏮 den_long|🎎 hai_nguoi|⚗ lab|👨‍👩‍👧 gia_dinh|👨‍👩‍👧‍👦 gia_dinh|👩‍👧 me_con|👨‍👦 bo_con|🪟 cua_so|🤝 bat_tay|✏ but|🗑 thung_rac|✂ keo|👁 mat|📥 tai_ve|📤 tai_len|🖨 may_in|🖇 kep_giay`
export const HINH = Object.fromEntries(b.split('|').map(x => x.split(' ')))
// Dấu nhỏ để bấm (sửa, xoá, xem, mũi tên…): nét đơn cùng màu chữ, đọc rõ ở cỡ nhỏ
export { CHU }
export const NET = new Set(['✏', '🗑', '✂', '👁', '📥', '📤', '🖨', '🔍', '🔎', '🔄', '🔁'])
export const CHAM = { '🟢': '#2e7d4f', '🟡': '#d9a02a', '🟠': '#d2691e', '🔴': '#c0392b', '🔵': '#2f6690', '🟣': '#7b4a8a', '⚫': '#3f332d' }
export const bo = e => String(e || '').replace(/\uFE0F/g, '')
export const co = k => k in O || k in LOI
/** Kiểu nền cho một hình: hình lớn dùng tệp riêng cho nét, hình nhỏ dùng tờ chung */
export const kieu = (k, lon) => lon && LOI[k] ? { backgroundImage: `url(${LOI[k]})`, backgroundSize: '100% 100%' }
  : { backgroundImage: `url(${toChung})`, backgroundSize: `${TO.cot * 100}% ${TO.hang * 100}%`, backgroundPosition: `${O[k] % TO.cot / (TO.cot - 1) * 100}% ${Math.floor(O[k] / TO.cot) / (TO.hang - 1) * 100}%` }
