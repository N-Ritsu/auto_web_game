"""焼いた題字に、生成り色の縁と影を足して、どんな庭の上でも読めるようにする。 python3 logo_edge.py <元.webp> <出力.webp> <縁の太さ> <木の明るさ>"""
import sys
import numpy as np
from PIL import Image,ImageFilter
src,out,w,k=sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4]);m=w*4
a=Image.open(src).convert('RGBA');A=np.asarray(a).astype('f4')
c=A[...,:3];solid=A[...,3]>=200;wood=(c[...,0]>c[...,2]*1.28)&(c[...,1]<c[...,0]*.86) # 木の色だけを明るく、黄みに寄せる
c=np.where(wood[...,None],255*np.clip(c/255*np.array([1.0,1.10,.92])*k,0,1)**.92,c)
sn=(c.max(-1)-c.min(-1)<34)&(c.max(-1)>120);c=np.where(sn[...,None],np.clip(c*1.20+np.array([2,6,12.]),0,255),c) # 雪は白く
# 元の影は落とし、字だけにする
lum=c.max(-1);al=np.where(lum<60,0,A[...,3]);al=np.asarray(Image.fromarray(al.astype('u1')).filter(ImageFilter.MedianFilter(5))).astype('f4')
W,H=a.width+m*2,a.height+m*2;L=Image.new('RGBA',(W,H));L.paste(Image.fromarray(np.dstack([c,al]).clip(0,255).astype('u1'),'RGBA'),(m,m));M=L.split()[3]
def grow(im,r): return im.filter(ImageFilter.GaussianBlur(r*.62)).point(lambda v:max(0,min(255,int((v-34)*5))))
e1=grow(M,w);e2=grow(M,w*1.45);O=Image.new('RGBA',(W,H))
sh=Image.new('L',(W,H));sh.paste(e2,(int(w*.5),int(w*1.1)));O.paste((24,20,18),(0,0),sh.filter(ImageFilter.GaussianBlur(w*.9)).point(lambda v:int(v*.62)))
for im,col in((e2,(96,56,34)),(e1,(255,247,226))): lay=Image.new('RGBA',(W,H),col+(0,));lay.putalpha(im);O.alpha_composite(lay)
O.alpha_composite(L);bb=O.getbbox();O=O.crop(bb);O.save(out,quality=92,method=6);print(O.size)
