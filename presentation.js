// The presentation clock never advances a game, a training goal or the network.
window.CourtPresentation=($,tr,calm)=>{
 const cover=$('pre31'),lens=$('lens3'),watch=$('watch31'),exit=$('exit31');
 let opening,clip=null,time=0,mode='',returnTo=null;
 function stop(){
  if(!mode)return;
  if(mode==='replay'){
   World.restorePlayers(returnTo);returnTo=null;
   $('pause3').hidden=false;
  }
  $('matchcard33').hidden=true;
  opening=null;mode='';cover.hidden=exit.hidden=true;
  $('run').classList.remove('screening31');lens.style.visibility='';
 }
 function start(key){
  mode=key;time=0;lens.style.visibility='hidden';
  $('run').classList.add('screening31');
 }
 function reset(){stop();clip=null;watch.hidden=true}
 function introduce(game,city,venue,home,away,round){
  if(calm)return;
  opening=game;
  const card=$('matchcard33'),i=game.round,place=Destinations.at(i),[,accent,base]=careerCourts[i];
  const art=card.querySelector('canvas'),ctx=art.getContext('2d');
  ctx.clearRect(0,0,art.width,art.height);
  Destinations.horizon(ctx,art.width,art.height,place.id,base,accent);
  card.style.setProperty('--ink',accent);card.style.setProperty('--shade',base);
  card.querySelector('span').textContent=tr('SCOUTING','ANÁLISIS')+'   ·   '+String(i+1).padStart(2,'0')+' / 30';
  const style=MatchReview.scout(i);
  card.querySelector('strong').textContent=tr(...style.tag);
  card.querySelector('p').textContent=tr(...style.tip);
  card.hidden=false;
  $('where31').textContent=city;
  $('venue33').textContent=venue+'   /   '+round;
  $('us31').textContent=home;$('them31').textContent=away;
  $('skip31').textContent=tr('Skip','Saltar')+' ›';
  cover.hidden=false;start('intro');
 }
 function capture(g){
  if(g.network||g.exhibition||g.phase!=='air'||!g.flight?.path||!g.flight.at||clip?.flight.path===g.flight.path)return;
  clip={flight:{...g.flight},mode:g.mode,training:g.training,attack:g.attack,shooter:g.shooter,
   recipients:g.recipients.slice(),pos:g.pos.map(v=>v.slice()),read:g.read,jump:g.jump,
   posTime:g.posTime,open:g.open,side:g.side,sc:g.sc,phase:'air',replay:true,
   origin:g.elapsed-g.time,dribbleCycle:0,players:World.savePlayers()};
  watch.textContent=tr('Last shot','Último tiro')+'   /   ½×';watch.hidden=false;
 }
 watch.onclick=()=>{
  if(!clip||mode||$('resume3').disabled)return;
  returnTo=World.savePlayers();
  World.restorePlayers(clip.players);
  $('pause3').hidden=true;exit.hidden=false;
  exit.textContent=tr('Replay','Repetición')+'   ½×    ✕';
  start('replay');
 };
 exit.onclick=cover.onclick=stop;
 function frame(dt){
  if(!mode)return false;
  time+=Math.min(.1,Math.max(0,dt));
  if(mode==='intro'){
   World.introduce(opening,Math.min(1,time/2.25));
   if(time>=2.25)stop();
  }else{
   clip.time=Math.min(1.75,time*.5);
   clip.elapsed=clip.origin+clip.time;
   World.halfCourt(clip,dt*.5,true,null);
   if(time>=3.5)stop();
  }
  return true;
 }
 return {reset,introduce,stop,capture,frame,get showing(){return !!mode}};
};
