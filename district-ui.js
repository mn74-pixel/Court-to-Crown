(function(root){
'use strict';
const D=root.District;
const art=[
 '<path fill="currentColor" d="M17 76l5-44 21-4 14 15 13-9 24 25 43 14q12 4 9 15H20z"/><path fill="#f3f5ec" d="M16 74q60 13 130 6l-2 12H20z"/><path fill="#151d2b" d="M34 47l25 16 24-10-25 21-25-14z"/><path d="M65 47l14-4m-7 11 14-4m-7 11 14-4M25 86h26" stroke="#fff"/>',
 '<rect fill="#152039" x="51" y="23" width="57" height="76" rx="12"/><path fill="currentColor" d="M47 36l7-21h52l7 21zM50 46h60v39H50z"/><path stroke="#fff" d="M69 14v-5h22v5M57 30h46"/><path fill="#121929" d="M90 47L64 68h13l-6 15 25-22H84z"/>',
 '<rect fill="currentColor" x="26" y="24" width="108" height="66" rx="15"/><rect fill="#122037" x="31" y="29" width="98" height="56" rx="11"/><path stroke="currentColor" fill="none" d="M42 70Q76 5 113 62M103 61h17"/><circle fill="#fff" cx="70" cy="39" r="6"/>',
 '<rect fill="currentColor" x="61" y="2" width="38" height="108" rx="10"/><rect fill="#1e2739" stroke="#d7e2ee" x="46" y="21" width="68" height="68" rx="21"/><circle fill="#111929" stroke="currentColor" cx="80" cy="55" r="24"/><path stroke="#fff" d="M80 35v20l13 8"/>',
 '<path fill="none" stroke="currentColor" stroke-width="7" stroke-dasharray="6 3" d="M24 13Q40 67 80 66Q120 67 136 13"/><path fill="currentColor" d="M80 56l22 21-22 23-22-23z"/><path fill="#fff" d="M80 59l-5 15 14 4zM113 53l4 10 10 3-10 3-4 10-3-10-10-3 10-3z"/>',
 '<path fill="currentColor" d="M51 9l18 3q11 22 22 0l18-3q-2 27 16 32v59H35V41Q53 36 51 9z"/><path fill="#152039" d="M64 45h11v33H64zm18 0h16l-6 33H81zM35 86h90v6H35z"/>'
];
const draw=i=>'<svg aria-hidden="true" viewBox="0 0 160 112" style="color:'+D.items[i][3]+'"><ellipse cx="80" cy="101" rx="66" ry="7" fill="#03081066"/><g stroke-width="3" stroke-linejoin="round" transform="rotate(-10 80 56)">'+art[D.items[i][1]]+'</g></svg>';
function ui(p,tr,btn,labels){
 const d=p.district,t=x=>tr(...x);
 let pick=p.kicks;
 const desc=i=>t(D.perks[i]);
 const changes=a=>a.map((v,k)=>v?labels()[k]+' '+(v>0?'+':'')+v:'').filter(Boolean).join(' · ');
 const names=()=>tr(['Handle','Pass','Shoot','Guard'],['Bote','Pase','Tiro','Defensa']);
 function insights(i){
  if(i===9){
   const a=d.shots;
   return a.length?tr('On time','A tiempo')+' '+a.filter(q=>q[0]>1).length+'/'+a.length+' · '+tr('Early','Pronto')+' '+a.filter(q=>q[0]===0).length+' · '+tr('Late','Tarde')+' '+a.filter(q=>q[0]===1).length+' · Ø '+Math.round(a.reduce((n,q)=>n+q[1],0)/a.length)+'°':tr('Take a jump shot.','Haz un tiro.');
  }
  if(i===10)return tr(['Try a pass.','Drive inside.','Try a jumper.','Mix up your attack.'],['Prueba un pase.','Entra en la zona.','Prueba un tiro.','Varía el ataque.'])[D.tendency(d.moves)<0?3:D.tendency(d.moves)];
  if(i===11)return d.sets.map(([k,a,b])=>names()[k]+' '+a+'/'+b).join(' · ')||tr('Finish a drill.','Termina un ejercicio.');
  if(i===13)return d.best.map((n,k)=>names()[k]+' '+n).join(' · ');
  if(i>=18)return tr('Drops','Colecciones')+' × '+d.brand[i-18];
  return '';
 }
 function shelf(){
  const i=pick,[name,c,cost,color]=D.items[i],own=c?d.owned[i]:p.closet[i],active=c===1?d.mix===i:c?d.gear[c]===i:p.kicks===i;
  const busy=c===1&&d.mix>=0,short=!own&&p.coins<cost;
  const title=active?tr('Active','En uso'):busy?tr('Finish your challenge','Termina tu reto'):own?tr('Equip','Usar'):short?tr('Need ','Faltan ')+(cost-p.coins)+' ◈':(c===1?tr('Start challenge','Iniciar reto'):c===5?tr('Launch label','Lanzar marca'):tr('Buy & equip','Comprar y usar'))+' · '+cost+' ◈';
  const notice=c===1?tr('Fictional blends. One in-game challenge at a time.','Batidos ficticios. Un reto virtual a la vez.'):c===5?tr('Your jersey. Only the active label earns royalties.','Tu camiseta. Solo la marca activa genera ingresos.'):tr('Credits earned by playing. No online advantage.','Créditos por jugar. Sin ventaja en línea.');
  return '<div class="cats45">'+D.categories.map((cat,k)=>btn('cat-'+k,t(cat),c===k?'on':'')).join('')+'</div>'+
   '<header class="product45" style="--shine:'+color+'">'+draw(i)+'<small>DISTRICT &nbsp; / &nbsp; '+String(i+1).padStart(2,'0')+'</small><h2>'+name+'</h2><b>'+t(D.categories[c])+' · '+cost+' ◈</b></header>'+
   '<p>'+desc(i)+(c===5?' +3 ◈':c===1?' → +7 ◈':'')+'</p>'+
   (D.effects[i]?'<small>'+tr('Once on purchase','Al comprar')+' · '+changes(D.effects[i])+(own?' ✓':'')+'</small>':'')+
   (active&&insights(i)?'<article>'+insights(i)+'</article>':'')+
   (c===1&&busy?'<b>'+D.items[d.mix][0]+' · '+desc(d.mix)+' · '+d.reps+'/'+D.targets[d.mix-6]+'</b>':'')+
   btn('buy-'+i,title,'main',busy||active||short)+
   (c===1&&busy?btn('drill-'+D.drills[d.mix-6],tr('Practice','Entrenar')+' ↗','',false):'')+
   (active&&c>=2?btn('off-'+c,tr('Unequip','Quitar'),'quiet'):'')+
   '<div class="rack45">'+D.items.map(([n,k,price],j)=>c===k?btn('pick-'+j,draw(j)+n+'<small>'+(j===d.gear[c]||j===d.mix?'✓':d.owned[j]?tr('Owned','Tuyo'):price+' ◈')+'</small>',i===j?'on':''):'').join('')+'</div>'+
   (d.tips?'<aside>'+btn('tips','×')+notice+'</aside>':'');
 }
 function press(){
  const k=D.pending(d),agent=d.history[0],x=D.scenes[k];
  const bonus=i=>tr(['Wins +2 ◈','Two long baskets +2 ◈'],['Victoria +2 ◈','Dos dobles +2 ◈'])[i];
  const line=agent===undefined?'':tr('Agent','Agente')+' · '+D.scenes[0][agent+3][0]+' · '+bonus(agent);
  const title=tr(['Agencies','Press room','Sponsor deal','Double booking','Rivalry','Your label'],['Agencias','Prensa','Patrocinio','Agenda','Rivalidad','Tu marca']);
  const outcome=d.history.reduce((a,b)=>a+b,0);
  return '<article><b>'+tr('Off court','Fuera de pista')+' · '+d.history.length+'/6</b><small>'+line+'</small>'+
   (x?'<strong>'+title[k]+'</strong><p>'+tr(x[1],x[2])+'</p>'+
   (k===2?'<small>'+tr(d.history[1]?'Your solo interview landed an offer.':'The team interview caught a sponsor’s eye.',d.history[1]?'Tu entrevista en solitario trajo una oferta.':'La entrevista del equipo atrajo una oferta.')+'</small>':'')+
   x.slice(3).map(([en,es,delta],j)=>btn('reply-'+(2*k+j),tr(en,es)+'<small>'+changes(delta)+(k===0?' · '+bonus(j):'')+'</small>','choice')).join(''):
   d.history.length===6?'<strong>'+tr(['Locker room legend','Two worlds','Cover star'],['Leyenda del equipo','Dos mundos','Estrella de portada'])[outcome<3?0:outcome===3?1:2]+'</strong>':tr('Finish a career game for the next decision.','Termina un partido de carrera para decidir.'))+
   d.history.map((j,i)=>'<small>✓ '+title[i]+' · '+tr(...D.scenes[i][3+j].slice(0,2))+'</small>').join('')+'</article>';
 }
 function handle(cmd,k){
  if(cmd==='cat')pick=k===1&&d.mix>=0?d.mix:d.gear[k]>=0?d.gear[k]:D.items.findIndex(x=>x[1]===k);
  if(cmd==='pick')pick=k;
  if(cmd==='tips')d.tips=false;
  if(cmd==='buy'&&D.buy(p,k))return '✓ '+D.items[k][0];
  if(cmd==='off'&&k>=2&&k<6)d.gear[k]=-1;
  if(cmd==='reply'&&D.answer(p,k>>1,k%2))return '✓ '+tr(...D.scenes[k>>1][3+k%2].slice(0,2));
  return '';
 }
 function report(g){
  const money=(g.mixBonus||0)+(g.agentBonus||0)+(g.royalty||0);
  const analysis=insights(d.gear[2]);
  return (money?'<b class="gain23">District +'+money+' ◈</b>':'')+(analysis?'<small class="gain23">'+analysis+'</small>':'');
 }
 return {shelf,press,handle,report};
}
ui.hud=(g,p,tr)=>{
 if(g.network||g.studio||g.exhibition)return '';
 const [, ,sensor,watch]=p.district.gear;
 if(g.training){
  if(watch===12&&g.elapsed>=3)return Math.round(g.good*60/g.elapsed)+' / min';
  if(watch===13)return '★ '+p.district.best[Tour.drill.indexOf(g.mode)];
 }else if(!g.attack&&sensor===10&&g.cover45>=0)return tr(['Try pass','Drive','Shoot'],['Pase','Entra','Tiro'])[g.cover45];
 return '';
};
root.DistrictUI=ui;
})(globalThis);
