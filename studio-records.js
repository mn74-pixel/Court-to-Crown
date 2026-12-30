// Device gallery and a compact record of each accepted offensive decision.
(function(root){
'use strict';
function records(S,p){
 const key='gc43.lab.'+(CourtStore.solo?'solo65':CourtStore.id||'solo'),P=root.Playbook;
 const defaults={dna:[2,2,2,0],court:[0,0,0,0],gear:[0,0,0],tag:'',slots:[],style:[],spots:Array.from({length:9},()=>[0,0]),
  wins:0,losses:0,stops:0,tries:0,runs:0,iq:0,sets:0,history:[],scout:[],tip:true,legend:[],clubLight:false,results:{},series:[]};
 let data=defaults,local=true;
 try{
  const d=JSON.parse(localStorage.getItem(key));
  if(d&&Array.isArray(d.slots)&&Array.isArray(d.history)&&Array.isArray(d.spots)&&d.spots.length===9){
   data={...defaults,...d};
   data.slots=d.slots.filter(r=>P.decode(r?.code));
   if(!P.decode(P.encode('v',{...P.blank(),court:data.court,gear:data.gear,team:[P.player(S.name,S.av,data.dna)]})))data=defaults;
  }
 }catch{data=defaults}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(data));local=true}catch{local=false}};
 const day=()=>new Date().toISOString().slice(0,10);
 const self=()=>P.player(S.name,S.av,data.dna);
 const thresholds=[0,2,6,12,22,36,55];
 const xp=()=>data.runs+data.sets*2+data.stops+data.iq+data.wins*2+p.wins*2+Math.floor(p.practice.reduce((a,b)=>a+b,0)/10)+Math.floor(data.spots.reduce((a,b)=>a+b[1],0)/5);
 const level=()=>Math.max(data.court[0],thresholds.filter(v=>xp()>=v).length-1);
 const king=()=>{
  const counts=[0,0,0,0];
  data.scout.slice(-12).forEach(i=>counts[i]++);
  const top=Math.max(...counts);
  return top>=2?counts.indexOf(top):0;
 };
 function learn(k){
  const n={L:1,R:2,shot:3}[k];
  if(n){data.scout.push(n);data.scout=data.scout.slice(-12)}
 }
 const store=(tape,mode)=>{
  const code=P.encode('c',tape);
  data.slots=[{day:day(),code,mode},...data.slots.filter(s=>s.code!==code)].slice(0,32);
  save();
 };
 function before(g,k){
  if(g.network||g.training||g.exhibition||g.attack||g.phase!=='live')return;
  return {pos:g.pos.map(v=>v.slice()),who:g.shooter,target:g.recipients[g.side<0?0:1],k,side:g.side,
   open:g.open,sc:Math.ceil(g.sc),score:g.score.slice(),drive:g.drive,dist:g.dist,window:g.width,early:g.needle<g.center};
 }
 function after(g,a){
  if(!a)return;
  const shot=a.k==='shoot',pass=a.k.startsWith('pass');
  const ok=shot?g.flight?.ok:pass?g.lastPass?.ok:g.phase==='drive';
  if(!ok)g.review43=a;
  if(!pass)learn(shot?'shot':a.k.at(-1));
  if(shot&&g.flight){
   const f=g.flight;
   const shotData={...a,shot:{ok:f.ok,points:f.points,clean:f.clean,dir:f.dir,error:f.error,dunk:!!f.path?.dunk,layup:!!f.path?.layup}};
   const keep=g.cuts43??=[];
   if(f.ok||!keep.length){keep.push(shotData);if(keep.length>3)keep.shift()}
  }
 }
 function archive(g){
  if(g.training||g.exhibition||g.network)return;
  const entry={day:day(),round:g.round,score:g.score.slice(),who:self(),error:g.review43,cuts:g.cuts43||[],wins:p.wins,cups:p.cups,
   choices:p.journey?.choices?.slice(),rival:g.rival};
  data.history.unshift(entry);data.history.length=Math.min(24,data.history.length);
  if(g.round===Tour.total-1&&g.score[0]>g.score[1]){
   data.legend.unshift({...entry,move:data.slots.find(s=>P.decode(s.code)?.tape&&new P.Possession(P.decode(s.code).tape).advance(980).flight?.ok)?.code});
   data.legend=data.legend.slice(0,10);
  }
  save();
 }
 function cut(entry,index){
  const a=entry.cuts[index],f=a.shot,tape={...P.blank(),title:'GAME '+(entry.round+1),team:[entry.who],court:data.court,gear:data.gear};
  const game=new P.Possession(tape);
  game.shooter=game.mine=a.who;game.players[a.who]={av:entry.who.av};game.score=a.score.slice();game.pos=a.pos.map(v=>v.slice());
  game.drive=a.drive;game.open=a.open;game.side=a.side;game.archived=a;
  const [x,z]=a.pos[a.who];
  const path=f.dunk?Finish.path(x,z):f.layup?Layup.path(x,z,f):BallSim.courtShot(x,z,f);
  game.launch=()=>game.shoot(path,f.points);
  return game;
 }
 return {data,save,get local(){return local},thresholds,xp,level,self,king,store,before,after,archive,cut,day,learn};
}
root.StudioRecords=records;
})(globalThis);
