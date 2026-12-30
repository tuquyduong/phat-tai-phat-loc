const v=require('/home/claude/ic/ve.js'),fs=require('fs'),T=JSON.parse(fs.readFileSync('/home/claude/phat-tai-phat-loc/src/bieu/to_chung.json')),C=288;
const un=s=>s.replace(/#8b93a1|#a9683a/g,'#ff0000');
fs.writeFileSync('/tmp/mask.html',`<style>*{margin:0;padding:0}body{width:${C*T.cot}px;background:transparent}div{display:grid;grid-template-columns:repeat(${T.cot},${C}px)}i{width:${C}px;height:${C}px;display:grid;place-items:center}svg{width:${C*.84}px;height:${C*.84}px}</style><div>${T.ten.map(t=>`<i>${un(v(t,'#ff0000','#0000ff'))}</i>`).join('')}</div>`);
