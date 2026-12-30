"""画面の文字（Klee One、SIL OFL）を、使う字だけに絞る。文章を変えたら実行し直す： python3 fonts.py <klee-one の package フォルダ>"""
import sys,os,subprocess,glob
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','game');O=os.path.join(R,'art','fonts');os.makedirs(O,exist_ok=True)
t=''.join(open(f,encoding='utf8').read() for f in glob.glob(R+'/src/*.js')+[R+'/index.html']+glob.glob(R+'/../prototypes/art-terra/*.js')+glob.glob(R+'/art/terra/*.js')+glob.glob(R+'/next/**/*.html',recursive=True)+glob.glob(R+'/next/**/*.js',recursive=True)+glob.glob(R+'/../prototypes/play-*/*.js')+glob.glob(R+'/../*.md')+glob.glob(R+'/../board/*.md') # 決まりを書いた文書の字も入れ、文を少し変えただけで字体が混ざらないようにする
)
kana=''.join(chr(c) for c in range(0x3041,0x30ff))+'、。「」・ー〜！？（）　…0123456789'
extra='上下左右中外前後大小長短早遅春夏秋冬雪花草木川水氷橋門車道家庭旅人輪止流凍渡運開閉選次始終戻見置動回重待乗降急先手全部場所時間秒分目使作読音絵新古光風雨空山石岩谷茂枯咲摘取進押指離向岸旗送着完成記録設定言語'
for k,txt in(('japanese',t+kana+extra),('latin',''.join(chr(c) for c in range(32,383))+'’‘“”–—…')):
    p=f'/tmp/{k}.txt';open(p,'w').write(txt);src=glob.glob(f'{sys.argv[1]}/files/klee-one-{k}-600-normal.woff2')[0]
    subprocess.run(['pyftsubset',src,'--text-file='+p,'--flavor=woff2',f'--output-file={O}/klee-{k}.woff2'],check=True)
subprocess.run(['cp',sys.argv[1]+'/LICENSE',O+'/OFL.txt'])
