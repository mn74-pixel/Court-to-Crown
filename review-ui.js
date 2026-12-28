// Presentation only. All saved fields are validated by MatchReview.load.
window.ReviewUI=({tr,button,drills})=>{
 const R=MatchReview;
 const metric=i=>tr(['Drives won','Open passes','Shots made','Timed contests'],['Entradas logradas','Pases al libre','Aciertos','Defensas a tiempo'])[i];
 const hint=({i,why})=>{
  const tips=[
   {side:['Follow the arrow, then cross on gold.','Sigue la flecha y cambia en dorado.'],
    early:['Wait for gold before changing hands.','Espera al dorado para cambiar de mano.'],
    late:['Start your move as the marker enters gold.','Cambia al entrar en dorado.'],
    mixed:['Match the arrow on gold.','Sigue la flecha en dorado.']},
   {covered:['Pass to the teammate with the mint ring.','Pasa al compañero con el aro verde.']},
   {early:['You released early. Wait for the white line to reach gold.','Tiraste pronto. Espera a que la línea llegue al dorado.'],
    late:['You released late. Tap as the line enters gold.','Tiraste tarde. Pulsa al entrar en dorado.'],
    mixed:['Pass to the open player for a wider shot window.','Pasa al jugador libre para tirar con más margen.']},
   {lane:['Slide toward the arrow before you jump.','Sigue la flecha antes de saltar.'],
    jump:['You closed the lane. Tap Contest on gold.','Cerraste el paso. Salta en dorado.'],
    early:['You jumped early. Slide first, then contest on gold.','Saltaste pronto. Cierra y salta en dorado.'],
    mixed:['Slide to the arrow, then contest on gold.','Sigue la flecha y salta en dorado.']}
  ];
  return tr(...(tips[i][why]||tips[i].mixed));
 };
 const goal=i=>R.targets[i]+' '+tr(['moves','open passes','baskets','contests'],['cambios','pases al libre','canastas','defensas'])[i]+tr(' in ',' en ')+R.limit+tr(' tries',' intentos');
 const launch=i=>button('focus','<span>'+tr('Train now','Entrenar')+'</span><span>'+goal(i)+' ↗</span>','start26');
 function plan(f){
  if(!f)return '';
  return '<div class="plan26"><small>'+tr('COACH','ENTRENADOR')+'  /  '+drills()[f.i]+'</small>'+
   (f.trained?'<p>'+tr('Goal met. Compare your next game.','Objetivo cumplido. Compara tu próximo partido.')+'</p>':launch(f.i))+'</div>';
 }
 function chart(book){
  const count=book.shots.length;
  if(!count)return '';
  const groups=new Map();
  for(const s of book.shots){
   const lane=s.z<4, key=lane?'paint':s.x+','+s.z;
   if(!groups.has(key))groups.set(key,{x:lane?0:s.x,z:lane?2.45:s.z,good:0,n:0});
   const m=groups.get(key);m.good+=+s.made;m.n++;
  }
  const groupsSVG=[...groups.values()].map(({x,z,good,n})=>{
   const X=160+x*17,Y=34+z*17;
   const color=good/n>=.5?'#86f3ca':'#ffb283';
   return '<g transform="translate('+X+' '+Y+')"><rect x="-20" y="-11" width="40" height="22" rx="8" fill="#081826" stroke="'+color+'"/><text y="5" text-anchor="middle" fill="'+color+'" font-size="14">'+good+'/'+n+'</text></g>';
  }).join('');
  return '<details class="court26"><summary>'+tr('Shot map','Mapa de tiro')+' · '+tr('made / taken','aciertos / tiros')+'</summary>'+
    '<svg viewBox="0 0 320 194" role="img" aria-label="'+tr('Shots by position','Tiros por posición')+'"><path fill="#18384c" d="M118 6h84v99h-84z"/><g stroke="#61869e" fill="none"><path d="M32 6h256v182H32zM118 6v99h84V6M47 6v48a115 115 0 0 0 226 0V6"/><circle cx="160" cy="105" r="31"/></g><path stroke="#ffb745" stroke-width="3" d="M145 27h30"/><circle cx="160" cy="34" r="6" stroke="#ffb745" stroke-width="2" fill="none"/>'+groupsSVG+'</svg></details>';
 }
 function review(g){
  if(!g.review)return '';
  const {next:f,compare}=g.review;
  let html='';
  if(compare){
   const {last,now}=compare;
   const rate=m=>Math.round(m.good*100/m.n);
   html+='<div class="compare26"><small>'+tr('AFTER PRACTICE','TRAS ENTRENAR')+'  /  '+metric(last.i)+'</small>'+
    (now.n?'<b>'+rate(last)+'% <em>'+last.good+'/'+last.n+'</em> → '+rate(now)+'% <em>'+now.good+'/'+now.n+'</em></b>':tr('No attempts this game.','Sin intentos en este partido.'))+'</div>';
  }
  if(f){
   const m=g.book.metrics[f.i],pct=100*f.good/f.n;
   html+='<details class="coach26" '+(g.hideReview?'':'open')+'><summary><span>'+tr('COACH','ENTRENADOR')+'</span> '+metric(f.i)+' <b>'+m.good+' / '+m.n+'</b></summary>'+
    '<div class="ratio26"><i style="width:'+pct+'%"></i></div><p>'+hint(f)+'</p>'+launch(f.i)+'</details>';
  }
  return html+chart(g.book);
 }
 function finish(g){
  const s=g.setGoal;
  const headline=s.met?tr('Goal met','Objetivo cumplido'):s.ended?tr('Set complete','Serie terminada'):tr('Set stopped','Serie interrumpida');
  return '<div class="plan26"><small>'+headline+' · '+g.good+' / '+s.target+'</small><p>'+
   (s.met?tr('See your progress after the next match.','Verás tu progreso tras el próximo partido.'):tr('Try a fresh set or go back to the game.','Prueba otra serie o vuelve al partido.'))+
   '</p></div><div class="pair">'+button('backMatch',tr('Rematch','Revancha'),'start26')+button('focus',tr('New set','Otra serie'))+'</div>';
 }
 return {review,finish,plan,goal};
};
