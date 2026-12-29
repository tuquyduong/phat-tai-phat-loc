# Tách bông mai lớn: python3 cat_mai.py <ảnh nguồn> <tệp ra .webp>
import sys,numpy as np
from PIL import Image
from scipy import ndimage as N
a=np.asarray(Image.open(sys.argv[1]).convert('RGB').crop((700,330,1160,770))).astype(float)
bg=N.gaussian_filter(a.min(2),1.0)>232; lab,n=N.label(bg); edge=set(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]])-{0}; fg=N.binary_fill_holes(N.binary_opening(~np.isin(lab,list(edge)),iterations=2))
l,n=N.label(fg); q=N.sum(fg,l,range(1,n+1)); fg=N.gaussian_filter((l==1+int(np.argmax(q))).astype(float),3)>.5
al=np.clip(N.gaussian_filter(N.binary_erosion(fg,iterations=2).astype(float),1.1),0,1)
ins=N.binary_erosion(fg,iterations=5); ix=N.distance_transform_edt(~ins,return_distances=False,return_indices=True); c=np.where(ins[...,None],a,a[ix[0],ix[1]])
I=Image.fromarray(np.dstack([c,al*255]).astype('uint8'),'RGBA'); I=I.crop(I.getchannel('A').getbbox()); s=int(max(I.size)*1.04); K=Image.new('RGBA',(s,s)); K.paste(I,((s-I.width)//2,(s-I.height)//2)); K=K.resize((400,400),Image.LANCZOS)
b=np.asarray(K).astype(float).copy(); Y,X=np.mgrid[:400,:400]
for x,y in [(132,115),(270,114),(89,245),(310,245),(200,326)]:   # kẽ trắng giữa các cánh
    m=(np.hypot(X-x,Y-y)<10)&(b[...,:3].min(2)>205)&(np.ptp(b[...,:3],axis=2)<34); m=N.gaussian_filter(N.binary_dilation(m).astype(float),.9); b[...,3]*=1-np.clip(m*1.4,0,1)
Image.fromarray(b.astype('uint8'),'RGBA').save(sys.argv[2],quality=92)
