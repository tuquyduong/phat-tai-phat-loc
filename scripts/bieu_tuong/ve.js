const fs=require('fs'),L=d=>JSON.parse(fs.readFileSync(`/home/claude/ic/node_modules/@iconify-json/${d}/icons.json`));
const D={ip:L('icon-park-solid'),fa:L('fa7-solid'),su:L('streamline-ultimate'),so:L('solar'),ph:L('ph')},B=require('./bang.js');
const get=(J,n)=>{const a=J.aliases?.[n],i=J.icons[n]||(a&&J.icons[a.parent]);return i&&{b:i.body,w:i.width||J.width||16,h:i.height||J.height||16}};
const c=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`,p=(d,f)=>`<path d="${d}" fill="${f}"/>`,s=(d,w,f)=>`<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,r=(x,y,w,h,q,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}"/>`;
const hat=(n,R0,q,A,G,cy=128)=>[...Array(n)].map((_,i)=>{const t=i/n*2*Math.PI-Math.PI/2;return c((128+R0*Math.cos(t)).toFixed(1),(cy+R0*Math.sin(t)).toFixed(1),q,i%3?A:G)}).join('');
const X=(A,G)=>({
vong:hat(12,80,19,A,G),
trang_hat:hat(12,70,16,A,G,108)+s('M128 186v18',10,A)+p('M116 200h24l8 40h-40z',G),
day_chuyen:s('M48 32c0 74 34 112 80 128 46-16 80-54 80-128',16,A)+p('M128 150l32 36-32 46-32-46z',G)+c(128,150,12,A),
jewelry:`<circle cx="128" cy="162" r="58" fill="none" stroke="${A}" stroke-width="22"/>`+p('M96 24h64l26 30-58 58-58-58z',G)+p('M96 24h64l26 30H70z',A),
li_xi:r(60,24,136,208,18,A)+p('M60 42a18 18 0 0 1 18-18h100a18 18 0 0 1 18 18v26c-20 24-44 34-68 34s-48-10-68-34z',G)+c(128,104,22,A)+c(128,104,11,G),
hop_com:r(24,48,208,160,24,A)+r(44,68,76,56,10,G)+r(44,136,76,52,10,'#fff')+r(132,68,80,120,10,'#fff')+c(172,128,22,A)+c(172,128,9,G),
tra_sua:s('M140 24l-10 50',14,G)+r(56,60,144,24,12,A)+p('M66 96h124l-14 122a16 16 0 0 1-16 14H96a16 16 0 0 1-16-14z',A)+[[100,196],[128,206],[156,196],[114,172],[142,172]].map(([x,y])=>c(x,y,10,G)).join(''),
ha_cao:p('M20 160c0-56 48-96 108-96s108 40 108 96c0 18-12 28-28 28H48c-16 0-28-10-28-28z',A)+s('M76 104l12 34M128 90v38M180 104l-12 34',12,G),
nu:p('M128 20c-46 0-72 34-72 76v64h144V96c0-42-26-76-72-76z',A)+c(128,96,42,G)+p('M32 232c6-50 44-76 96-76s90 26 96 76z',A),
so_co_la:r(56,24,144,208,16,A)+[[74,44],[134,44],[74,96],[134,96]].map(([x,y])=>r(x,y,48,40,6,G)).join('')+p('M48 152l22-12 20 12 20-12 20 12 20-12 20 12 18-12 20 12v68a12 12 0 0 1-12 12H60a12 12 0 0 1-12-12z',A),
xoai:p('M172 44c42 14 56 66 34 116-22 48-78 78-126 62-40-14-52-54-32-92 24-46 78-104 124-86z',A)+p('M168 48c4-22 24-32 48-26-4 22-22 34-48 26z',G)+s('M178 86c14 18 14 44 2 68',12,G),
nen:p('M128 16c22 26 32 42 32 58a32 32 0 0 1-64 0c0-16 10-32 32-58z',G)+r(88,116,80,116,12,A)+s('M112 116v34',12,G),
hai_tim:p('M96 196C40 158 20 128 20 98c0-26 18-44 40-44 16 0 28 8 36 22 8-14 20-22 36-22 22 0 40 18 40 44 0 30-20 60-76 98z',A)+p('M184 224c-34-24-48-44-48-64 0-16 12-28 26-28 10 0 18 6 22 14 4-8 12-14 22-14 14 0 26 12 26 28 0 20-14 40-48 64z',G),
no:p('M116 112C84 70 48 56 28 68c-14 10-14 88 0 98 20 12 56-6 88-38z',A)+p('M140 112c32-42 68-56 88-44 14 10 14 88 0 98-20 12-56-6-88-38z',A)+p('M112 136l-34 84 30-10 16 22 8-88zM144 136l34 84-30-10-16 22-8-88z',A)+r(104,92,48,56,16,G),
may_quay:r(28,40,168,184,20,A)+r(48,76,128,64,8,'#fff')+[72,112,152].map(x=>c(x,108,13,G)).join('')+r(72,168,80,24,8,G)+s('M196 140h20V72',14,A)+c(216,58,18,G),
den_long:s('M128 16v24',12,G)+r(88,36,80,20,8,G)+p('M128 56c60 0 88 28 88 64s-28 64-88 64-88-28-88-64 28-64 88-64z',A)+s('M128 60v120M92 64c-20 34-20 78 0 112M164 64c20 34 20 78 0 112',8,G)+r(88,184,80,18,8,G)+s('M112 206v32M128 206v36M144 206v32',8,A)});
module.exports=(t,A,G)=>{const v=Object.fromEntries(B)[t];if(v==='X')return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">${X(A,G)[t]}</svg>`;
 let[k,n]=v.includes(':')?v.split(':'):['ph',v];if('la thao_duoc co_4_la chau_cay'.split(' ').includes(t)&&A!=='#fff')A='#2f7a55';if(t==='hc_bac')A='#8b93a1';if(t==='hc_dong')A='#a9683a';
 if(k==='ph'){const d=get(D.ph,n+'-duotone'),f=get(D.ph,n+'-fill');return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">${d.b.replace(/opacity=".2"/g,'').replace(/currentColor/g,G)}${f.b.replace(/currentColor/g,A)}</svg>`}
 const i=get(D[k],n);let b=i.b;const m=b.match(/<mask[^>]*>([\s\S]*?)<\/mask>/);
 if(m)b=m[1].replace(/#000/g,G).replace(/#fff/g,A).replace(/#555/g,A);b=b.replace(/currentColor/g,A).replace(/#fff\b/g,G);
 const M=Math.max(i.w,i.h)*1.06;return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(i.w-M)/2} ${(i.h-M)/2} ${M} ${M}">${b}</svg>`};
if(require.main===module){fs.writeFileSync('bo.html',`<style>body{margin:16px;font:10px sans-serif;color:#777}div{display:grid;grid-template-columns:repeat(20,58px);gap:6px 4px}span{text-align:center}svg{width:38px;height:38px;display:block;margin:auto}</style><div>${B.map(([t])=>`<span>${module.exports(t,'#b0122a','#e9b44c')}${t}</span>`).join('')}</div>`)}
