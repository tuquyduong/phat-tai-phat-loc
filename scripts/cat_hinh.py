# Cắt tờ biểu tượng (nền trắng) thành từng hình nền trong. Chạy: python3 cat_hinh.py <thư mục ảnh> <thư mục ra>
import glob,sys,os,numpy as np
from PIL import Image
from scipy import ndimage as N
V,O=sys.argv[1:3]; os.makedirs(O,exist_ok=True)
DO,VANG=(248,172,162),(252,221,150)   # hai màu chuẩn (bản 6: màu phấn; bản 5 là 206,24,46 và 241,198,108)
def deu_mau(im):
    # mỗi tờ vẽ lệch màu một chút → kéo đỏ và vàng về cùng một chuẩn
    L=np.asarray(im.convert('LAB')).astype(float); hsv=np.asarray(im.convert('HSV')).astype(float); h=hsv[...,0]*360/255; sa=hsv[...,1]/255
    d=np.where(h>180,h-360,h); wv=np.clip((d-14)/16,0,1)*(d<58)*np.clip((sa-.12)/.2,0,1); wr=(1-np.clip((d-14)/16,0,1))*(d>-40)*np.clip((sa-.25)/.3,0,1)
    kho=lambda rgb:np.asarray(Image.new('RGB',(1,1),rgb).convert('LAB')).astype(float)[0,0]
    for w,ch in ((wr,DO),(wv,VANG)):
        m=w>.95
        if m.sum()<500: continue
        # LAB của Pillow là số có dấu ở a, b
        X=L.copy(); X[...,1:]=(X[...,1:]+128)%256; k=kho(ch); k[1:]=(k[1:]+128)%256
        X+=w[...,None]*(k-np.median(X[m],axis=0)); X=np.clip(X,0,255); X[...,1:]=(X[...,1:]+128)%256; L=X
    return Image.fromarray(np.round(L).astype('uint8'),'LAB').convert('RGB')
def doi_do_vang(im):   # hoán đỏ và vàng cho vài hình (cơm, sữa, xoài phải sáng màu)
    L=np.asarray(im.convert('LAB')).astype(float); hsv=np.asarray(im.convert('HSV')).astype(float); h=hsv[...,0]*360/255; sa=hsv[...,1]/255; d=np.where(h>180,h-360,h)
    t=np.clip((d-14)/16,0,1); ke=np.clip((sa-.12)/.25,0,1)*(d<62)*(d>-40); L[...,1:]=(L[...,1:]+128)%256
    K=lambda c:(lambda k:np.array([k[0],(k[1]+128)%256,(k[2]+128)%256]))(np.asarray(Image.new('RGB',(1,1),c).convert('LAB')).astype(float)[0,0]); r,v=K(DO),K(VANG)
    L+=ke[...,None]*((1-t)[...,None]*(v-r)+t[...,None]*(r-v)); L=np.clip(L,0,255); L[...,1:]=(L[...,1:]+128)%256
    b=np.asarray(Image.fromarray(np.round(L).astype('uint8'),'LAB').convert('RGB')).copy(); a=np.asarray(im); n=a.min(2)>236; b[n]=a[n]; return Image.fromarray(b)
def goc(k): return Image.open(glob.glob(f'{V}/*{k}*')[0]).convert('RGB')
def g(k):
    im=Image.open(glob.glob(f'{V}/*{k}*')[0]).convert('RGB'); t=deu_mau(im); a=np.asarray(im); b=np.asarray(t).copy(); n=a.min(2)>236; b[n]=a[n]; return Image.fromarray(b)
