"""Nền men trơn: chỉ màu men bóng, không đồ vật. python3 nen_men.py"""
import numpy as np; from PIL import Image
from scipy import ndimage as N
R='/home/claude/phat-tai-phat-loc/src/giao_dien/gom/'
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)]); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# [sáng, chính, đọng]
M={'trang':('#ffffff','#eaf2fb','#bfd3ea'),'lam':('#3f82ee','#1f5bcb','#113f9c'),'luc':('#1fb48c','#0b8566','#05604a'),'do':('#ee4652','#cc2231','#971220'),'vang':('#ffd560','#f7bb30','#e39a12')}
def ve(m,kieu,w,h):
    s,c,d=map(hx,M[m]); y,x=np.mgrid[0:h,0:w].astype(float); u,v=x/w,y/h; a=w/h
    # mặt men gợn rất nhẹ
    z=.55*np.sin(2.1*u*a+1.7*v+.6+.8*np.sin(1.6*v+u))+.35*np.sin(3.4*v-1.9*u*a+1.2)
    gy,gx=np.gradient(z*min(w,h)*.10); 
    t=np.clip(.30+.75*(u*.45+v*.55)+.22*z,0,1); A=np.where((t<.5)[...,None],s+(c-s)*ss(0,.5,t)[...,None],c+(d-c)*ss(.5,1.05,t)[...,None])
    # bóng gương: vệt sáng mềm uốn theo mặt men
    if kieu=='mo': e=(v-.10-.10*np.sin(2.2*u+.4))/.055; b=np.exp(-e*e)*ss(.05,.55,u)*.30+np.exp(-((v-.93-.05*np.sin(3*u))/.03)**2)*.14*ss(1,.3,u)
    else: e=(v-.16-.22*(u-1)**2-.05*np.sin(4*u))/.07; b=np.exp(-e*e)*ss(.45,.95,u)*.42+np.exp(-((v-.80+.25*(u-.6))/.05)**2)*.12*ss(.35,.8,u)
    b=N.gaussian_filter(b,3)*(1 if m!='trang' else 2); A=A+(1-A)*b[...,None]
    A+=np.random.default_rng(3).normal(0,.0035,(h,w,1)); return Image.fromarray((A.clip(0,1)*255+.5).astype('uint8'))
for m in ('do',):  # app chỉ dùng men đỏ; bốn màu kia để dành
    for k,w,h in(('dau',936,600),('the',860,500),('mo',624,1350)): ve(m,k,w,h).save(f'{R}{m}_{k}.webp',quality=90,method=5)
