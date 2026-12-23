"""ゲームで使う字だけを抜き出して game/fonts/ に置く。
使い方：npm pack @expo-google-fonts/zen-maru-gothic を展開した場所を渡す
  python3 tools/font.py <展開した package フォルダ>
文言を変えて新しい字が増えたら実行し直す（足りない字は npm test が教える）。
Zen Maru Gothic は SIL Open Font License 1.1（game/fonts/OFL.txt）。
"""
import glob, os, shutil, sys
from fontTools import subset

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
src = sys.argv[1]
chars = set(chr(c) for c in range(0x20, 0x7F))
for f in glob.glob(os.path.join(root, 'game/src/*.js')):
    chars |= set(open(f, encoding='utf-8').read())
chars = ''.join(sorted(c for c in chars if c >= ' '))
for weight, name in (('500', '500Medium/ZenMaruGothic_500Medium'), ('900', '900Black/ZenMaruGothic_900Black')):
    opt = subset.Options()
    opt.flavor = 'woff2'
    opt.layout_features = ['kern', 'palt', 'liga', 'tnum']
    font = subset.load_font(os.path.join(src, name + '.ttf'), opt)
    s = subset.Subsetter(opt)
    s.populate(text=chars)
    s.subset(font)
    out = os.path.join(root, f'game/fonts/zenmaru-{weight}.woff2')
    subset.save_font(font, out, opt)
    print(out, os.path.getsize(out))
open(os.path.join(root, 'game/fonts/chars.txt'), 'w', encoding='utf-8').write(chars)
shutil.copy(os.path.join(src, 'LICENSE_FONT'), os.path.join(root, 'game/fonts/OFL.txt'))
