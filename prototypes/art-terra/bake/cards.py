# 強さを選ぶ札の絵：look.mjs で撮った4場面（c0 川を凍らせる / c1 海を凍らせる / c2 氷の壁を溶かす / c3 海の湯気で跳ぶ）を切り取る
from PIL import Image
S='/tmp/claude-0/-home-claude/b53860f0-90b1-5a66-a878-20d4bc47555b/scratchpad/'
for i,n in enumerate(['cold2','cold3','warm2','warm3']):
    Image.open(S+f'c{i}.png').convert('RGB').crop((240,110,1040,590)).resize((500,300),Image.LANCZOS).save(f'/home/claude/auto_web_game/game/art/ui/pow_{n}.webp',quality=84)
