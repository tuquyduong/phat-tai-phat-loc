# Cắt tờ biểu tượng (nền trắng) thành từng hình nền trong. Chạy: python3 cat_hinh.py <thư mục ảnh> <thư mục ra>
import glob,sys,os,numpy as np
from PIL import Image
from scipy import ndimage as N
V,O=sys.argv[1:3]; os.makedirs(O,exist_ok=True)
g=lambda k:Image.open(glob.glob(f'{V}/*{k}*')[0]).convert('RGB')
TO=[('oxg9e5', 'ket xu chuong goi so dich kinh can gia hu vong day_chuyen may_in mai sao den'),
('z5yiif', 'tui_tien xe_day tui_do hoa_don len xuong cot li_xi vay ao giay tui_xach son kem qua hoa'),
('mpp40b', 'lau com hop_com sushi salad rau ha_cao banh_mi ga_quay tom trung banh_ngot banh_quy sinh_nhat dua_hau com_chao'),
('gyorju', 'ca_phe tra tra_sua cu_nuoc bia vang sua giot tao cam co_4_la thao_duoc sen chau_cay la da'),
('y0a5fm', 'taxi xe_may xe_dap buyt tau_hoa may_bay tau_thuy xe_tai xang do_xe duong ban_do va_li khach_san ve mo_to'),
('d36rmh', 'bien nui dia_cau chua cong benh_vien cua_hang nha_may mat_troi trang mua cau_vong lua lap_lanh nha_vuon cao_oc'),
('eajziw', 'ong_nghe tiem bang_dan rang kinh_mat ta nhiet_ke chap_tay trang_hat nen am_duong chay tim hai_tim yoga kinh_ram'),
('dqn24l', 'sach_mo but mu_tn laptop dien_thoai man_hinh dt_ban thu_muc hop_ho_so bang_kep phong_bi kinh_hv dung_cu banh_rang hop_do kep_giay'),
('rg28c1', 'sofa giuong choi do_giat xa_phong o_cam voi_sen tivi wifi co_le bua binh_cc chia_khoa o_khoa ghim ghe'),
('p6p4e2', 'nhac phim game bong cau_long ve_tranh may_anh micro phao_giay bong_bay no dong_ho cho meo ca ga'),
('sts9fn', 'em_be be_trai be_gai ga_con nam nu ong ba me_con bo_con gia_dinh me_be hai_nguoi canh_bao duoc loi_nhan'),
('66ogs3', 'keo dong_ho_cat huy_chuong hc_bac hc_dong thung_rac tai_ve tai_len doi co mat may_quay mat_chuoc bat_tay den_long set'),
('muqxhn', 'chuoi xoai ca_chua so_co_la quan tat mu ba_lo dh_tay gau bon_cau cua_so dau_chan can_cau dau_may leu')]
def cat(im,box,ten,ra=192):
    a=np.asarray(im.crop(box)).astype(float); mn=a.min(2); w=mn>244
    lab,n=N.label(w); vien=set(lab[0])|set(lab[-1])|set(lab[:,0])|set(lab[:,-1]); bg=np.isin(lab,list(vien-{0}))
    if n:
        ix=np.arange(1,n+1); sz=N.sum(w,lab,ix); tb=N.mean(mn,lab,ix); bg|=np.isin(lab,[i for i in ix if sz[i-1]>90 and tb[i-1]>251.5 and i not in vien])
    fg=N.median_filter(~bg,size=3); l2,n2=N.label(fg)
    if n2>1:
        q=N.sum(fg,l2,range(1,n2+1)); fg=np.isin(l2,[i+1 for i,s in enumerate(q) if s>max(max(q)*.0035,14)])
    al=N.gaussian_filter(N.binary_erosion(fg,iterations=1).astype(float),.75); A=np.clip(al,0,1)[...,None]
    c=np.clip(np.where(A>.02,(a-(1-A)*255)/np.maximum(A,.02),a),0,255)
    I=Image.fromarray(np.dstack([c,al*255]).astype('uint8'),'RGBA'); I=I.crop(I.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox())
    s=int(max(I.size)*1.04); K=Image.new('RGBA',(s,s),(0,0,0,0)); K.paste(I,((s-I.width)//2,(s-I.height)//2)); K=K.resize((ra,ra),Image.LANCZOS)
    K.save(f'{O}/{ten}.webp',quality=88,method=4); return I
for k,ds in TO:
    im=g(k)
    for i,t in enumerate(ds.split()):
        if t=='-': continue
        c,r=i%4,i//4; cat(im,(c*227+2,r*227+2,min((c+1)*227+2,905),min((r+1)*227-2,906)),t,160)
# Tờ chính chụp to gấp rưỡi (hai lượt cuộn), dùng cho hình lớn
LON='home expenses lab jewelry viec tqd tien bank the mi - o_to sach thuoc kim_cuong cap'.split(); A,B=g('cqzqlc'),g('cgskcx')
for i,t in enumerate(LON):
    if t=='-': continue
    c,r=i%4,i//4; im,q=(A,r) if r<3 else (B,r-1); L=302.75; box=(int(c*L)+3,int(q*L)+3,int((c+1)*L)-1,min(int((q+1)*L)-1,906)); cat(im,box,t,200)
    if len(sys.argv)>3 and i<9: import shutil; shutil.copy(f'{O}/{t}.webp',f'{sys.argv[3]}/loi/{t}.webp')
# Gộp thành tờ chung cho app: python3 cat_hinh.py <ảnh> <ra> <src/bieu>
if len(sys.argv)>3:
    import json,math
    k=sorted(os.path.basename(f)[:-5] for f in glob.glob(f'{O}/*.webp')); n=math.ceil(len(k)**.5); h=-(-len(k)//n); S=136; W=Image.new('RGBA',(n*S,h*S))
    for i,t in enumerate(k): W.paste(Image.open(f'{O}/{t}.webp').convert('RGBA').resize((S-6,S-6),Image.LANCZOS),(i%n*S+3,i//n*S+3))
    W.save(f'{sys.argv[3]}/to_chung.webp',quality=84,method=4); json.dump({'cot':n,'hang':h,'ten':k},open(f'{sys.argv[3]}/to_chung.json','w')); print(len(k),n,h)
