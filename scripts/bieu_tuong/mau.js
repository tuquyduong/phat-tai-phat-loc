// Màu từng hình: [màu chính, màu điểm]. Tên không có trong bảng thì dùng xanh trời.
const C = { do: ['#e5404a', '#ffc4b8'], cam: ['#f26a21', '#ffd98a'], vang: ['#f0a000', '#fff0a8'], la: ['#12a066', '#b9f0cd'], xanh: ['#1f86ea', '#b4e1ff'], tim: ['#7a55ee', '#dacfff'], hong: ['#ea3f83', '#ffc9dc'], ngoc: ['#0c9f9f', '#a6efe6'], nau: ['#a3602f', '#f6d3a4'] }
const N = {
  do: 'home tim hai_tim canh_bao chuong binh_cc ca_chua li_xi den_long tom ghim keo co may_quay dau_may mat_chuoc xuong thung_rac dich cong moto cua_hang',
  cam: 'mi lau cam lua rau ga_quay bua hop_do tui_xach ban_do banh_mi cho ga mo_to nen xe_day tqd xoai bong o_to xe_may gia hoa_don gau can_cau leu game',
  vang: 'xu tui_tien sao huy_chuong mat_troi den chuoi chia_khoa bia lap_lanh set ga_con taxi trung com_chao dong_ho_cat ket duong mu banh_rang',
  la: 'expenses tien thao_duoc la co_4_la chau_cay dua_hau tao salad duoc len xang lab_ nha_vuon nui cau_long ba_lo tra do_xe can ve',
  tim: 'the kim_cuong trang am_duong nhac phim kinh_mat sach cau_vong may_in ve_tranh vang chap_tay lab kinh_ram chua micro may_anh trang_hat meo so_ mu_tn bat_tay nam_',
  hong: 'jewelry day_chuyen vong mai hoa vay son qua sinh_nhat banh_ngot no nu ba em_be me_be me_con gia_dinh kem giay sen phao_giay bong_bay be_gai yoga bang_dan dau_chan kep_giay sushi',
  ngoc: 'viec ong_nghe tiem thuoc ta nhiet_ke kinh_hv bang_kep do_giat xa_phong o_cam co_le dung_cu tivi cot dong_ho dh_tay sach_mo chay bon_cau tau_hoa hop_ho_so tat hu but',
  nau: 'ca_phe so_co_la cap thu_muc sofa giuong ghe tra_sua goi banh_quy choi com hop_com ha_cao so' }
const T = {}; for (const [m, d] of Object.entries(N)) for (const t of d.split(' ')) T[t] = C[m]
module.exports = t => T[t] || C.xanh
