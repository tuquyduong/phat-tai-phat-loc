# Vẽ nhành mai vàng (nét véc-tơ, tự vẽ) → mai.svg và mai_mo.svg (bản một màu làm hình chìm)
import math,random
random.seed(11)
def f(x): return f'{x:.1f}'.rstrip('0').rstrip('.')
def canh(r):   # một cánh mai tròn, mép hơi lượn
    return f'M0 0C{f(-.30*r)} {f(-.18*r)} {f(-.62*r)} {f(-.52*r)} {f(-.50*r)} {f(-.86*r)}C{f(-.42*r)} {f(-1.08*r)} {f(-.14*r)} {f(-1.10*r)} 0 {f(-1.05*r)}C{f(.14*r)} {f(-1.10*r)} {f(.42*r)} {f(-1.08*r)} {f(.50*r)} {f(-.86*r)}C{f(.62*r)} {f(-.52*r)} {f(.30*r)} {f(-.18*r)} 0 0Z'
def hoa(x,y,r,q,ep=1,xoay=0,mau=True):
    o=[f'<g transform="translate({f(x)} {f(y)}) rotate({f(xoay)}) scale(1 {ep}) rotate({q})">']
    for i in range(5):
        a=72*i
        o.append(f'<g transform="rotate({a})"><path d="{canh(r)}" fill="{"url(#c)" if mau else "currentColor"}" {"stroke=\'#8a5f14\' stroke-width=\'.5\' stroke-opacity=\'.55\'" if mau else ""}/>'+(f'<path d="M0 {f(-.25*r)}Q{f(.03*r)} {f(-.55*r)} 0 {f(-.82*r)}M{f(-.09*r)} {f(-.28*r)}Q{f(-.24*r)} {f(-.5*r)} {f(-.26*r)} {f(-.72*r)}M{f(.09*r)} {f(-.28*r)}Q{f(.24*r)} {f(-.5*r)} {f(.26*r)} {f(-.72*r)}" fill="none" stroke="#a87a22" stroke-width=".55" stroke-opacity=".5" stroke-linecap="round"/>' if mau else '')+'</g>')
    if mau:
        for i in range(12):
            a=math.radians(30*i+8); l=r*(.36+.10*(i%3))
            X,Y=math.cos(a)*l,math.sin(a)*l
            o.append(f'<path d="M0 0L{f(X)} {f(Y)}" stroke="#7d4f10" stroke-width=".6"/><circle cx="{f(X)}" cy="{f(Y)}" r="{f(max(.8,r*.05))}" fill="#fff1bf"/>')
        o.append(f'<circle r="{f(r*.11)}" fill="#8f5d14"/>')
    o.append('</g>'); return ''.join(o)
def nu(x,y,r,q,mau=True):
    c='url(#n)' if mau else 'currentColor'
    return f'<g transform="translate({f(x)} {f(y)}) rotate({q})"><path d="M0 0C{f(-r)} {f(-.5*r)} {f(-.85*r)} {f(-1.9*r)} 0 {f(-2.3*r)}C{f(.85*r)} {f(-1.9*r)} {f(r)} {f(-.5*r)} 0 0Z" fill="{c}"/>'+(f'<path d="M0 {f(-.1*r)}C{f(-.75*r)} {f(-.35*r)} {f(-.7*r)} {f(-.9*r)} {f(-.45*r)} {f(-1.2*r)}L0 {f(-.7*r)}L{f(.45*r)} {f(-1.2*r)}C{f(.7*r)} {f(-.9*r)} {f(.75*r)} {f(-.35*r)} 0 {f(-.1*r)}Z" fill="#6f7f3a"/>' if mau else '')+'</g>'
def nhanh(pts,w0,w1):  # nhánh thon dần: nối nhiều đoạn
    import itertools
    P=[]; n=14
    for i in range(len(pts)-1):
        p0=pts[max(i-1,0)];p1=pts[i];p2=pts[i+1];p3=pts[min(i+2,len(pts)-1)]
        for k in range(n):
            t=k/n; P.append(tuple(.5*((2*p1[d])+(-p0[d]+p2[d])*t+(2*p0[d]-5*p1[d]+4*p2[d]-p3[d])*t*t+(-p0[d]+3*p1[d]-3*p2[d]+p3[d])*t**3) for d in (0,1)))
    P.append(pts[-1]); L=[];R=[]
    for i,(x,y) in enumerate(P):
        a=P[max(i-1,0)];b=P[min(i+1,len(P)-1)]; dx,dy=b[0]-a[0],b[1]-a[1]; m=math.hypot(dx,dy) or 1
        w=(w0+(w1-w0)*i/(len(P)-1))/2*(1+.10*math.sin(i*1.7)); L.append((x-dy/m*w,y+dx/m*w)); R.append((x+dy/m*w,y-dx/m*w))
    return 'M'+'L'.join(f'{f(x)} {f(y)}' for x,y in L+R[::-1])+'Z'
B=[([(415,28),(372,50),(330,58),(292,84),(252,92),(214,116)],7,1.4),([(352,54),(334,30),(306,20),(280,6)],3.6,1),([(296,82),(286,112),(262,134),(250,160)],3.2,.9),([(388,42),(380,84),(356,112),(344,146)],3.8,1),([(258,91),(240,74),(220,70)],2,.8),([(362,104),(382,126),(388,150)],2,.8)]
H=[(330,56,27,10,.95,-8),(286,86,22,40,.9,14),(372,92,24,22,.92,10),(304,22,17,5,.8,-24),(266,130,17,28,.85,20),(392,26,20,50,.85,0),(346,140,15,12,.8,12)]
N=[(214,116,5.4,-125),(250,160,4.6,-160),(280,6,4.4,-60),(220,70,4.6,-95),(388,150,4.8,165),(240,97,4,-160),(322,33,3.6,20),(274,112,3.6,-80),(358,116,3.8,-120)]
def ra(mau):
    o=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="180 -14 220 190">']
    if mau: o.append('<defs><radialGradient id="c" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="28"><stop offset="0" stop-color="#b57a1a"/><stop offset=".38" stop-color="#e3b144"/><stop offset=".78" stop-color="#f8dc86"/><stop offset="1" stop-color="#fdeeb8"/></radialGradient><linearGradient id="n" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c98f27"/><stop offset="1" stop-color="#fbe7a0"/></linearGradient><linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9ae55"/><stop offset="1" stop-color="#8d6320"/></linearGradient></defs>')
    for p,a,b in B: o.append(f'<path d="{nhanh(p,a,b)}" fill="{"url(#g)" if mau else "currentColor"}"/>')
    for n in N: o.append(nu(*n,mau=mau))
    for h in sorted(H,key=lambda h:h[2]): o.append(hoa(*h,mau=mau))
    o.append('</svg>'); return ''.join(o)
open('mai.svg','w').write(ra(True))
