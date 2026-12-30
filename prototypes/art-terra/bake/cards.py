# 強さを選ぶ札の絵：look.mjs で撮った場面を切り取る（DS=2、計器は消す）
#   python3 cards.py <撮った場所>   c0：水の版で、東の川をせき止める　c2：水の版で、谷の口の古い氷を溶かす
import sys,os
from PIL import Image
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','game','art','ui')
for f,n,b in [('c0','cold2',(740,190,1360,562)),('c2','warm2',(690,365,1310,737))]:
    Image.open(f'{sys.argv[1]}/{f}.png').convert('RGB').crop([round(v*1.28) for v in b]).resize((500,300),Image.LANCZOS).save(f'{O}/pow_{n}.webp',quality=86)
