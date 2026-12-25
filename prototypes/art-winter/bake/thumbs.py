"""庭を選ぶ画面の小さな絵と、雪の花の印"""
import os
from PIL import Image
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','game','art')
for i in range(1,10):
    for k,c in(('spring','s'),('winter','w')):
        f=f'{G}/levels/{i:02d}_{k}.webp'
        if not os.path.exists(f): continue
        a=Image.open(f).convert('RGBA');u=a.width/13.8;b=a.crop((int(.9*u),int(2.2*u),int(12.9*u),int(10.2*u)));q=Image.new('RGBA',b.size,(80,55,38,255));q.alpha_composite(b)
        w=q.width;h=int(w*4.6/6);x=q.resize((int(q.width*q.height/q.height),q.height));q=x.crop(((w-int(q.height*6/4.6))//2,0,(w+int(q.height*6/4.6))//2,q.height));q.convert('RGB').resize((264,202),3).save(f'{G}/levels/thumb{i:02d}{c}.webp',quality=82)
a=Image.open(f'{G}/sprites/flower_winter.webp');n=a.width//2;b=a.crop((n,0,a.width,a.height));b.crop(b.getbbox()).save(f'{G}/ui/snowflower.webp',quality=90)
