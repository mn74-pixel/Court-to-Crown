window.Journal=({p,tr,button,esc,S})=>{
 const J=Journey,pad=n=>String(n).padStart(2,'0');
 const labels=()=>tr(['Street respect','Team chemistry','Popularity','Coach trust','Sponsors'],['Respeto','Química','Popularidad','Confianza','Patrocinio']);
 function badge(){
  const i=J.lead(p),n=J.rank(J.points(p)[i]);
  return button('skills32','<span>✦ &nbsp; '+(n?J.roles[i]+' · '+n+'/5':tr('Find your play style','Descubre tu estilo'))+'</span><span>'+tr('Player card','Ficha')+' ›</span>','badge32');
 }
 function player(){
  const points=J.points(p),i=J.lead(p),rank=J.rank(points[i]);
  const actions=tr(['Deep shots','Crossovers','Contests','Rebounds','Passing','Drives & dunks'],['Triples','Cambios','Defensa','Rebotes','Pases','Entradas y mates']);
  const effects=tr(['Wider timing zone beyond the arc','More time to cross','Longer contest window','Better odds on both boards','Safer passes under pressure','More time to finish near the rim'],['Más margen en tiros lejanos','Más tiempo para cambiar','Mayor margen para defender','Más opciones al rebote','Pases más seguros bajo presión','Más margen cerca del aro']);
  const map=k=>points.map((x,j)=>[78+Math.sin(j*Math.PI/3)*k(j),78-Math.cos(j*Math.PI/3)*k(j)].join(',')).join(' ');
  const radar='<svg viewBox="0 0 156 156" aria-hidden="true">'+[12,24,36,48,60].map(r=>'<polygon points="'+map(()=>r)+'" fill="none" stroke="#799bcc65"/>').join('')+'<polygon points="'+map(j=>Math.min(60,8+J.rank(points[j])*10))+'" stroke="#63ffda" stroke-width="2" fill="#04d5ac55"/>'+points.map((_,j)=>'<text fill="'+(j===i?'#ffcd5c':'#d6ecff')+'" x="'+(78+Math.sin(j*Math.PI/3)*72)+'" y="'+(82-Math.cos(j*Math.PI/3)*72)+'" text-anchor="middle" font-size="12">'+pad(j+1)+'</text>').join('')+'</svg>';
  return '<div class="passport32"><div>'+button('tour','‹ '+tr('Career','Carrera')+' &nbsp; / &nbsp; #'+S.av[5],'back32')+'<h2>'+esc(S.name)+'</h2><strong>'+(rank?J.roles[i]+' · '+rank+'/5':tr('Rookie','Novato'))+'</strong><p>'+(rank?effects[i]:tr('Earn 6 XP in one skill.','Gana 6 XP en una habilidad.'))+'</p></div>'+radar+'</div>'+
  '<p class="sub">'+tr('Train or play for XP. Pick one solo bonus.','Gana XP y elige una ventaja en solitario.')+'</p>'+
  '<div class="grid32">'+points.map((x,j)=>{
   const n=J.rank(x),goal=J.thresholds[n];
   return button('pick32-'+j,'<small>'+pad(j+1)+' &nbsp; '+actions[j]+'</small><b>'+J.roles[j]+(n&&i===j?' ✓':'')+'</b><i><em style="width:'+(n===5?100:100*x/goal)+'%"></em></i><small>'+n+'/5 &nbsp; · &nbsp; '+(goal?x+'/'+goal+' XP':'MAX')+'</small>','spec32'+(n&&i===j?' on32':''),!n)
  }).join('')+'</div>'+button('pick32-auto',tr('Auto · strongest skill','Auto · mejor habilidad')+(p.journey.pick<0?' ✓':''),'auto32');
 }
 function event(){
  const i=J.pending(p);if(i<0)return '';
  const [at,sender,title,a,b,...answers]=J.events[i];
  return '<article class="event32"><header><span>● &nbsp; '+sender+'</span><small>GHOST &nbsp; / &nbsp; '+pad(at+1)+'</small></header><h2>'+title+'</h2><p>'+tr(a,b)+'</p>'+
   answers.map(([en,es,delta],k)=>{
    const main=delta.indexOf(Math.max(...delta)),low=delta.indexOf(Math.min(...delta));
    return button('choice32-'+i+'-'+k,'<span>'+tr(en,es)+'<small>'+labels()[main]+' +'+delta[main]+(delta[low]<0?' · '+labels()[low]+' '+delta[low]:'')+([3,4].includes(i)?' · +'+(k?10:4)+' ◈':'')+'</small></span>›','option32');
   }).join('')+'</article>';
 }
 function phone(){
  const j=p.journey;
  const messages=J.events.map(([at,sender,title,a,b,...options],i)=>{
    const ans=j.choices[i];
    return ans<0?'':'<p><small>'+pad(at+1)+' &nbsp; / &nbsp; '+sender+'</small><b>'+title+'</b> · '+tr(a,b)+'<br><em>↳ '+tr(...options[ans].slice(0,2))+'</em></p>';
  }).filter(Boolean).reverse();
  return '<details class="phone32"><summary>'+tr('Phone · Reputation','Móvil · Reputación')+' &nbsp; / &nbsp; '+(messages.length+1)+'</summary>'+
    j.rep.map((n,k)=>'<div><span>'+labels()[k]+'</span><i><em style="width:'+n+'%"></em></i><b>'+n+'</b></div>').join('')+
    '<p>'+tr('60 respect improves crossovers. 60 chemistry protects passes. 60 trust opens Reed’s shooting set and adds 1 skill point per successful drill rep.','60 de respeto mejora los cambios. 60 de química protege los pases. Con 60 de confianza, desbloqueas la serie de Reed y ganas 1 punto más por acierto al entrenar.')+'</p><p>'+tr('50 popularity + 40 sponsor interest unlocks 3 extra credits per new win.','50 de popularidad y 40 de patrocinio dan 3 créditos extra por victoria nueva.')+'</p>'+
    messages.join('')+'<p><small>01 &nbsp; / &nbsp; Marcus Reed</small>'+tr('An injury ended my career. You got cut before yours began. Let’s start GHOST for the players nobody saw. Jay and Malik are in. Leo is our reserve.','Una lesión acabó con mi carrera. Te rechazaron sin darte una oportunidad. Fundemos GHOST para los olvidados. Jay y Malik juegan. Leo será suplente.')+'</p></details>';
 }
 function route(){
  const j=p.journey;
  if(!j.loss||p.round>=27)return '';
  return button(j.route?'regular32':'playin32',j.route?tr('Back to ','Volver a ')+J.clubs[p.round]:tr('Play-in · first to 7 vs ','Repesca · a 7 contra ')+J.challengers[J.chapter(p.round)],'alt32');
 }
 function ending(){
  const i=p.journey.ending;
  if(i<0)return '';
  return '<article class="event32"><small>★ &nbsp; '+tr('LEGACY','LEGADO')+' &nbsp; / &nbsp; '+p.journey.endings.filter(Boolean).length+' / 5</small><h2>'+J.titles[i]+'</h2><p>'+tr(['You kept Jay. The original crew brings gold back to the block.','The cameras follow you from the podium to the street.','You won the world. The friends you left behind watched from home.','With Jay gone, the short-handed crew beat the odds.','Unbeaten. Maximum reputation. Reed hangs your jersey over the old court.'],['Jay se quedó. El equipo original vuelve con el oro.','Las cámaras te siguen del podio a la calle.','Ganaste el mundo. Tus amigos lo vieron desde casa.','Sin Jay, el equipo superó todos los pronósticos.','Invicto y con reputación máxima. Reed cuelga tu camiseta en la pista.'])[i]+'</p></article>';
 }
 return {badge,player,event,phone,route,ending};
};
