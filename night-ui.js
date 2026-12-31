(function(root){
'use strict';
const N=GameNight;
const ice='#6af4d1',sun='#ffc95b',hot='#ff8665';
const svg=(w,h,body)=>'<svg viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'+body+'</svg>';
const emblems=[
 'M12 41h40v8H12zm4-10h32v7H16zm8-10h16v7H24z',
 'M11 41l12-22 8 13 9-17 13 26H41l-2-8-7 12-9-11-3 7z',
 'M11 21l13 9 8-14 8 14 13-9-6 22H17zm7 25h28v4H18z',
 'M34 10l-18 25h13l-2 19 21-28H35z',
 'M30 14l6 12 14 1-10 10 3 14-13-7-12 7 3-14-10-10 14-1z',
 'M11 20l22 10 20-10-7 14-13 6-14-6zm9 19 13 6 12-6-4 9-8 4-9-4z'
];
function crest(i){
 const c=[sun,'#a8b7ff',ice,hot,'#ffa9cb','#8fdbff'][i%6];
 return svg(64,68,'<path fill="'+c+'" d="M32 1L61 10 57 45 32 66 7 45 3 10Z"/><path fill="#101b30" d="M32 5L57 13 53 43 32 60 11 43 7 13Z"/><path d="M9 15L32 8l23 7-3 27-20 15-20-15z" fill="'+c+'" opacity=".15"/><path fill="'+c+'" d="'+emblems[i%6]+'"/>');
}
const ball=svg(62,62,'<circle cx="31" cy="31" r="28" fill="'+sun+'"/><path d="M5 22q26 6 44-12M13 51Q24 29 55 42M23 4q-3 27 21 51M4 35q17-12 29 23M38 4q-4 22 20 24" fill="none" stroke="#38263a" stroke-width="3"/>');
const graph=svg(64,64,'<rect x="4" y="6" width="56" height="52" rx="10" stroke="'+ice+'" fill="#0b2233" stroke-width="3"/><path d="M6 39L22 23 32 36 51 18M38 18h13v13" stroke="'+ice+'" stroke-width="4" fill="none"/><path d="M14 48h36" stroke="#467a8b" stroke-width="3"/>');
const dots=(list,best=[])=>'<div class="dots46">'+Array.from({length:12},(_,i)=>'<i class="'+(list[i]===1?'yes':list[i]===0?'no':'')+'">'+(list[i]===1?'✓':list[i]===0?'×':i<6?'1':'2')+(best[i]?'<em></em>':'')+'</i>').join('')+'</div>';
function NightUI({p,S,tr,esc,button,current,lost,stage,begin,time}){
 const n=p.night;
 const title=()=>tr('Shot race','Reto de tiro');
 const filmLabel=()=>tr('Game film','Análisis');
 const dlg=document.createElement('dialog');
 dlg.id='gn46';dlg.setAttribute('aria-label','Game Night');document.body.append(dlg);
 let mode='race',index=0,side=2,book,auto;
 function ticket(i,round,place,chapter){
  return '<div class="ticket46"><div class="head46"><span>'+esc(place)+'</span><span class="cash">◈ '+p.coins+'</span></div>'+
   button('match',crest(i)+'<span><small>'+esc(chapter)+' &nbsp; / &nbsp; '+esc(round)+'</small><strong>'+esc(Journey.opponent(p,i))+'</strong><small>'+tr(...MatchReview.scout(i).tag)+'</small></span><b>'+tr('Play','Jugar')+' ▶</b>','tip46',lost())+
   '<div class="road46" role="img" aria-label="'+tr('Game ','Partido ')+(i+1)+'/30">'+Array.from({length:30},(_,j)=>'<i class="'+(j<i?'won':j===i?'now':'')+'"></i>').join('')+'</div></div>';
 }
 function tiles(){
  const score=n.film?N.read(n.film.rows).score.join(' : '):null;
  return '<div class="tiles46">'+button('night46',ball+'<span>'+title()+'<small>'+(n.best.length?tr('Best ','Récord ')+N.points(n.best)+'/18':tr('12 shots · 6 spots','12 tiros · 6 zonas'))+'</small></span>')+
   button('film46',graph+'<span>'+filmLabel()+'<small>'+(score||tr('Form & results','Forma y datos'))+'</small></span>')+'</div>';
 }
 const foe=()=>n.film.playIn?Journey.challengers[Journey.chapter(n.film.round)]:Journey.clubs[n.film.round];
 function form(){
  const a=p.records.slice(0,5),made=a.reduce((s,r)=>s+r[3],0),tries=a.reduce((s,r)=>s+r[4],0);
  return '<article><h3>'+tr('Recent form','Últimos partidos')+'</h3>'+
   (a.length?'<div class="form46">'+a.map(r=>'<b class="'+(r[1]>r[2]?'mint':'salmon')+'">'+r[1]+'–'+r[2]+'</b>').join('')+'</div><p>'+tr('Latest first','Más reciente primero')+' · FG '+made+'/'+tries+(tries?' · '+Math.round(100*made/tries)+'%':'')+'</p>':
   '<p>'+tr('Play a career game to unlock the shot map, lead changes and final score card.','Juega un partido de carrera para ver los tiros, cambios de líder y la tarjeta final.')+'</p>')+'</article>';
 }
 function race(){
  return '<div class="hero46">'+ball+'<small>GAME NIGHT &nbsp; / &nbsp; 12</small><h2>'+title()+'</h2><p>'+tr('Six spots. Two laps.','Seis zonas. Dos vueltas.')+'</p></div>'+
   '<article><h3>'+tr('Beat your best','Supera tu récord')+'<b>'+N.points(n.best)+' / 18</b></h3>'+
   '<p>'+tr('Each make scores 1. On lap two the target narrows and each make scores 2.','Cada acierto vale 1. En la segunda vuelta la zona se estrecha y cada acierto vale 2.')+'</p>'+
   dots(n.last,n.best)+'<small>'+tr('Last run · Gold marks show your record run.','Última ronda · Marcas doradas para tu récord.')+'</small></article>'+
   action('start',tr('Start shooting','Empezar')+' ▶','main46',lost())+
   (n.last.length?summary(n.last):'');
 }
 function summary(list){
  const spot=tr(['Center','Left','Right','L wing','R wing','Top'],['Centro','Izq.','Der.','Ala izq.','Ala der.','Frontal']);
  return '<div class="zones46">'+spot.map((name,i)=>'<span>'+name+'<b>'+(list[i]+list[i+6])+'/2</b></span>').join('')+'</div>';
 }
 function finish(g){
  return '<div class="close46"><h3>'+title()+' · '+N.points(g.rack)+'/18</h3>'+
   (g.rackClosed?(g.record46?'★ '+tr('Personal best','Récord personal'):tr('Best ','Récord ')+N.points(n.best)+'/18'):tr('Practice saved. Finish all 12 to set a record.','Entrenamiento guardado. Completa los 12 tiros para registrar el récord.'))+
   dots(g.rack,n.best)+(g.rackClosed?summary(g.rack):'')+button('race46',tr('Run it back','Otra ronda')+' ↻','go')+'</div>';
 }
 const action=(key,label,css='',disabled=false)=>'<button data-gn="'+key+'" class="'+css+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
 function film(){
  if(!book)return form()+action('career',tr('Close','Cerrar'),'main46');
  const {score,changes,peak,turn,stats}=book;
  return '<div class="score46"><span>'+esc(S.name)+'</span><strong>'+score.join(' : ')+'</strong><span>'+esc(foe())+'</span></div>'+
   '<div class="row46">'+[tr('All','Todos'),esc(S.name),esc(foe())].map((s,i)=>action('side'+[2,0,1][i],s,side===[2,0,1][i]?'on':'')).join('')+'</div>'+
   '<div id="map46"></div><label class="sr46" for="seek46">'+tr('Jump to shot','Elige tiro')+'</label><input id="seek46" type="range" min="0" max="'+(book.shots.length-1)+'" value="'+index+'">'+
   '<div class="row46">'+action('prev','◀ '+tr('Back','Atrás'))+action('auto',tr('Play','Ver')+' ▶','on')+action('next',tr('Next','Sig.')+' ▶')+'</div>'+
   '<article><h3>'+tr('Lead changes','Cambios de líder')+'<b>'+changes+'</b></h3><p>'+tr('Best scoring runs','Mejores rachas')+' · '+peak.join(' / ')+'<br>FG · '+stats.map(([m,a])=>m+'/'+a).join(' &nbsp; / &nbsp; ')+'</p>'+
   (turn>=0?action('turn',tr('Jump to decisive basket','Ver canasta decisiva')):'')+'</article>'+
   action('export',tr('Save score card','Guardar tarjeta')+' ↓ PNG','main46')+form();
 }
 function map(){
  const list=book.shots,a=list[index],sx=q=>160+q.x*.19,sy=q=>32+q.z*.19;
  const team=q=>q.side?hot:ice,clock=a.clock===601?'OT':time(a.clock);
  const past=list.slice(0,index+1).filter(q=>side===2||side===q.side);
  const local=past.filter(q=>q.x===a.x&&q.z===a.z&&q.side===a.side);
  const mark=(q,focus)=>'<g transform="translate('+sx(q)+' '+sy(q)+')" stroke="'+team(q)+'" stroke-width="2">'+
   (focus?'<circle r="10" stroke="#fff" fill="#121e33"/>':'')+
   (q.made?'<circle r="4" fill="'+team(q)+'"/>':'<path d="M-4-4L4 4M-4 4L4-4"/>')+'</g>';
  const type=a.flags&2?tr('Dunk','Mate'):a.flags&4?tr('Layup','Bandeja'):a.flags&1?tr('Off a pass','Tras pase'):a.flags&16?tr('Drive','Entrada'):tr('Jumper','Tiro');
  const scale=22/Math.max(1,...list.map(q=>Math.abs(q.margin)));
  const px=i=>10+300*(i+1)/list.length;
  const line=svg(320,56,'<path d="M10 28H310" stroke="#52617b"/><polyline fill="none" stroke="#ffe0a2" stroke-width="2" points="10,28 '+list.map((q,i)=>px(i)+','+(28-q.margin*scale)).join(' ')+'"/><circle cx="'+px(index)+'" cy="'+(28-a.margin*scale)+'" r="4" fill="#fff"/>');
  const court=svg(320,208,'<rect width="320" height="208" rx="14" fill="#16293d"/><path fill="#244758" d="M113 6h94v105h-94z"/><g stroke="#6e869a" fill="none" stroke-width="1.5"><path d="M18 6H302V202H18ZM113 6v105h94V6M32 6v26a128 128 0 0 0 256 0V6"/><circle cx="160" cy="111" r="34"/></g><path stroke="#ffba58" stroke-width="3" d="M146 23h28"/><circle cx="160" cy="32" r="6" stroke="#ffba58" fill="none" stroke-width="2"/>'+
   past.slice(0,-1).map(q=>mark(q,false)).join('')+
   '<path stroke="#ffe7bc" fill="none" stroke-dasharray="4 4" d="M160 32L'+sx(a)+' '+sy(a)+'"/>'+mark(a,true));
  document.getElementById('map46').innerHTML='<div class="play46"><b style="color:'+team(a)+'">'+esc(a.side?foe():S.name)+' · '+clock+'</b><strong>'+a.score.join(' : ')+'</strong></div>'+
   court+'<div class="play46"><span>'+type+' · '+(a.made?'+'+a.value:tr('Miss','Fallo'))+'</span><b>#'+(index+1)+' / '+list.length+'</b></div>'+
   '<div class="mini46">'+tr('Here','Aquí')+' · '+local.filter(q=>q.made).length+'/'+local.length+' &nbsp; '+tr('● made  × missed','● acierto  × fallo')+'</div>'+line+
   '<div class="mini46">'+tr('Lead after each shot','Ventaja tras cada tiro')+'</div>';
  for(const [k,d] of [['prev',-1],['next',1]])dlg.querySelector('[data-gn='+k+']').disabled=find(index+d,d)<0;
  const seek=dlg.querySelector('#seek46');seek.value=index;
  seek.setAttribute('aria-valuetext',clock+' · '+a.score.join(' : '));
 }
 function poster(){
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
  const ctx=canvas.getContext('2d'),[us,them]=book.score;
  ctx.fillStyle='#0d192e';ctx.fillRect(0,0,1080,1350);
  ctx.strokeStyle='#203454';ctx.lineWidth=3;
  for(let i=-1350;i<1100;i+=42){ctx.beginPath();ctx.moveTo(i,1350);ctx.lineTo(i+1350,0);ctx.stroke()}
  const write=(s,y,size,color='#ffeed6',max=938)=>{
   ctx.fillStyle=color;ctx.textAlign='center';ctx.font=size+'px Anton, sans-serif';ctx.fillText(s,540,y,max);
  };
  const emblem=document.getElementById('ctcMark');if(emblem?.naturalWidth)ctx.drawImage(emblem,72,61,68,68);
  write('COURT TO CROWN    /    3×3',117,56,sun);
  write(us>them?tr('VICTORY','VICTORIA'):tr('FINAL','FINAL'),318,165);
  write(us+'  :  '+them,627,295,ice);
  write(S.name.toUpperCase()+'   /   '+foe().toUpperCase(),755,73);
  write(Destinations.at(n.film.round,S.lang).label.toUpperCase(),851,45,sun);
  ctx.fillStyle='#142641';ctx.fillRect(75,912,930,216);
  const scale=83/Math.max(1,...book.shots.map(q=>Math.abs(q.margin)));
  ctx.beginPath();ctx.moveTo(100,1020);
  book.shots.forEach((q,i)=>ctx.lineTo(100+880*(i+1)/book.shots.length,1020-q.margin*scale));
  ctx.strokeStyle=ice;ctx.lineWidth=8;ctx.stroke();
  write('FG   '+book.stats.map(a=>a.join('/')).join('    ·    '),1220,49);
  write('GAME NIGHT     /     COURT TO CROWN',1305,34,sun);
  const link=document.createElement('a');link.download='Court-to-Crown-'+us+'-'+them+'.png';link.href=canvas.toDataURL();link.click();
 }
 function stop(){
  clearInterval(auto);auto=null;
  const b=dlg.querySelector('[data-gn=auto]');if(b)b.textContent=tr('Play','Ver')+' ▶';
 }
 function find(i,step){
  while(book.shots[i]&&side!==2&&book.shots[i].side!==side)i+=step;
  return book.shots[i]?i:-1;
 }
 function move(step){
  const i=find(index+step,step);
  if(i<0){stop();return}
  index=i;map();
 }
 function draw(){
  stop();
  dlg.innerHTML='<header><b>CTC &nbsp; / &nbsp; GAME NIGHT</b>'+action('exit','×')+'</header><nav>'+action('race',title(),mode==='race'?'on':'')+action('film',filmLabel(),mode==='film'?'on':'')+'</nav><section>'+(mode==='film'?film():race())+'</section>';
  dlg.querySelector('[data-gn=exit]').setAttribute('aria-label',tr('Close','Cerrar'));
  if(mode==='film'&&book){
   map();
   for(let j=0;j<2;j++)dlg.querySelector('[data-gn=side'+j+']').disabled=!book.stats[j][1];
  }
 }
 function open(tab){
  mode=tab;side=2;book=n.film?N.read(n.film.rows):null;index=(book?.shots.length||1)-1;
  draw();if(!dlg.open)dlg.showModal();
 }
 dlg.onclose=stop;
 dlg.oninput=e=>{
  if(e.target.id!=='seek46')return;
  stop();const j=+e.target.value,step=j>=index?1:-1;
  const next=find(j,step);index=next<0?find(j,-step):next;map();
 };
 dlg.onclick=e=>{
  const k=e.target.closest('[data-gn]')?.dataset.gn;if(!k)return;
  if(k==='auto'&&auto){stop();return}
  stop();
  if(k==='exit'||k==='career'){dlg.close();return}
  if(k==='film'||k==='race'){open(k);return}
  if(k==='start'){dlg.close();if(current()&&!lost())begin('shoot',stage(),{rack:true});return}
  if(k==='export'){poster();return}
  if(k.startsWith('side')){
   const old=side;side=+k.slice(-1);const j=find(book.shots.length-1,-1);
   if(j<0){side=old;return}
   index=j;draw();return;
  }
  if(k==='turn'){side=2;index=book.turn;draw();dlg.querySelector('section').scrollTop=0;return}
  if(k==='auto'){
   if(find(index+1,1)<0){index=find(0,1);map()}
   e.target.textContent=tr('Pause','Pausa');auto=setInterval(()=>move(1),1000);return;
  }
  move(k==='prev'?-1:1);
 };
 return {ticket,tiles,open,finish,crest};
}
root.NightUI=NightUI;
})(globalThis);
