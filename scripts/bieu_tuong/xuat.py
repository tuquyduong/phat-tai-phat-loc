import json,subprocess,os
from playwright.sync_api import sync_playwright
G='/home/claude/phat-tai-phat-loc/src/bieu/'; T=json.load(open(G+'to_chung.json')); C=144
js=f'''const v=require("/home/claude/ic/ve.js"),m=require("/home/claude/ic/mau.js"),fs=require("fs"),T={json.dumps(T["ten"])};
fs.writeFileSync("/tmp/to.html",`<style>*{{margin:0;padding:0}}body{{width:{C*T['cot']}px}}div{{display:grid;grid-template-columns:repeat({T['cot']},{C}px)}}i{{width:{C}px;height:{C}px;display:grid;place-items:center}}svg{{width:{int(C*.9)}px;height:{int(C*.9)}px}}</style><div>${{T.map(t=>`<i>${{v(t,...m(t))}}</i>`).join("")}}</div>`);
for(const t of ["home","expenses","lab","jewelry","viec","tqd","tien","bank","the"]){{fs.writeFileSync("{G}loi/"+t+".svg",v(t,...m(t)).replace(/viewBox="0 0 256 256"/,'viewBox="-14 -14 284 284"'));fs.rmSync("{G}loi/"+t+".webp",{{force:true}});}}
for(const t of ["home","expenses","lab","jewelry","viec","tqd","tien","bank","the"])fs.writeFileSync("{G}loi/"+t+"-t.svg",v(t,"#fff","#ffe08a").replace(/viewBox="0 0 256 256"/,'viewBox="-14 -14 284 284"'));'''
subprocess.run(['node','-e',js],check=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);g=b.new_page(viewport={'width':C*T['cot'],'height':C*T['hang']});g.goto('file:///tmp/to.html');g.wait_for_timeout(500);g.screenshot(path='/tmp/to.png',omit_background=True);b.close()
from PIL import Image; im=Image.open('/tmp/to.png'); print(im.size,im.mode); im.save(G+'to_chung.webp',lossless=True,method=4); print(os.path.getsize(G+'to_chung.webp'))
