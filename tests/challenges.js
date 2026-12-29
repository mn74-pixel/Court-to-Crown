// old links v1-v3 decode and score as before, v4 round-trips
const fs=require('fs'),h=fs.readFileSync(__dirname+'/../index.html','utf8');
const pick=n=>h.match(new RegExp('^const '+n+'=.*$','m'))[0];
const src=h.match(/^const WIN=.*$/m)[0]+'\n'+['spot','tally','enc','dec'].map(pick).join('\n');
const S={vibe:1,ex:[1,2,3]};const f=new Function('S',src+';return{tally,enc,dec}')(S);
const q=[0,2,-3,5,null,9,0,1,-2,3];
const old=(q,b)=>{const WIN=[10,9,8,7,6],PTS=[2,2,2,3,3];let run=0,sum=0;q.forEach((v,i)=>{const ok=v!==null&&Math.abs(v)<=WIN[i>>1]+b*.5,pf=ok&&Math.abs(v)<=3,fire=ok&&run>=3;run=ok?run+1:0;sum+=ok?PTS[i>>1]+(pf?1:0)+(fire?1:0):0});return sum};
const body='2000110'+'3'+q.map(v=>v===null?'z':(v+17).toString(36)).join('')+'Kuba';
const eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b)){console.log('FAIL',m,a,b);process.exitCode=1}else console.log('ok',m,JSON.stringify(a).slice(0,60))};
for(const [pre,vibe,ex] of [['v1-',null,[0,0,0]],['v2-123',null,[1,2,3]],['v3-1123',1,[1,2,3]],['v4-1123',1,[1,2,3]]]){const d=f.dec('https://x/#'+pre+body);eq([d.name,d.av,d.b,d.q,d.vibe,d.ex,d.old],['Kuba',[2,0,0,0,1,10],3,q,vibe,ex,pre.slice(0,2)!=='v4'],pre);if(d.old)eq(f.tally(d.q,d.b,true).sum,old(q,3),pre+' score as before')}
for(const o of [true,false]){const c=f.enc('Ola',[1,2,3,4,1,7],2,q,o),d=f.dec(c);eq([d.name,d.q,d.b,d.old],['Ola',q,2,o],'round trip '+c)}
eq(f.tally(Array(10).fill(0),0).sum,44,'best new score');eq(f.tally(Array(10).fill(0),0,true).sum,old(Array(10).fill(0),0),'best old score');
require('../duel-share.js');
const code=f.enc('Player',[2,0,0,1,1,8],2,q,false);
const link=DuelShare.address('https://game.example/app/?intro=1#crew-ABCDEFGH',code);
eq(link,'https://game.example/app/#'+code,'share excludes prior invitations and query');
eq(f.dec(link).q,q,'friend sees original ten shots');
eq(f.dec('Want to play? '+link).name,'Player','legacy pasted message');
eq(DuelShare.address('file:///tmp/GC/index.html',code),'https://mn74-pixel.github.io/Court-to-Crown/#'+code,'offline challenge has public destination');
