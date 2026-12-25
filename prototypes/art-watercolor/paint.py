"""手書き風の見本：同じ庭を、紙・水彩のにじみ・鉛筆の線で描き直す
 python3 paint.py 春.webp 冬.webp 出力.jpg"""
import sys,numpy as np,cv2
from scipy import ndimage as nd
from PIL import Image
S,W=[Image.open(f).convert('RGBA') for f in sys.argv[1:3]]
sz=(1380,int(1380*S.height/S.width));S,W=[np.asarray(i.resize(sz,3)).astype(np.float32)/255 for i in(S,W)]
H,Wd=S.shape[:2];rng=np.random.default_rng(3)
def noise(s,seed):
    r=np.random.default_rng(seed);a=np.zeros((H,Wd),np.float32);amp=1
    for k in range(5):
        c=max(2,s/2**k);a+=amp*cv2.resize(r.random((int(H/c)+3,int(Wd/c)+3)).astype(np.float32),(Wd,H),interpolation=cv2.INTER_CUBIC);amp*=.55
    return (a-a.min())/(a.max()-a.min())
paper=cv2.GaussianBlur(rng.random((H,Wd)).astype(np.float32),(0,0),1.1);paper=(paper-paper.mean())/paper.std()
fib=cv2.GaussianBlur(rng.random((H,Wd)).astype(np.float32),(0,0),3.2);paper+=.7*(fib-fib.mean())/fib.std()
yy,xx=np.mgrid[0:H,0:Wd].astype(np.float32)
def warp(a,amp,seed,s=26): return cv2.remap(a,xx+(noise(s,seed)-.5)*amp*2,yy+(noise(s,seed+1)-.5)*amp*2,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def paint(I,seed,lift):
    bg=np.array([.96,.93,.86],np.float32);rgb=I[...,:3]*I[...,3:]+bg*(1-I[...,3:]);u=(rgb*255).astype(np.uint8)
    f=u
    for _ in range(2): f=cv2.pyrMeanShiftFiltering(f,9,22)
    f=cv2.edgePreservingFilter(f,flags=1,sigma_s=18,sigma_r=.32).astype(np.float32)/255
    big=cv2.GaussianBlur(f,(0,0),9);c=f*.72+big*.28
    lum=c.mean(2,keepdims=True);c=lum+(c-lum)*1.30;c=1-(1-c)*lift   # 薄く溶いた絵の具
    c=warp(c,3.2,seed)
    # 塗りの縁に絵の具がたまる
    g=cv2.cvtColor((np.clip(c,0,1)*255).astype(np.uint8),cv2.COLOR_RGB2LAB).astype(np.float32);e=np.sqrt(sum((g[...,k]-cv2.GaussianBlur(g[...,k],(0,0),3.5))**2 for k in range(3)))/60
    pig=1+.55*np.clip(e,0,.6)+.62*(noise(120,seed+4)-.5)+.20*(noise(26,seed+6)-.5)+.075*paper
    c=np.clip(c,.02,1)**pig[...,None]
    # 鉛筆の線
    gg=cv2.GaussianBlur((warp(rgb,2.2,seed+9,40).mean(2)),(0,0),1.5);dog=cv2.GaussianBlur(gg,(0,0),1.2)-cv2.GaussianBlur(gg,(0,0),2.6)
    ln=np.clip(-dog*20-.10,0,1);big2=cv2.GaussianBlur(gg,(0,0),2.4)-cv2.GaussianBlur(gg,(0,0),6);ln=np.maximum(ln*.6,np.clip(-big2*13-.12,0,1))
    ln*=np.clip(.75+.45*paper*.5+.5*(noise(60,seed+12)-.3),0,1.1);c=c*(1-.70*ln[...,None])+np.array([.23,.18,.17])*.70*ln[...,None]
    return c
a=paint(S,1,.66);b=paint(W,31,.62)
cx,cy,r=Wd*.485,H*.52,H*.17;ang=np.arctan2(yy-cy,xx-cx);d=np.hypot(xx-cx,(yy-cy)/.8)+ (noise(18,77)-.5)*16+(noise(60,78)-.5)*14
m=np.clip((r-d)/3+.5,0,1)[...,None];halo=np.exp(-np.abs(r-d)/5)[...,None]
c=a*(1-m)+b*m;c=c+(np.array([.98,.98,.96])-c)*halo*.75;edge=np.exp(-((d-r-7)/1.6)**2)[...,None];c=c*(1-.45*edge*(.6+.4*noise(30,5)[...,None]))+np.array([.35,.52,.68])*.45*edge*(.6+.4*noise(30,5)[...,None])
al=np.clip((cv2.GaussianBlur(S[...,3],(0,0),2)-.2)*2,0,1)[...,None];pb=np.array([.955,.925,.855])*(1+.022*paper[...,None])
ed=np.minimum.reduce([xx,yy,Wd-xx,H-yy])[...,None];c=np.where(ed<44,pb,c*(1+.018*paper[...,None]))
cv=np.ones((776,1380,3),np.float32)*np.array([.955,.925,.855]);y0=(H-776)//2-20;cv=c[y0:y0+776]
Image.fromarray((np.clip(cv,0,1)*255).astype(np.uint8)).resize((1280,720),3).save(sys.argv[3],quality=88)
