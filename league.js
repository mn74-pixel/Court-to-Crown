/* Local rules. The challenge score stays separate from the basketball box score. */
(function(host){
'use strict';
const clubs=['Comets','Tide','Lynx','Falcons','Onyx','Vipers'];
const pos=['PG','SG','SF','PF','C'];
const colors=['#ff582e','#3873ff','#ffc430','#e8f4ff','#a88aff','#ff437e'];
const foes=['Rio','Sol','Nico','Nova','Ace'];
// Fixed opponent recordings. A retry faces exactly the same ten shots.
const tracks=[
 [7,15,-14,12,16,6,-13,15,12,-10],
 [6,12,5,11,15,-9,4,11,12,9],
 [4,6,12,4,13,5,10,7,9,10],
 [0,4,10,5,7,11,7,9,6,12],
 [4,0,6,10,3,7,9,5,8,6]
];
function rival(i){
 return {name:foes[i],av:[[3,1,0,2,1,7],[1,2,2,1,0,6],[4,5,0,5,1,33],[2,4,4,3,0,23],[5,0,3,4,1,11]][i],ex:[i%4,1,i%3],q:tracks[i],b:0,stage:i};
}
const int=(x,n)=>Number.isInteger(x)&&x>=0&&x<=n;
const vector=(v,n,m)=>Array.isArray(v)&&v.length===n&&v.every(x=>int(x,m));
const validShots=v=>Array.isArray(v)&&v.length===10&&v.every(x=>x===null||int(x+17,34)&&typeof x==='number');
const cleanName=s=>typeof s==='string'&&/^[A-Za-z0-9]{1,10}$/.test(s);
const valid=p=>p&&cleanName(p.n)&&vector(p.a,6,99)&&p.a.every((v,i)=>v<=[5,5,4,5,1,99][i])&&vector(p.e,3,3)&&int(p.p,4)&&int(p.c,5)&&int(p.t,4)&&vector(p.s,5,5)&&validShots(p.q);
const teamOK=t=>t&&int(t.c,5)&&int(t.t,2)&&int(t.v,2)&&int(t.seed,999999)&&Array.isArray(t.f)&&t.f.length===5&&t.f.every(valid)&&new Set(t.f.map(p=>p.n.toLowerCase())).size===5;
function pack(p){
 return [p.n,p.a.slice(0,5).join('')+String(p.a[5]).padStart(2,'0')+p.e.join('')+p.p+p.c+p.t+p.s.join(''),p.q.map(x=>x===null?'z':(x+17).toString(36)).join('')].join('.');
}
function unpack(s){
 const [n,k,q,...rest]=s.split('.');
 if(rest.length||!cleanName(n)||!/^\d{18}$/.test(k)||!/^([0-9a-yz]){10}$/.test(q))return null;
 const d=[...k].map(Number),p={n,a:[...d.slice(0,5),+k.slice(5,7)],e:d.slice(7,10),p:d[10],c:d[11],t:d[12],s:d.slice(13),q:[...q].map(x=>x==='z'?null:parseInt(x,36)-17)};
 return valid(p)?p:null;
}
const playerCode=p=>'CTC1-'+pack(p);
const teamCode=t=>'CTC5-'+[String(t.c)+t.t+t.v+String(t.seed).padStart(6,'0'),...t.f.map(pack)].join('-');
function parse(s){
 if(typeof s!=='string'||s.length>300)return null;
 const u=s.trim().replace(/^CTC([15])-/,'GC$1-');
 if(u.startsWith('GC1-'))return unpack(u.slice(4));
 if(!u.startsWith('GC5-'))return null;
 const [k,...roster]=u.slice(4).split('-');
 if(!/^\d{9}$/.test(k)||roster.length!==5)return null;
 const t={c:+k[0],t:+k[1],v:+k[2],seed:+k.slice(3),f:roster.map(unpack)};
 return teamOK(t)?t:null;
}
function demo(side){
 const f=(side?['Lux','Teo','Sky','Zed','Luna']:['Sam','Alex','Kai','Dani','Paz']).map((n,i)=>({
 n,a:[(i+side)%6,i,side,side,1,4+i],e:[i%4,0,0],p:i,c:side,t:i,s:[2,2,2,2,2],q:tracks[(i+side+1)%5].slice()}));
 return {c:side,t:side,v:side,seed:421+side,f};
}
// Two attempts per role, inside out. The same seeds and lineups always reproduce the duel.
function play(A,B){
 if(!teamOK(A)||!teamOK(B))throw Error('roster');
 return [A,B].map((t,side)=>{
  const opp=side?A:B;
  let seed=(t.seed*773+opp.seed*73+1337)>>>0;
  const draw=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>28};
  const shots=[],line=[];
  for(let i=0;i<10;i++){
   const j=4-(i>>1),p=t.f[j],def=opp.f[j];
   const [shot,handle,speed,jump,pass]=p.s,inside=j>=3;
   const skill=shot*2+handle+(inside?jump:speed)+t.f[0].s[4]+pass;
   const pressure=def.s[inside?3:2]+def.s[1];
   const plan=t.t===0?(inside?2:0):t.t===1?(j<=1?2:0):1;
   const margin=Math.floor((skill-pressure)/10)+plan+(p.p===j?1:0)-2+(draw()%3-1);
   const v=p.q[i];
   shots.push(v===null?null:Math.sign(v)*Math.max(0,Math.min(17,Math.abs(v)-margin)));
   line.push(p);
  }
  return {line,shots};
 });
}
const empty=()=>({m:0,a:0,t:0,u:0,pts:0,bonus:0,out:0,sw:0,run:0});
function stats(r,offset=0){
 const z=empty();let streak=0;
 r.forEach((v,i)=>{
  const three=i+offset>=6;
  if(v.v===null)z.out++;else{z.a++;if(three)z.u++}
  if(v.ok){z.m++;if(three)z.t++;z.pts+=three?3:2;z.sw+=+v.pf;z.run=Math.max(z.run,++streak)}else streak=0;
  z.bonus+=v.p;
 });z.bonus-=z.pts;return z;
}
function aggregate(history){
 const s=empty();
 for(const h of history)for(const k in s)s[k]=k==='run'?Math.max(s[k],h.z[k]):s[k]+h.z[k];
 return s;
}
const targets=[50,100,10,100,50];
function progress(days){
 const totals=targets.map((lim,i)=>days.reduce((a,d)=>a+Math.min(1,d.v[i]/lim),0));
 return totals.map(v=>Math.min(5,Math.floor(v+1e-6)));
}
function restore(raw){
 const s={cup:[null,null,null],stage:0,club:0,pos:1,trait:0,days:[],history:[],last:null,seed:Math.floor(Math.random()*1e6)};
 if(!raw)return s;
 for(const [k,v] of Object.entries({stage:5,club:5,pos:4,trait:4,seed:999999}))if(int(raw[k],v))s[k]=raw[k];
 if(Array.isArray(raw.cup))s.cup=s.cup.map((_,i)=>int(raw.cup[i],44)?raw.cup[i]:null);
 if(valid(raw.last))s.last=raw.last;
 const dates=new Set();
 if(Array.isArray(raw.days))s.days=raw.days.filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.day)&&vector(x.v,5,100)&&!dates.has(x.day)&&dates.add(x.day)).slice(-30);
 if(Array.isArray(raw.history))s.history=raw.history.filter(h=>h&&int(h.stage,5)&&cleanName(h.name)&&int(h.for,44)&&int(h.against,44)&&h.z&&Object.keys(empty()).every(k=>int(h.z[k],44))).slice(-50);
 return s;
}
const advance=(stage,z,a,b)=>stage===0?z.m>=3:a>b;
host.League={clubs,pos,colors,rival,parse,playerCode,teamCode,teamOK,valid,play,demo,stats,aggregate,targets,progress,restore,advance};
})(typeof window==='undefined'?globalThis:window);
