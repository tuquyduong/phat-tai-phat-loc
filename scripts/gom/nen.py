from PIL import Image,ImageEnhance; import glob,os
for f in glob.glob('/home/claude/gom/ra/*.png'):
    n=os.path.basename(f)[:-4]; (lambda im:ImageEnhance.Brightness(im).enhance(1.07) if n.startswith('trang') else im)(Image.open(f).convert('RGB')).save(f'/home/claude/phat-tai-phat-loc/demo/dep/gom/{n}.webp',quality=88,method=5)
