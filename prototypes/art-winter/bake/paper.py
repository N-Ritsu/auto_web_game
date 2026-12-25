"""案内と一覧の紙を描く（繊維・折り目・けば立った縁・焼けた色むらまで）。 python3 paper.py"""
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
import os, math
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','game','art','ui')
R=np.random.default_rng(7)
def noise(h,w,s,oct=4):
    o=np.zeros((h,w));a=1;t=0
    for k in range(oct):
        c=max(2,int(max(h,w)/s*2**k))
        im=Image.fromarray(R.random((c*h//max(h,w)+3,c*w//max(h,w)+3)).astype('f4')).resize((w,h),Image.BICUBIC);o+=a*np.asarray(im);t+=a;a*=.5
    return o/t-.5
def paper(name,w,h,m=26,folds=(),wash=None):
    W,H=w+m*2,h+m*2;yy,xx=np.mgrid[0:H,0:W].astype('f4')
    # けば立った縁
    d=np.minimum.reduce([xx-m+noise(H,W,60)*7+noise(H,W,9,2)*3.2,W-m-xx+noise(H,W,60)*7+noise(H,W,9,2)*3.2,yy-m+noise(H,W,60)*7+noise(H,W,9,2)*3.2,H-m-yy+noise(H,W,60)*7+noise(H,W,9,2)*3.2])
    a=np.clip(d/1.4+.5,0,1)
    base=np.array([247,237,214.]);c=np.ones((H,W,3))*base
    c+=noise(H,W,260)[...,None]*np.array([16,20,30.]);c+=noise(H,W,5,2)[...,None]*13;c+=(R.random((H,W))-.5)[...,None]*7
    c-=np.exp(-np.clip(d,0,None)/16)[...,None]*np.array([12,20,34.]);c+=np.exp(-np.clip(d-1,0,None)/1.8)[...,None]*14
    # 繊維
    fb=Image.new('L',(W*2,H*2),128);g=ImageDraw.Draw(fb)
    for i in range(W*H//520):
        x,y=R.random()*W*2,R.random()*H*2;t=R.random()*6.28;L=R.uniform(8,34);b=R.uniform(-.06,.06);p=[]
        for k in range(8): p.append((x,y));x+=math.cos(t)*L/8;y+=math.sin(t)*L/8;t+=b*4
        g.line(p,fill=int(128+R.choice([-1,1],p=[.6,.4])*R.uniform(12,50)),width=int(R.integers(1,3)))
    c+=(np.asarray(fb.resize((W,H),Image.LANCZOS)).astype('f4')-128)[...,None]*.42
    # 折り目：片側が明るく、片側が暗い
    for ax,t in folds:
        q=(xx-(m+w*t)+noise(H,W,120)*2) if ax=='x' else (yy-(m+h*t)+noise(H,W,120)*2)
        c+=(np.exp(-np.abs(q+1.6)/1.7)*11-np.exp(-np.abs(q-1.4)/1.9)*17)[...,None];c+=(np.exp(-np.abs(q)/38)*np.sign(-q)*4.0)[...,None]
    if wash: c=wash(c,xx-m,yy-m,w,h)
    # 影：近くは濃く、遠くは淡く。右下へ
    A=Image.fromarray((a*255).astype('u1'));sh=np.zeros((H,W))
    for ox,oy,bl,al in((2,2,1.5,.34),(6,9,8,.30)): sh=1-(1-sh)*(1-np.asarray(A.transform((W,H),Image.AFFINE,(1,0,-ox,0,1,-oy)).filter(ImageFilter.GaussianBlur(bl))).astype('f4')/255*al)
    al=a+(1-a)*sh;rgb=(np.clip(c,0,255)*a[...,None]+np.array([38,30,30.])*((1-a)*sh)[...,None])/np.maximum(al,1e-4)[...,None]
    im=Image.fromarray(np.dstack([rgb,al*255]).clip(0,255).astype('u1'),'RGBA');im.save(os.path.join(OUT,name+'.webp'),quality=88,method=6);print(name,im.size,os.path.getsize(os.path.join(OUT,name+'.webp')))
def album(c,x,y,w,h):
    """一覧の紙：四隅に、にじんだ水彩の若葉と桜"""
    lay=np.zeros(x.shape+(3,));al=np.zeros(x.shape);rg=np.random.default_rng(3)
    big=noise(*x.shape,90);fine=noise(*x.shape,14)
    def blot(cx,cy,rx,ry,t,col,s):
        nonlocal al,lay
        u=(x-cx)*math.cos(t)+(y-cy)*math.sin(t);v=-(x-cx)*math.sin(t)+(y-cy)*math.cos(t);d=np.sqrt((u/rx)**2+(v/ry)**2)+fine*.42+big*.18
        k=np.clip((1-d)/.10,0,1);e=np.exp(-np.abs(d-.94)/.05)*k;q=(k*(.42+big*.5+.10)+e*.34)*s;q=np.clip(q,0,.9);al=al+(1-al)*q;lay=lay*(1-q[...,None])+np.array(col,float)*q[...,None]
    def leafy(cx,cy,t,L,col): blot(cx+math.cos(t)*L*.55,cy+math.sin(t)*L*.55,L*.55,L*.20,t,col,1)
    def bloom(cx,cy,r):
        t0=rg.random()*6
        for k in range(5): t=t0+k*1.2566;blot(cx+math.cos(t)*r*.62,cy+math.sin(t)*r*.62,r*.55,r*.42,t,(228,120,150) if k%2 else (238,150,172),.85)
        blot(cx,cy,r*.22,r*.22,0,(196,88,60),1)
    for sx,sy in((1,0),(0,1)):
        ox=w*sx;oy=h*sy;dx=-1 if sx else 1;dy=-1 if sy else 1
        for k in range(11):
            t=k/10;px=ox+dx*(18+t*w*.17);py=oy+dy*(24+30*math.sin(t*2.6));a=math.atan2(dy*1.0*(1 if k%2 else -.4),dx*.9)
            leafy(px,py,a,w*.034*(1.15-t*.5),[(104,146,84),(132,164,92),(84,128,96)][k%3])
        for k,(u,v,r) in enumerate(((.03,.06,.022),(.085,.035,.017),(.045,.13,.015))): bloom(ox+dx*w*u,oy+dy*(h*v+14),w*r)
    q=al[...,None]*.80;return c*(1-q)+np.minimum(lay/np.maximum(al,1e-4)[...,None],255)*q
if __name__=='__main__':
    paper('paper',400,400,folds=(('y',.5),))
    paper('paper_wide',900,210,folds=(('x',.5),))
    paper('paper_album',1200,860,folds=(('x',.5),),wash=album)