TO=[('z4d4mn', 'ket xu chuong goi so dich kinh can gia hu vong day_chuyen may_in mai sao den'),
('kyyhle', 'tui_tien xe_day tui_do hoa_don len xuong cot li_xi vay ao giay tui_xach son kem qua hoa'),
('y8uvej', 'lau com hop_com sushi salad rau ha_cao banh_mi ga_quay tom trung banh_ngot banh_quy sinh_nhat dua_hau com_chao'),
('nv63qv', 'ca_phe tra tra_sua cu_nuoc bia vang sua giot tao cam co_4_la thao_duoc sen chau_cay la da'),
('i3vige', 'taxi xe_may xe_dap buyt tau_hoa may_bay tau_thuy xe_tai xang do_xe duong ban_do va_li khach_san ve mo_to'),
('gqqiyq', 'bien nui dia_cau chua cong benh_vien cua_hang nha_may mat_troi trang mua cau_vong lua lap_lanh nha_vuon cao_oc'),
('4ryi1c', 'ong_nghe tiem bang_dan rang kinh_mat ta nhiet_ke chap_tay trang_hat nen am_duong chay tim hai_tim yoga kinh_ram'),
('bf1lwu', 'sach_mo but mu_tn laptop dien_thoai man_hinh dt_ban thu_muc hop_ho_so bang_kep phong_bi kinh_hv dung_cu banh_rang hop_do kep_giay'),
('n6si0x', 'sofa giuong choi do_giat xa_phong o_cam voi_sen tivi wifi co_le bua binh_cc chia_khoa o_khoa ghim ghe'),
('p6n9dp', 'nhac phim game bong cau_long ve_tranh may_anh micro phao_giay bong_bay no dong_ho cho meo ca ga'),
('8s659j', 'em_be be_trai be_gai ga_con nam nu ong ba me_con bo_con gia_dinh me_be hai_nguoi canh_bao duoc loi_nhan'),
('zv8jt6', 'keo dong_ho_cat huy_chuong hc_bac hc_dong thung_rac tai_ve tai_len doi co mat may_quay mat_chuoc bat_tay den_long set'),
('7phxj8', 'chuoi xoai ca_chua so_co_la quan tat mu ba_lo dh_tay gau bon_cau cua_so dau_chan can_cau dau_may leu')]
def cat(im,box,ten,ra=192,vien_mem=0,bo_le=.0035,noi=None):
    a=np.asarray(im.crop(box)).astype(float); mn=a.min(2); w=mn>244
    lab,n=N.label(w); vien=set(lab[0])|set(lab[-1])|set(lab[:,0])|set(lab[:,-1]); bg=np.isin(lab,list(vien-{0}))
    if n:
        ix=np.arange(1,n+1); sz=N.sum(w,lab,ix); tb=N.mean(mn,lab,ix); bg|=np.isin(lab,[i for i in ix if sz[i-1]>90 and tb[i-1]>251.5 and i not in vien])
    fg=N.median_filter(~bg,size=3); l2,n2=N.label(fg)
    if n2>1:
        q=N.sum(fg,l2,range(1,n2+1)); fg=np.isin(l2,[i+1 for i,s in enumerate(q) if s>max(max(q)*bo_le,14)])
    if vien_mem: fg=N.gaussian_filter(fg.astype(float),2.2)>.56   # gọt mép răng cưa của hình đổi màu
    al=N.gaussian_filter(N.binary_erosion(fg,iterations=1).astype(float),.75); A=np.clip(al,0,1)[...,None]
    c=np.clip(np.where(A>.02,(a-(1-A)*255)/np.maximum(A,.02),a),0,255)
    if vien_mem:   # thêm viền mềm cùng tông cho hình hai mảng
        w=np.clip((vien_mem+1-N.distance_transform_edt(fg))/1.2,0,1)[...,None]; c=c*(1-w)+w*np.clip(c*[.86,.72,.72],0,255)
    I=Image.fromarray(np.dstack([c,al*255]).astype('uint8'),'RGBA'); I=I.crop(I.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox())
    s=int(max(I.size)*1.04); K=Image.new('RGBA',(s,s),(0,0,0,0)); K.paste(I,((s-I.width)//2,(s-I.height)//2)); K=K.resize((ra,ra),Image.LANCZOS)
    K.save(f'{noi or O}/{ten}.webp',quality=88,method=4); return I
for k,ds in TO:
    im=g(k)
    for i,t in enumerate(ds.split()):
        if t=='-': continue
        c,r=i%4,i//4; cat(doi_do_vang(im) if t in ('com','sua','xoai') else im,(c*227+2,r*227+2,min((c+1)*227+2,905),min((r+1)*227-2,906)),t,160,vien_mem=2.6)
# Tờ vẽ riêng kiểu màu phấn (đè lên hình đổi màu)
for i,t in enumerate('ket xu chuong goi so dich kinh can gia hu vong day_chuyen may_in mai sao den'.split()):
    c,r=i%4,i//4; cat(goc('671064'),(c*227+2,r*227+2,min((c+1)*227+2,905),min((r+1)*227-2,906)),t,160)
# 16 hình chính: ba kiểu để chọn (mem = màu phấn, cuoi = mặt cười, nuoc = màu nước)
LON='home expenses lab jewelry viec tqd tien bank the mi rau o_to sach thuoc kim_cuong cap'.split()
if len(sys.argv)>3:
    import shutil
    for kieu,x,y in (('mem','w4gaeq','pn8v3v'),('cuoi','r9cxv0','v986vp'),('nuoc','ty57so','7ym7sg')):
        A,B=goc(x),goc(y); D=sys.argv[3]+'/loi' if kieu=='mem' else sys.argv[4]+'/'+kieu; os.makedirs(D,exist_ok=True)
        for i,t in enumerate(LON):
            c,r=i%4,i//4; im,q=(A,r) if r<3 else (B,r-1); L=302.75; box=(int(c*L)+3,int(q*L)+3,int((c+1)*L)-1,min(int((q+1)*L)-1,906))
            cat(im,box,t,200,noi=D)
            if kieu=='mem': cat(im,box,t,160,bo_le=.06)
# Gộp thành tờ chung cho app: python3 cat_hinh.py <ảnh> <ra> <src/bieu>
if len(sys.argv)>3:
    import json,math
    k=sorted(os.path.basename(f)[:-5] for f in glob.glob(f'{O}/*.webp')); n=math.ceil(len(k)**.5); h=-(-len(k)//n); S=136; W=Image.new('RGBA',(n*S,h*S))
    for i,t in enumerate(k): W.paste(Image.open(f'{O}/{t}.webp').convert('RGBA').resize((S-6,S-6),Image.LANCZOS),(i%n*S+3,i//n*S+3))
    W.save(f'{sys.argv[3]}/to_chung.webp',quality=84,method=4); json.dump({'cot':n,'hang':h,'ten':k},open(f'{sys.argv[3]}/to_chung.json','w')); print(len(k),n,h)
