import numpy as np, json, subprocess, sys
from scipy import ndimage as N
from PIL import Image
from playwright.sync_api import sync_playwright
T=json.load(open('/home/claude/phat-tai-phat-loc/src/bieu/to_chung.json')); C=288
def chup(f,o,w,h):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);g=b.new_page(viewport={'width':w,'height':h});g.goto('file://'+f);g.wait_for_timeout(600);g.screenshot(path=o,omit_background=True);b.close()
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
# men: [sáng, đậm (chỗ đọng), men điểm]
MEN={'do':('#ea3540','#86091c','#ffe7c9'),'vang':('#fbb51e','#a65a02','#fff6df'),'luc':('#12a97f','#04503d','#f3fff4'),'lam':('#2166e0','#082a7c','#eaf5ff'),'trang':('#f4f8fc','#a9c3dc','#f0c04a')}
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def hop(rx,ry,cx,cy,w,h,m=.10): return ss(-w-m,-w+m,rx-cx)*ss(-w-m,-w+m,cx-rx)*ss(-h-m,-h+m,ry-cy)*ss(-h-m,-h+m,cy-ry)
def men(cao,alb,al,k=1.0):
    gy,gx=np.gradient(cao); nx,ny,nz=-gx*k,gy*k,np.ones_like(cao); L=np.sqrt(nx*nx+ny*ny+1); nx/=L;ny/=L;nz/=L
    rx,ry,rz=2*nz*nx,2*nz*ny,2*nz*nz-1
    moi=.05+.34*ss(.05,1,ry)                                         # trời
    moi+=9.0*hop(rx,ry,-.40,.56,.15,.13,.05)+2.4*hop(rx,ry,.60,-.42,.05,.20,.06)+1.6*ss(.80,.98,ry)
    F=.05+.95*(1-nz)**5; d=.50+.70*np.clip(nx*-.48+ny*.62+nz*.62,0,1)
    c=alb*d[...,None]; g=c.mean(-1,keepdims=True); c=g+(c-g)*1.12
    return np.clip(c+(F*moi)[...,None]*np.array([1,.99,.97]),0,1)
def phong(m,to=1.):
    """phồng như men phủ: gờ bo tròn + bụng cong đều cả mảng"""
    b=(m>.5).astype(float); h=np.zeros_like(b)
    for sg,w in ((5,5),(11,8),(22,13),(38,17)): h+=w*np.clip(N.gaussian_filter(b,sg)*2-1,0,1)**.8
    d=N.distance_transform_edt(b>0); return N.gaussian_filter((np.sqrt(np.clip(1-(1-np.clip(d/11,0,1))**2,0,1))*7.5+h)*b,1.7)*to
def bieu(ma,mg,mw,m):
    """ma: mảng chính, mg: mảng điểm, mw: mảng trắng (0..1)"""
    s1,d1,p1=map(hx,MEN[m]); al=np.clip(ma+mg+mw,0,1); w=N.gaussian_filter(ma,.7); diem=np.clip(mg+mw,0,1)
    ha,hg=phong(ma),phong(np.clip(N.gaussian_filter(diem,.5),0,1),.55); cao=N.gaussian_filter(np.maximum(ha,hg),.9)
    d=N.distance_transform_edt(ma>.5); t=np.sqrt(np.clip(d/11,0,1))[...,None]; A=d1*(1-t)+s1*t
    P=p1*np.ones_like(A); W=np.ones_like(A)*hx('#fbfdff'); alb=A*w[...,None]+(1-w[...,None])*(W*mw[...,None]+P*(1-mw[...,None]))
    # bóng tiếp xúc quanh mảng nổi đổ xuống mảng điểm
    ao=1-.45*np.clip(N.gaussian_filter(ma,5)-.12,0,1)*(1-w); return men(cao,alb*ao[...,None],al),al
def tach(im):
    a=np.asarray(im).astype(float)/255; al=a[...,3]; r,g,b=[a[...,i] for i in range(3)]
    mw=np.minimum(np.minimum(r,g),b)*al; return np.clip(r*al-mw,0,1),np.clip(b*al-mw,0,1),mw
def bong(al,s=6,dy=7,o=.26): b=N.gaussian_filter(al,s); return np.roll(b,dy,0)*o
def ghep(rgb,al,mau=(.18,.10,.08)):
    sh=bong(al); A=al+sh*(1-al); c=(rgb*al[...,None]+np.array(mau)*(sh*(1-al))[...,None])/np.maximum(A,1e-4)[...,None]; return Image.fromarray((np.dstack([c,A])*255+.5).clip(0,255).astype('uint8'))
