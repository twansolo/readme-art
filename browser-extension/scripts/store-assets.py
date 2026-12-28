"""Optional original marketing graphics; not screenshots. Requires Pillow."""
from pathlib import Path
import sys, zipfile
from PIL import Image, ImageDraw, ImageFont
ROOT=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'dist'/'store-assets'
out.mkdir(parents=True,exist_ok=True)
fontdir=Path('/usr/share/fonts/truetype/artifacts/dm-sans')
def font(size,bold=False):
    f=fontdir/('DMSans_700Bold.ttf' if bold else 'DMSans_400Regular.ttf')
    if not f.exists(): f=Path('/usr/share/fonts/truetype/dejavu')/('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')
    return ImageFont.truetype(str(f),size)
def tile(w,h,file):
    scale=2
    img=Image.new('RGB',(w*scale,h*scale),'#11151c');d=ImageDraw.Draw(img)
    def box(x,y,x2,y2,fill,r=0):
        d.rounded_rectangle(tuple(int(v*scale) for v in (x,y,x2,y2)),radius=int(r*scale),fill=fill)
    def txt(x,y,label,size,color,bold=False):
        d.text((int(x*scale),int(y*scale)),label,font=font(int(size*scale),bold),fill=color)
    if w==440:
        box(20,18,65,63,'#b2f5d1',12);txt(29,23,'A.',29,'#10251a',True)
        txt(80,22,'README.art',17,'#c3d2c9',True)
        txt(20,80,'ART Everywhere',30,'#edf2f7',True)
        txt(20,118,'Make developer profiles your canvas.',16,'#c3d2c9')
        x,y=20,171;dx=16
        for i in range(25):
            for j in range(5):
                colors=['#263b32','#355f46','#458b60','#77e4a4','#b2f5d1']
                idx=(i*i+j*7+i*j*3)%11
                box(x+i*dx,y+j*dx,x+i*dx+12,y+j*dx+12,colors[min(4,idx//3)],3)
    else:
        box(62,60,155,153,'#b2f5d1',24);txt(79,65,'A.',63,'#10251a',True)
        txt(178,77,'README.art',40,'#c3d2c9',True)
        txt(62,200,'ART Everywhere',72,'#edf2f7',True)
        txt(62,304,'Make developer profiles your canvas.',34,'#c3d2c9')
        txt(62,385,'GitHub  /  GitLab',26,'#b2f5d1',True)
        x,y=830,95;dx=34
        for i in range(15):
            for j in range(11):
                colors=['#263b32','#355f46','#458b60','#77e4a4','#b2f5d1']
                idx=(i*i+j*7+i*j*3)%13
                box(x+i*dx,y+j*dx,x+i*dx+26,y+j*dx+26,colors[min(4,idx//3)],5)
    img.resize((w,h),Image.Resampling.LANCZOS).save(out/file)
tile(440,280,'promotion-440x280.png')
tile(1400,560,'promotion-1400x560.png')
archives=list((ROOT/'dist').glob('art-everywhere-*-chromium.zip'))
if len(archives)==1:
    with zipfile.ZipFile(archives[0]) as z:(out/'store-icon-128.png').write_bytes(z.read('icons/icon-128.png'))
