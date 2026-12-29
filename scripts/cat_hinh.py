# Cắt tờ biểu tượng (nền trắng) thành từng hình nền trong. Chạy: python3 cat_hinh.py <thư mục ảnh> <thư mục ra>
import glob,sys,os,numpy as np
from PIL import Image
from scipy import ndimage as N
V,O=sys.argv[1:3]; os.makedirs(O,exist_ok=True)
g=lambda k:Image.open(glob.glob(f'{V}/*{k}*')[0]).convert('RGB')
TO=[('4pszle','tui_tien xe_day tui_do hoa_don len xuong cot li_xi vay ao giay tui_xach son kem qua kim_cuong'),
('9h7ot6','mi lau com hop_com sushi salad rau ha_cao banh_mi ga_quay tom trung banh_ngot banh_quy sinh_nhat dua_hau'),
('2325jj','ca_phe tra tra_sua cu_nuoc bia vang sua giot tao cam co_4_la thao_duoc sen mai chau_cay la'),
('8rcgel','o_to taxi xe_may xe_dap buyt tau_hoa may_bay tau_thuy xe_tai xang do_xe duong ban_do va_li khach_san ve'),
('fzd0me','bien nui dia_cau chua cong benh_vien cua_hang nha_may mat_troi trang mua cau_vong sao lua lap_lanh nha_vuon'),
('f2xhf2','thuoc ong_nghe tiem bang_dan rang kinh_mat ta nhiet_ke chap_tay trang_hat nen am_duong - chay tim hai_tim'),
('z8shzr','sach sach_mo but mu_tn laptop dien_thoai man_hinh dt_ban thu_muc hop_ho_so bang_kep phong_bi cap kinh_hv dung_cu banh_rang'),
('hbguzz','sofa giuong choi do_giat xa_phong o_cam voi_sen tivi wifi co_le bua binh_cc chia_khoa o_khoa den ghim'),
('ly5151','nhac phim game bong cau_long ve_tranh may_anh micro phao_giay bong_bay no dong_ho cho meo ca ga'),
('0xgosw','em_be be_trai be_gai ga_con nam nu ong ba me_con bo_con gia_dinh me_be canh_bao duoc loi_nhan keo'),
('e0qyfe','yoga hai_nguoi dong_ho_cat huy_chuong thung_rac tai_ve tai_len doi co mat khien kho_dl hu vong day_chuyen may_in'),
('sscp7k','gau hoa bon_cau ghe cua_so dau_chan can_cau mo_to dau_may leu may_quay mat_chuoc cao_oc hop_do kep_giay com_chao'),
('2ldyoa','set chuoi xoai ca_chua so_co_la da quan tat mu ba_lo dh_tay kinh_ram hc_bac hc_dong bat_tay den_long')]
def cat(im,box,ten,ra=192):
    a=np.asarray(im.crop(box)).astype(float); mn=a.min(2); w=mn>244
    lab,n=N.label(w); vien=set(lab[0])|set(lab[-1])|set(lab[:,0])|set(lab[:,-1]); bg=np.isin(lab,list(vien-{0}))
    sz=N.sum(w,lab,range(1,n+1)) if n else []
    for i,s in enumerate(sz):
        if s>90 and not bg[lab==i+1].any() and mn[lab==i+1].mean()>250.5: bg|=lab==i+1
    fg=N.median_filter(~bg,size=3); l2,n2=N.label(fg)
    if n2>1:
        q=N.sum(fg,l2,range(1,n2+1)); fg=np.isin(l2,[i+1 for i,s in enumerate(q) if s>max(max(q)*.0035,14)])
    al=N.gaussian_filter(N.binary_erosion(fg,iterations=1).astype(float),.75); A=np.clip(al,0,1)[...,None]
    c=np.clip(np.where(A>.02,(a-(1-A)*255)/np.maximum(A,.02),a),0,255)
    I=Image.fromarray(np.dstack([c,al*255]).astype('uint8'),'RGBA'); I=I.crop(I.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox())
    s=int(max(I.size)*1.04); K=Image.new('RGBA',(s,s),(0,0,0,0)); K.paste(I,((s-I.width)//2,(s-I.height)//2)); K=K.resize((ra,ra),Image.LANCZOS)
    K.save(f'{O}/{ten}.webp',quality=88,method=6); return I
for k,ds in TO:
    im=g(k)
    for i,t in enumerate(ds.split()):
        if t=='-': continue
        c,r=i%4,i//4; cat(im,(c*227+2,r*227+2,min((c+1)*227+2,905),min((r+1)*227-2,906)),t,160)
for a,b,ds in [('sxx42h','vgh2q2','home expenses lab jewelry viec tqd xu the bank'),('hxn21x','v0i1mc','ket tien chuong goi so dich kinh can gia')]:
    A,B=g(a),g(b); X=[0,404,790,1185]
    for i,t in enumerate(ds.split()):
        c,r=i%3,i//3; im,(y0,y1)=(A,(50,420)) if r==0 else (B,(112,480)) if r==1 else (B,(500,865)); cat(im,(X[c]+20,y0,X[c+1]+15 if c<2 else 1185,y1),t,232)
# Gộp thành tờ chung cho app: python3 cat_hinh.py <ảnh> <ra> <src/bieu>
if len(sys.argv)>3:
    import json,math
    k=sorted(os.path.basename(f)[:-5] for f in glob.glob(f'{O}/*.webp')); n=math.ceil(len(k)**.5); h=-(-len(k)//n); S=128; W=Image.new('RGBA',(n*S,h*S))
    for i,t in enumerate(k): W.paste(Image.open(f'{O}/{t}.webp').convert('RGBA').resize((S-6,S-6),Image.LANCZOS),(i%n*S+3,i//n*S+3))
    W.save(f'{sys.argv[3]}/to_chung.webp',quality=84,method=6); json.dump({'cot':n,'hang':h,'ten':k},open(f'{sys.argv[3]}/to_chung.json','w')); print(len(k),n,h)
