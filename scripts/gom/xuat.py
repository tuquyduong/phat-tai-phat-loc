from icon import *
import subprocess, os
G='/home/claude/phat-tai-phat-loc/src/bieu/'; R='/home/claude/phat-tai-phat-loc/demo/dep/gom/'; os.makedirs(R,exist_ok=True)
ten={}


j=subprocess.run(['node','-e',f'const m=require("/home/claude/ic/mau.js"),K={{"#e5404a":"do","#ea3f83":"do","#f26a21":"vang","#f0a000":"vang","#a3602f":"vang","#12a066":"luc","#0c9f9f":"luc","#1f86ea":"lam","#7a55ee":"lam"}};console.log(JSON.stringify(Object.fromEntries({json.dumps(T["ten"])}.map(t=>[t,K[m(t)[0]]]))))'],capture_output=True,text=True); M=json.loads(j.stdout); M['hc_bac']='trang'; M['hc_dong']='do'
im=Image.open('/tmp/mask.png'); S=144; to=Image.new('RGBA',(S*T['cot'],S*T['hang']))
LON='home expenses lab jewelry viec tqd tien bank the'.split()
for i,t in enumerate(T['ten']):
    c,r=i%T['cot'],i//T['cot']; g=ghep(*bieu(*tach(im.crop((c*C,r*C,c*C+C,r*C+C))),M[t])); to.paste(g.resize((S,S),Image.LANCZOS),(c*S,r*S))
    if t in LON:
        g.resize((192,192),Image.LANCZOS).save(f'{R}../../../src/bieu/loi/{t}.webp',quality=92,method=5)
to.save(G+'to_chung.webp',quality=90,method=5); print(os.path.getsize(G+'to_chung.webp'),{k:sum(v==k for v in M.values()) for k in MEN})
# ô gốm tráng men, hình nổi bằng sứ trắng
def o(t,m,n=288):
    y,x=np.mgrid[0:n,0:n]; q=74; a=n/2-20; dx,dy=np.maximum(abs(x-n/2)-a+q,0),np.maximum(abs(y-n/2)-a+q,0); o=np.clip(q-np.hypot(dx,dy)+.5,0,1)
    k=T['ten'].index(t); c,r=k%T['cot'],k//T['cot']; ma,mg,mw=[N.zoom(v,.60,order=1) for v in tach(im.crop((c*C,r*C,c*C+C,r*C+C)))]; p=(n-ma.shape[0])//2
    d=lambda v:np.pad(v,((p,n-p-v.shape[0]),(p,n-p-v.shape[1]))); ma,mg,mw=d(ma),d(mg),d(mw); hinh=np.clip(ma,0,1)
    s1,d1,_=map(hx,MEN[m]); D=N.distance_transform_edt(o>.5); tt=np.sqrt(np.clip(D/26,0,1))[...,None]; A=d1*(1-tt)+s1*tt
    kim=hx('#f7c94f' if m!='vang' else '#c8323a'); w=N.gaussian_filter(hinh,.7)[...,None]; g=np.clip(mg,0,1)[...,None]; A=A*(1-g)+kim*g; A=A*(1-w)+hx('#fdfeff')*w
    cao=N.gaussian_filter(phong(o,1.0)*.9+phong(hinh,.42)+phong(np.clip(mg,0,1),.12),.8); ao=1-.5*np.clip(N.gaussian_filter(np.roll(hinh,5,0),6)-.05,0,1)[...,None]*(1-w)
    return ghep(men(cao,A*ao,o),o)
for t,m in (('jewelry','do'),('expenses','luc'),('lab','lam'),('tqd','vang'),('viec','lam')): o(t,m).resize((192,192),Image.LANCZOS).save(f'{R}o_{t}.webp',quality=92,method=5)
# bông mai gốm cho màn mở
import re
svg=open('/home/claude/phat-tai-phat-loc/demo/dep/canh/bong_a.svg').read()
P="M0 0C-7.6-3.6-9.4-13-4.4-17.2-2.6-18.8-.9-18.2 0-16.6.9-18.2 2.6-18.8 4.4-17.2 9.4-13 7.6-3.6 0 0z"
nh=''.join(f'<circle cx="{6.4*np.cos(a):.2f}" cy="{6.4*np.sin(a):.2f}" r="1.05" fill="#0000ff"/>' for a in np.arange(10)*2*np.pi/10)
open('/tmp/b.html','w').write(f'<style>*{{margin:0}}</style><svg width="576" height="576" viewBox="-22 -21 44 44">'+''.join(f'<path transform="rotate({i*72})" d="{P}" fill="#ff0000" stroke="transparent"/>' for i in range(5))+f'<circle r="3.6" fill="#0000ff"/>{nh}</svg>')
chup('/tmp/b.html','/tmp/b.png',576,576); a=tach(Image.open('/tmp/b.png'))
for m in ('do','vang'):
    g=ghep(*bieu(*a,m)); g.resize((360,360),Image.LANCZOS).save(f'{R}mai_{m}.webp',quality=92,method=5)
W=Image.new('RGB',(1200,220),'#f6faff')
for i,f in enumerate(['o_jewelry','o_expenses','o_lab','o_tqd','o_viec','mai_do','mai_vang']): g=Image.open(f'{R}{f}.webp').resize((150,150)); W.paste(g,(i*165+10,30),g)
W.save('/tmp/o.png'); to2=to.resize((1080,1080)); X=Image.new('RGB',(1080,1080),'#fff'); X.paste(to2,(0,0),to2); X.save('/tmp/to.png')
