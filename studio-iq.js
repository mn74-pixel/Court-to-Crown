window.StudioIQ=({$,tr,book,b,page,bind})=>{
 const d=book.data,choices=()=>tr(['Shoot','Pass','Drive','Reset','Screen'],['Tirar','Pasar','Penetrar','Reiniciar','Bloqueo']);
 let situations=[],index=0,scene,answer,elapsed,playing;
 const base={pos:[[0,8.25],[-3.4,6.1],[3.4,6.1]],who:0,side:-1,target:1,score:[5,6],sc:7};
 function setup(error){
  situations=d.history.filter(m=>m.error).map(m=>({...m.error,day:m.day}));
  situations.push({...base,open:true},{...base,k:'passR'},{...base,k:'crossR',side:1,target:2},{...base,drive:1,sc:6},{...base,sc:1});
  if(error)situations.unshift({...error,day:tr('Match','Partido')});
  index=0;show();
 }
 function show(){
  scene=situations[index];
  const a=scene;
  answer=a.sc<=1||a.open?0:a.k?.startsWith('pass')?1:a.k?.startsWith('cross')&&!a.drive?2:a.drive?3:4;
  playing=false;
  const intro=a.day?tr('Your game · ','Tu partido · ')+a.day+'  /  '+tr('Previous play','Jugada anterior')+' · '+choices()[a.k==='shoot'?0:a.k.startsWith('pass')?1:2]:tr('Reed’s practice','Entreno de Reed');
  page('BASKETBALL IQ','<small>'+intro+' · '+a.score.join(' : ')+' · '+a.sc+' s</small><canvas id="iq43" width="640" height="385"></canvas><p>'+tr('Gold has the ball. Read the red defense.','El dorado tiene el balón. Lee la defensa roja.')+'</p><div id="options43">'+b('decide',tr('Start · 2 seconds','Empezar · 2 segundos'),'mint')+b('slowIQ',tr('Untimed','Sin tiempo'))+'</div>');
  draw(-1,0);
 }
 function draw(choice,q){
  const c=$('iq43').getContext('2d'),a=scene;
  c.fillStyle='#153645';c.fillRect(0,0,640,385);c.strokeStyle='#ffffff88';c.lineWidth=3;
  c.strokeRect(232,0,176,206);c.beginPath();c.arc(320,52,244,0,Math.PI);c.stroke();
  c.strokeStyle='#ff8250';c.beginPath();c.arc(320,52,11,0,7);c.stroke();
  const dot=(x,y,r,k)=>{c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
  const xy=a.pos.map(([x,z])=>[320+x*36,52+z*36]),o=xy[a.who],end=xy[a.target],dir=a.side;
  const lane=[o[0]+dir*68,Math.max(84,o[1]-107)];
  const to=[[320,52],end,lane,[320,347],[o[0]+dir*35,o[1]-44]];
  const interpolate=(x,y,t)=>x.map((v,i)=>v+(y[i]-v)*t);
  const target=to[choice]||o;
  if(choice>=0){
   c.lineWidth=6;c.setLineDash([9,9]);c.strokeStyle=choice===answer?'#72ffd7':'#ffc35e';
   c.beginPath();c.moveTo(...o);c.lineTo(...target);c.stroke();c.setLineDash([]);
  }
  xy.forEach(([x,y],i)=>{
   const owns=i===a.who;
   const def=owns?[x+(answer===2?-dir*44:18),y-(answer===0?94:49)]:[x+(i===a.target&&answer===1?-dir*89:18),y-37];
   const cut=choice>=0&&choice!==answer&&owns?interpolate(def,interpolate(o,target,.54),q):def;
   dot(...cut,16,'#ff694f');
   const pos=choice===4&&i===a.target?interpolate([x,y],target,q):owns&&[2,3].includes(choice)?interpolate([x,y],target,q):[x,y];
   dot(...pos,17,owns?'#ffcd56':'#76ffe1');
  });
  const ball=choice===4?o:interpolate(o,target,q*(choice===answer?1:.54));
  dot(ball[0],ball[1]-10,8,'white');
 }
 function play(timed){
  playing=true;elapsed=0;
  $('options43').innerHTML='<progress value="2" max="2" id="time43" '+(timed?'':'hidden')+'></progress><div class="s43pair">'+choices().map((n,i)=>b('iq'+i,n)).join('')+'</div>';
  if(timed)bind(null,dt=>{elapsed+=dt;$('time43').value=Math.max(0,2-elapsed);if(elapsed>=2)finish(-1)});
 }
 function finish(k){
  if(!playing)return;playing=false;
  if(k===answer){d.iq++;book.save()}
  const advice=tr(['Release now. The defender is deep or the clock is expiring.','Use the open wing. The defender left a passing lane.','Drive away from the defender’s front foot.','The lane is closed. Back out for a new angle.','Ask for a screen before turning the corner.'],
   ['Tira ya. Hay espacio o se acaba el tiempo.','Busca el ala libre. Hay línea de pase.','Ataca el lado libre del defensor.','Se cerró la zona. Sal para buscar otro ángulo.','Pide un bloqueo antes de penetrar.']);
  let t=0;
  $('options43').innerHTML='<strong id="read43"></strong><p id="advice43"></p>'+b('nextIQ',tr('Next play','Otra jugada'),'mint')+b('redoIQ',tr('Retry','Repetir'));
  const line=$('read43');
  function animate(dt){
   t+=dt;
   const compare=t>1.12||k<0||k===answer;
   const shown=compare?answer:k;
   line.textContent=(k===answer?'✓ ':k<0?'0 s · ':'')+(compare?'REED':tr('YOU','TÚ'))+' / '+choices()[shown];
   draw(shown,Math.min(1,(compare&&k!==answer&&k>=0?t-1.12:t)*1.3));
   if(compare)$('advice43').textContent=advice[answer];
   if(t>2.2)bind();
  }
  bind(null,animate);animate(0);
 }
 return (k,error)=>{
  if(k==='brain')setup(error);
  else if(k==='decide'||k==='slowIQ')play(k==='decide');
  else if(k==='nextIQ'){index=(index+1)%situations.length;show()}
  else if(k==='redoIQ')show();
  else if(/^iq[0-4]$/.test(k))finish(+k.at(-1));
  else return false;
  return true;
 };
};
