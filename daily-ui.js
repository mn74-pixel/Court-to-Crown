// Daily Court on screen: menu card, shot strip, results and the picture for a friend.
(function(root){
'use strict';
const D=root.DailyCourt;
const inks=['#4b586f','#ff9155','#ffd35c','#5ff0c8'];
const paint={bg:'#0e2136',line:'#8fd8e8'};
// The same half court, in metres, for the menu, the results and the shared picture.
function diagram(spots,marks=[],now=-1){
 const arc=Math.sqrt(6.75**2-6.6**2).toFixed(2);
 return '<svg class="court49" viewBox="-7.6 -1.7 15.2 11" aria-hidden="true"><rect x="-7.5" y="-1.58" width="15" height="10.8" rx=".5" fill="'+paint.bg+'"/><g fill="none" stroke="'+paint.line+'" stroke-width=".13" opacity=".62"><path d="M-6.6-1.58V'+arc+'A6.75 6.75 0 0 0 6.6 '+arc+'V-1.58"/><path fill="'+paint.line+'22" d="M-2.45-1.58V4.22H2.45V-1.58"/><path d="M-1.8 4.22A1.8 1.8 0 0 0 1.8 4.22"/></g><path d="M-.9-.38H.9" stroke="#fff" stroke-width=".16"/><circle r=".34" cy=".05" fill="none" stroke="#ff7a3c" stroke-width=".17"/>'+
  spots.map((s,i)=>{
   const m=marks[i],on=i===now;
   return '<g transform="translate('+s.x+' '+s.z+')"><circle r="'+(on?.98:.8)+'" fill="'+(m==null?on?'#fff':'#1d3a55':inks[m])+'" stroke="'+(on?'#ffb347':'#ffffffb0')+'" stroke-width="'+(on?.24:.1)+'"/><text y=".37" text-anchor="middle" font-family="Barlow,sans-serif" font-size="1.05" font-weight="700" fill="'+(m==null&&!on||m===0?'#fff':'#0d1b2c')+'">'+(m??(marks.length&&!on?'':i+1))+'</text></g>';
  }).join('')+'</svg>';
}
const pips=marks=>'<span class="pips49">'+Array.from({length:D.SPOTS},(_,i)=>'<i class="m'+(marks[i]??'x')+'">'+(marks[i]??'')+'</i>').join('')+'</span>';

// 1200 × 630, the size link previews and chats expect. Drawn on the device.
function picture({day,marks,lang,city}){
 const es=lang==='es',c=document.createElement('canvas');c.width=1200;c.height=630;
 const x=c.getContext('2d'),bg=x.createLinearGradient(0,0,1200,630);
 bg.addColorStop(0,'#15263f');bg.addColorStop(1,'#3b2036');x.fillStyle=bg;x.fillRect(0,0,1200,630);
 x.save();x.globalAlpha=.06;x.strokeStyle='#fff';x.lineWidth=16;
 for(let i=-700;i<1300;i+=58){x.beginPath();x.moveTo(i,630);x.lineTo(i+360,0);x.stroke()}
 x.restore();
 // court
 const S=39,ox=865,oy=112;
 x.save();x.translate(ox,oy);x.scale(S,S);
 x.fillStyle=paint.bg;x.beginPath();x.roundRect(-7.5,-1.58,15,11.4,.5);x.fill();x.clip();
 x.strokeStyle='#8fd8e8a6';x.lineWidth=.09;
 const a=Math.asin(6.6/6.75);
 x.beginPath();x.moveTo(6.6,-1.58);x.lineTo(6.6,6.75*Math.cos(a));x.arc(0,0,6.75,Math.PI/2-a,Math.PI/2+a);x.lineTo(-6.6,-1.58);x.stroke();
 x.strokeRect(-2.45,-1.6,4.9,5.82);x.beginPath();x.arc(0,4.22,1.8,0,Math.PI);x.stroke();
 x.strokeStyle='#fff';x.lineWidth=.13;x.beginPath();x.moveTo(-.9,-.38);x.lineTo(.9,-.38);x.stroke();
 x.strokeStyle='#ff7a3c';x.beginPath();x.arc(0,.05,.34,0,7);x.stroke();
 x.textAlign='center';x.textBaseline='middle';
 D.plan(day).spots.forEach((s,i)=>{
  x.fillStyle=inks[marks[i]];x.beginPath();x.arc(s.x,s.z,.74,0,7);x.fill();
  x.fillStyle=marks[i]?'#0d1b2c':'#fff';x.font='700 1px Barlow,sans-serif';x.fillText(marks[i],s.x,s.z+.05);
 });
 x.restore();
 x.textAlign='left';x.textBaseline='alphabetic';
 x.fillStyle='#ffcf6a';x.font='400 44px Anton,Impact,sans-serif';const logo=document.getElementById('ctcMark');if(logo?.naturalWidth)x.drawImage(logo,60,51,55,55);x.fillText('COURT TO CROWN',128,96);
 x.fillStyle='#fff';x.font='400 76px Anton,Impact,sans-serif';x.fillText(es?'PISTA DEL DÍA':'DAILY COURT',60,196);
 x.fillStyle='#a9bdd3';x.font='600 30px Barlow,sans-serif';x.fillText(D.label(day,lang,true)+' · '+city,60,244);
 const score=String(D.total(marks));
 x.fillStyle='#5ff0c8';x.font='400 188px Anton,Impact,sans-serif';x.fillText(score,56,448);
 const w=x.measureText(score).width;
 x.fillStyle='#a9bdd3';x.font='400 72px Anton,Impact,sans-serif';x.fillText('/ '+D.MAX,76+w,448);
 marks.forEach((m,i)=>{x.fillStyle=inks[m];x.beginPath();x.roundRect(60+i*78,486,64,64,14);x.fill()});
 x.fillStyle='#fff';x.font='600 29px Barlow,sans-serif';x.fillText(es?'La misma pista para todos. ¿Me superas?':'Same court for everyone. Can you beat it?',60,598);
 return new Promise(ok=>c.toBlob(ok,'image/png'));
}

function UI({p,S,tr,button,save}){
 let link=null,closed=false,note='';
 const today=()=>root.Tour.dateId();
 const title=()=>tr('Daily Court','Pista del día');
 const city=n=>Destinations.at(D.plan(n).round,S.lang).city;
 const wear=()=>{
  const b=p.night.daily;
  if(!b?.points)return '';
  if(b.points<D.REWARD)return '<div class="goal49"><i style="width:'+100*b.points/D.REWARD+'%"></i><small>'+tr('Daybreak ball','Balón Alba')+' · '+b.points+'/'+D.REWARD+tr(' points',' puntos')+'</small></div>';
  return button('dailyWear','<i class="orb49"></i>'+tr('Daybreak ball','Balón Alba')+' · '+(b.wear?tr('on','puesto'):tr('off','sin usar')),'wear49');
 };
 function card(){
  const n=today();if(link&&!D.playable(link,n))link=null;
  const mine=D.done(p,n),open=D.pending(p,n),day=link?.day??n,plan=D.plan(day);
  const replied=link&&link.day===n&&mine;
  let text,main;
  if(link&&!replied){
   text='<b>'+tr('A friend scored ','Un amigo logró ')+D.total(link.marks)+'/'+D.MAX+'</b>'+pips(link.marks);
   main=button('dailyPlay',tr('Beat it','Supéralo')+' ▶','go49');
  }else if(mine){
   const rival=replied?D.total(link.marks):null,own=D.total(mine);
   text='<b>'+own+'/'+D.MAX+(rival==null?'':' · '+(own>rival?tr('You win ','Ganas '):own<rival?tr('Friend leads ','Gana tu amigo '):tr('Tied ','Empate '))+rival)+'</b>'+pips(mine);
   main=button('dailyShare',tr('Share','Compartir')+' ↗','go49');
  }else if(open){
   text='<b>'+tr('Spot ','Posición ')+Math.min(D.SPOTS,open.length-1)+' / '+D.SPOTS+'</b>'+pips(open.slice(2));
   main=button('dailyPlay',tr('Continue','Seguir')+' ▶','go49');
  }else{
   text='<b>'+tr('5 spots, 3 balls each','5 posiciones, 3 balones')+'</b><small>'+tr('One scored run a day. Same court for everyone.','Una serie al día. La misma pista para todos.')+'</small>';
   main=button('dailyPlay',tr('Play','Jugar')+' ▶','go49');
  }
  return '<section class="daily49"><header><span>'+title()+' · '+D.label(day,S.lang)+'</span><span>'+city(day)+'</span></header><div class="body49">'+diagram(plan.spots,link&&!replied?[]:mine||open?.slice(2)||[])+'<div class="info49">'+text+'</div>'+main+'</div>'+
   (mine&&!(link&&!replied)?'<div class="foot49">'+button('dailyPractice',tr('Practice this court','Practicar esta pista')+' ↻','alt49')+wear()+'</div>':'')+
   '<p class="note49" role="status">'+(closed?tr('That challenge has ended. Here is today’s court.','Ese reto ya terminó. Esta es la pista de hoy.'):note)+'</p></section>';
 }
 function setup(kind){
  const n=today(),l=link&&D.playable(link,n)?link:null;
  return {day:l?.day??n,today:kind==='practice'?-1:n,target:l?.marks??null};
 }
 function hud(g,set){
  const d=g.daily,shown=d.marks.length,scored=g.phase==='air'&&g.flight?.scored;
  set('us3',tr('Points','Puntos'));set('home3',D.total(d.marks));
  set('them3',d.target?tr('Friend','Amigo'):tr('Best','Récord'));
  set('away3',d.target?D.total(d.target):p.night.daily?.best||'–');
  set('time3',tr('Spot','Posición'));set('count3',Math.min(D.SPOTS,shown+(scored&&d.used===0?0:1))+'/'+D.SPOTS);
  set('play3',d.free?tr('Practice','Entreno'):D.label(d.day,S.lang));
  const left=D.BALLS-d.used;
  set('daily3',d.free?title():tr('Scored run','Serie oficial'));
  if(scored)set('feed3',d.gain?'+'+d.gain:(g.flight.dir===-1?tr('Early','Pronto'):tr('Late','Tarde'))+' · '+(d.used?tr('next ball','otro balón'):d.marks.length<D.SPOTS?tr('next spot','siguiente posición'):tr('run over','fin de la serie')));
  else if(g.phase==='live')set('feed3',tr('Make it now: +','Si entra: +')+left+(left===1?tr(' · last ball',' · último balón'):''));
 }
 // Five boxes with the balls still in hand under the current one.
 function strip(g){
  const d=g.daily,wait=g.phase==='air'&&g.flight?.scored&&d.used===0,now=wait?-1:d.marks.length;
  return {key:[d.marks.length,d.used,now].join(),html:Array.from({length:D.SPOTS},(_,i)=>
   '<i class="m'+(d.marks[i]??(i===now?'now':'x'))+'">'+(d.marks[i]??(i===now?'<em>'+'●'.repeat(Math.max(0,D.BALLS-d.used))+'○'.repeat(Math.min(D.BALLS,d.used))+'</em>':''))+'</i>').join('')};
 }
 function result(g){
  const d=g.daily,own=D.total(d.marks),plan=D.plan(d.day);
  if(!d.closed)return '<section class="close46 result49"><h3>'+title()+'</h3>'+diagram(plan.spots,d.marks)+'<p>'+
   (d.free?tr('Practice stopped early.','Entreno sin terminar.'):tr('Your run is saved. Finish it any time today.','Tu serie está guardada. Termínala hoy cuando quieras.'))+'</p>'+
   button(d.free?'dailyPractice':'dailyPlay',d.free?tr('Start again','Empezar otra vez'):tr('Continue','Seguir')+' ▶','go')+'</section>';
  const rival=d.target&&D.total(d.target);
  const head=rival!=null?own>rival?tr('You beat your friend','Superaste a tu amigo'):own<rival?tr('Your friend holds on','Tu amigo resiste'):tr('Dead level','Empate exacto'):
   own===D.MAX?tr('Perfect. Fifteen of fifteen.','Perfecto. Quince de quince.'):d.record?tr('★ Personal best','★ Récord personal'):d.free?tr('Practice run','Serie de entreno'):tr('Done for today','Listo por hoy');
  return '<section class="close46 result49"><h3>'+title()+'<span>'+own+'/'+D.MAX+'</span></h3><b>'+head+(rival!=null?' · '+own+' : '+rival:'')+'</b>'+diagram(plan.spots,d.marks)+pips(d.marks)+
   (d.unlocked?'<p class="won49"><i class="orb49"></i>'+tr('New ball unlocked: Daybreak','Nuevo balón: Alba')+'</p>':'')+
   button('dailyShare',tr('Challenge a friend','Reta a un amigo')+' ↗','go')+'<p class="note49" role="status"></p>'+
   button('dailyPractice',tr('Practice this court','Practicar esta pista')+' ↻','alt49')+
   (d.free?'<small>'+tr('Practice does not change your daily score.','El entreno no cambia tu resultado del día.')+'</small>':wear())+'</section>';
 }
 // The menu shares the official run, the results screen shares what was just played.
 async function share(g,at){
  const run=g?.daily?.closed?{day:g.daily.day,marks:g.daily.marks}:{day:today(),marks:D.done(p,today())};
  if(!run.marks)return;
  const say=v=>{const el=at?.closest('section')?.querySelector('.note49');if(el)el.textContent=v};
  const url=root.DuelShare.address(location.href,D.code(run.day,run.marks));
  const text='Court to Crown · '+title()+' '+D.label(run.day,S.lang)+' · '+D.total(run.marks)+'/'+D.MAX+'\n'+D.grid(run.marks);
  const copy=async()=>{
   try{await navigator.clipboard.writeText(text+'\n'+url);say(tr('Copied. Paste it in a chat.','Copiado. Pégalo en un chat.'))}
   catch{say(url)}
  };
  if(typeof navigator.share!=='function')return copy();
  let data={title:'Court to Crown',text:text+'\n'+url};
  try{
   const blob=await picture({...run,lang:S.lang,city:city(run.day)});
   const files=[new File([blob],'court-to-crown-daily.png',{type:'image/png'})];
   if(navigator.canShare?.({...data,files}))data={...data,files};
  }catch{}
  try{await navigator.share(data);say('')}
  catch(e){if(e.name!=='AbortError')await copy()}
 }
 function toggle(){
  const b=p.night.daily;if(!b||b.points<D.REWARD)return false;
  b.wear=!b.wear;save();return true;
 }
 // Returns true when the address held a daily challenge, also an expired one.
 function receive(hash){
  if(!String(hash).startsWith('#daily='))return false;
  const l=D.decode(hash);link=D.playable(l,today())?l:null;closed=!link;return true;
 }
 return {card,hud,strip,result,setup,share,toggle,receive,picture,played(){closed=false;note=''}};
}
root.DailyUI=UI;UI.diagram=diagram;
})(globalThis);
