// The career owns progression and decisions. No online roster or account data.
(function(root){
 const starts=[0,3,6,11,17,25,30],chapter=i=>starts.findIndex(end=>end>Math.min(29,i))-1;
 const legacy=[0,1,2,3,4,5,6,8,10,11,14,16,27,28,29,30];
 const clubs=['Brick Lane','West Park','Block Kings','Forge','King’s Five','Academy','Harbor','Steel Foxes','Dock Nine','Capital','Nationals','Lisbon','Paris','Riga','Milan','Berlin','Belgrade','Tokyo Rise','Shibuya','Brooklyn','Queens','Dubai Gold','Marina','Manila Heat','Pasig','Sydney','Seoul','Canada','Spain','King Cross'];
 const challengers=['Night Shift','Metro U21','Red Pines','Porto','Osaka','Wild Cards'];
 const roles=['Sniper','Flash','Lockdown','Tank','Playmaker','Finisher'];
 const cap=(n,limit=100)=>Math.min(limit,Math.max(0,Number.isFinite(n)?Math.floor(n):0));
 const points=p=>{
  const [dr,ps,sh,df]=p.practice,[long,cross,stop,reb,pass,rim]=p.journey.xp;
  return [long*3+sh*2,cross*3+dr,stop*4+df*2,reb*3+Math.floor(df/2),pass*3+ps,rim*4+Math.floor(sh/2)]
 };
 const thresholds=[6,22,55,110,200];
 const rank=x=>thresholds.filter(t=>x>=t).length;
 function lead(p){
  const a=points(p),top=Math.max(...a),chosen=p.journey.pick;
  return chosen>=0&&rank(a[chosen])?chosen:a.indexOf(top);
 }
 function choose(p,i){
  if(!Number.isInteger(i)||i< -1||i>5||i>=0&&!rank(points(p)[i]))return false;
  p.journey.pick=i;return true;
 }
 function load(s={}){
  return {xp:roles.map((_,i)=>cap(s?.xp?.[i],1e7)),pick:Number.isInteger(s?.pick)&&s.pick>=0&&s.pick<6?s.pick:-1,
   rep:[10,30,5,25,0].map((v,i)=>cap(s?.rep?.[i]??v)),loss:cap(s?.loss,9999),
   choices:events.map((_,i)=>[0,1].includes(s?.choices?.[i])?s.choices[i]:-1),
   via:clubs.map((_,i)=>s?.via?.[i]===true),route:!!s?.route&&s?.loss>0,bonus:cap(s?.bonus,1e6),perfect:s?.perfect!==false,
   endings:titles.map((_,i)=>!!s?.endings?.[i]),ending:Number.isInteger(s?.ending)&&titles[s.ending]?s.ending:-1};
 }
 function migrate(p,s){
  p.journey=load(s.journey);
  if(p.round>=27)p.journey.route=false;
  if(!s.journey&&p.round<=15){
   // Import only once. Keep the saved knockout bracket and the unlocked replays.
   p.round=legacy[p.round];
   if(p.focus)p.focus.round=legacy[p.focus.round]??p.focus.round;
   p.records.forEach(r=>{r[0]=legacy[r[0]]??r[0]});
   if(p.round===30){p.journey.ending=0;p.journey.endings[0]=true}
  }
 }
 function reset(p){
  const {xp,pick,endings}=p.journey;p.journey=load({xp,pick,endings});
 }
 // Arrival, sender, subject, dialogue, two answers with reputation deltas.
 const events=[
 [1,'Marcus Reed','GHOST','Nobody signed us. What do we stand for?','Nadie nos fichó. ¿Qué defendemos?',['Play for the block','Jugar por el barrio',[12,6,0,6,0]],['Make headlines','Ser noticia',[4,-3,15,0,6]]],
 [3,'Damian Cross','King','You train on asphalt. We train to win.','Entrenáis en asfalto. Nosotros para ganar.',['Let the game answer','Hablar en la pista',[4,5,1,12,0]],['Call him out','Retarlo',[12,-3,14,-4,4]]],
 [5,'Marcus Reed','Academy','They trap the ball. Who takes the last shot?','Cierran al base. ¿Quién se juega la última?',['Trust Flash','Confiar en Flash',[3,13,0,7,0]],['Give it to me','Yo tiro',[8,-5,13,0,8]]],
 [6,'Orbit Sports','First deal','We want GHOST in the campaign. One face or the whole team?','Queremos a GHOST en la campaña. ¿Una cara o todo el equipo?',['Team deal','Contrato colectivo',[4,15,4,7,16]],['Solo deal','Contrato personal',[2,-15,21,-4,24]]],
 [8,'Jay Carter','The offer','They offered me twice the money. Do you still need me?','Me ofrecen el doble. ¿Aún me necesitas?',['Keep Jay · share the bonus','Jay sigue · repartir prima',[6,18,0,9,-4]],['Let Jay go · Leo starts','Sale Jay · entra Leo',[4,-14,10,-6,16]]],
 [11,'Malik Johnson','On the road','We can afford one more stop. Film room or street court?','Nos queda una parada. ¿Vídeo o pista?',['Study our rivals','Estudiar al rival',[0,5,0,18,8]],['Host a local clinic','Dar una clase',[18,8,12,2,4]]],
 [14,'Court Radio','Live interview','Who carried the team this far?','¿Quién nos trajo hasta aquí?',['Credit the defense','Destacar la defensa',[7,14,4,7,7]],['My clutch shots','Mis tiros decisivos',[7,-10,17,-4,15]]],
 [17,'Orbit Sports','Tokyo','Film a new spot or spend the night with the team?','¿Rodaje o noche con el equipo?',['Team night','Con el equipo',[9,16,0,7,-4]],['Film the spot','Rodaje',[0,-12,17,-3,16]]],
 [21,'Marcus Reed','Dubai','Too many isolation plays. Change the offense?','Demasiados uno contra uno. ¿Cambiamos?',['Move the ball','Mover el balón',[3,13,0,15,4]],['Keep the spotlight','Seguir de estrella',[6,-12,16,-7,14]]],
 [25,'Malik Johnson','Finals','My ankle is hurt. I need a game off.','Me duele el tobillo. Necesito descansar.',['Rest Tank · small lineup','Descanso · equipo bajo',[11,15,4,11,-4]],['Bring in a backup','Buscar relevo',[2,-4,7,5,14]]],
 [29,'Damian Cross','One last game','Remember that old court? Winner takes the world.','¿Recuerdas aquella pista? Nos jugamos el mundo.',['For the whole team','Por el equipo',[10,12,4,8,4]],['For my legacy','Por mi legado',[16,-10,14,0,11]]]
 ];
 const titles=['The People’s Champion','The Superstar','The Villain','The Underdog','The Ghost Legend'];
 const pending=p=>p.round>=30?-1:events.findIndex(([at],i)=>at===p.round&&p.journey.choices[i]===-1);
 function add(p,values){const j=p.journey;j.rep=j.rep.map((v,i)=>cap(v+values[i]))}
 function decide(p,i,answer){
  if(i<0||pending(p)!==i||![0,1].includes(answer))return false;
  const j=p.journey;j.choices[i]=answer;add(p,events[i][5+answer][2]);
  if(i===3||i===4)p.coins+=answer?10:4;
  return true;
 }
 function finish(p,g,win){
  if(!g.book)return;
  const j=p.journey,s=g.stats[0],m=g.book.metrics;
  [s.two,m[0].good,m[3].good,s.reb,m[1].good,s.made-s.two].forEach((x,i)=>j.xp[i]+=x);
  if(g.round!==p.round||p.round>=30)return;
  if(g.playIn&&win)j.via[g.round]=true;
  if(!win){
   j.loss++;j.perfect=false;
   return;
  }
  j.loss=0;j.route=false;
  add(p,[2,1+(s.ast>0?1:0),2,2,2]);
  if(j.rep[2]>=50&&j.rep[4]>=40){j.bonus+=3;p.coins+=3;g.sponsor=3}
  if(p.round===29){
    const original=j.choices[4]!==1;
    const solo=[3,6,7,8,10].filter(i=>j.choices[i]===1).length;
    const id=j.perfect&&j.rep.every(n=>n===100)?4:solo>=4&&!original?2:solo>=3?1:!original?3:0;
    j.ending=id;j.endings[id]=true;
  }
 }
 function perks(p){
  const j=p.journey,i=lead(p),n=rank(points(p)[i]);
  const [street,team,,trust]=j.rep;
  return {deep:i===0?n*.003:0,cross:(i===1?n*.006:0)+(street>=60?.01:0),
   block:i===2?n*.009:0,board:(i===3?n*.018:0)-(p.round===25&&j.choices[9]===0?.04:0),
   pass:(i===4?n*.04:0)+(team>=60?.08:0)+(j.choices[4]===0?.05:0),
   rim:i===5?n*.004:0,extra:trust>=60,wing:j.choices[4]===1?.012:0};
 }
 function alternate(p,on){
  if(!p.journey.loss||p.round>=27||pending(p)>=0)return false;
  p.journey.route=!!on;return true;
 }
 const opponent=(p,i)=>i===p.round&&p.journey.route?challengers[chapter(i)]:clubs[i];
 root.Journey={thresholds,alternate,challengers,chapter,starts,clubs,roles,points,rank,lead,choose,load,migrate,reset,events,titles,pending,decide,finish,perks,opponent};
})(globalThis);
