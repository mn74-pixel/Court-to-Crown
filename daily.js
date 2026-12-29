// Daily Court. The calendar picks five spots, so every player gets the same court.
// No server: the day number is the only seed. Rules live here, never in the UI.
(function(root){
'use strict';
const SPOTS=5,BALLS=3,MAX=SPOTS*BALLS,REWARD=60;
const day=n=>Number.isInteger(n)&&n>=10000&&n<=99999;
const mark=n=>Number.isInteger(n)&&n>=0&&n<=3;
function random(n){
 let s=(Math.imul(n,0x9e3779b1)^0x51f15e)>>>0;
 return ()=>{
  s=s+0x6d2b79f5>>>0;let t=s;
  t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);
  return ((t^t>>>14)>>>0)/4294967296;
 };
}
// From a warm-up near the rim to two shots behind the arc. Radius in metres,
// angle in degrees away from the middle, half window and seconds per sweep.
const zones=[
 [3.3,4.2,0,48,.112,1.62],[4.6,5.5,26,60,.096,1.55],[5,6.1,12,66,.086,1.46],
 [7.1,7.5,22,54,.073,1.44],[7.35,8.2,0,34,.062,1.4]
];
const plans=new Map();
function plan(n){
 if(plans.has(n))return plans.get(n);
 const r=random(n);let side=r()<.5?-1:1;
 const spots=[];
 zones.forEach(([near,far,low,high,width,period],i)=>{
  let x,z,tries=0;
  // Neighbouring shots alternate sides. A minimum gap keeps the diagram legible.
  do{
   const d=near+(far-near)*r(),a=(low+(high-low)*r())*Math.PI/180;
   x=Math.round(side*d*Math.sin(a)*100)/100;z=Math.round(d*Math.cos(a)*100)/100;
  }while(++tries<40&&spots.some(s=>Math.hypot(s.x-x,s.z-z)<1.35));
  spots.push({x,z,width,period:period-.16*r(),center:.4+.2*r()});
  side=-side;
 });
 const out={day:n,round:Math.floor(r()*30),spots};
 if(plans.size>8)plans.clear();
 plans.set(n,out);return out;
}
const total=marks=>marks.reduce((a,b)=>a+b,0);
const grid=marks=>Array.from({length:SPOTS},(_,i)=>i>=marks.length?'⬜':['⬛','🟠','🟡','🟢'][marks[i]]).join('');

// ---- save: one finished day, one unfinished run and a few bounded counters.
function load(raw){
 if(!raw||typeof raw!=='object')return null;
 const count=(n,max=99999)=>Number.isInteger(n)&&n>=0?Math.min(max,n):0;
 const out={played:count(raw.played),points:count(raw.points),perfect:count(raw.perfect),best:count(raw.best,MAX),last:null,open:null,wear:false};
 const l=raw.last;
 if(Array.isArray(l)&&l.length===1+SPOTS&&day(l[0])&&l.slice(1).every(mark))out.last=l.slice();
 const o=raw.open;
 if(Array.isArray(o)&&o.length>=2&&o.length<2+SPOTS&&day(o[0])&&mark(o[1])&&o.slice(2).every(mark))out.open=o.slice();
 out.wear=raw.wear===true&&out.points>=REWARD;
 return out;
}
const book=p=>p.night.daily??={played:0,points:0,perfect:0,best:0,last:null,open:null,wear:false};
const done=(p,n)=>{const l=p.night.daily?.last;return l&&l[0]===n?l.slice(1):null};
const pending=(p,n)=>{const o=p.night.daily?.open;return o&&o[0]===n&&!done(p,n)?o:null};

// ---- play. The first run of the day counts, everything after it is practice.
function start(g,n,{today=n,target=null}={}){
 if(g.network||g.studio||g.exhibition||g.mode!=='shoot'||g.reps||g.rack||g.rimLab||g.setGoal||!day(n))return false;
 const last=g.p.night.daily?.last;
 const free=n!==today||!!last&&last[0]>=n;
 const d=g.daily={day:n,spots:plan(n).spots,marks:[],used:0,free,target,closed:false};
 if(!free){
  // A ball released before the game was closed stays spent, otherwise a bad
  // miss could be taken back by reloading.
  const o=pending(g.p,n);
  if(o){d.used=o[1];d.marks=o.slice(2)}
  if(d.used>=BALLS){d.marks.push(0);d.used=0}
  if(over(g))finish(g.p,g);else keep(g);
 }
 place(g);return true;
}
function keep(g){
 const d=g.daily;if(d.free)return;
 book(g.p).open=[d.day,d.used,...d.marks];d.dirty=true;
}
const over=g=>g.daily.marks.length>=SPOTS;
const spot=g=>g.daily.spots[Math.min(SPOTS-1,g.daily.marks.length)];
function place(g){const s=spot(g);g.pos[0]=[s.x,s.z]}
function release(g){g.daily.used++;if(g.daily.marks.length<SPOTS)keep(g)}
function log(g,f){
 const d=g.daily;if(over(g))return;
 const got=f.ok?BALLS+1-d.used:0;
 d.gain=got;
 if(f.ok||d.used>=BALLS){d.marks.push(got);d.used=0}
 if(!over(g))keep(g);else finish(g.p,g);
}
function finish(p,g){
 const d=g.daily;if(!over(g)||d.closed)return;
 d.closed=true;d.score=total(d.marks);
 if(d.free)return;
 const b=book(p),before=b.points;
 d.record=!b.played||d.score>b.best;
 b.played++;b.points+=d.score;b.best=Math.max(b.best,d.score);if(d.score===MAX)b.perfect++;
 b.last=[d.day,...d.marks];b.open=null;d.dirty=true;
 d.coins=Math.floor(d.score/3);p.coins+=d.coins;
 d.unlocked=before<REWARD&&b.points>=REWARD;
}

// ---- challenge link: a day and five marks. No name, no account, nothing to run.
const code=(n,marks)=>'daily='+n+'-'+marks.join('');
function decode(hash){
 const m=/^#daily=(\d{5})-([0-3]{5})$/.exec(String(hash||''));
 if(!m||!day(+m[1]))return null;
 return {day:+m[1],marks:[...m[2]].map(Number)};
}
// A friend on the far side of the date line may be a calendar day away.
const playable=(link,today)=>!!link&&Math.abs(link.day-today)<=1;
function label(n,lang,long=false){
 return new Intl.DateTimeFormat(lang==='es'?'es-ES':'en-GB',{timeZone:'UTC',day:'numeric',month:long?'long':'short',...(long?{weekday:'long'}:{})}).format(new Date(n*864e5));
}
root.DailyCourt={SPOTS,BALLS,MAX,REWARD,plan,total,grid,load,done,pending,start,place,release,log,finish,over,spot,code,decode,playable,label};
})(globalThis);
