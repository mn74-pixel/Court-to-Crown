// Player shot chart. Same left/right orientation and zone IDs as Street.zone.
(function(root){
function picker(tr){
 return '<details class="card51"><summary>'+tr('Zone challenge · 5 in 10','Reto por zonas · 5 de 10')+'</summary><p>'+tr('Score from the selected zone. A shot from outside counts as a miss.','Anota desde la zona elegida. Tirar desde fuera cuenta como fallo.')+'</p>'+Street.zones.map((n,i)=>'<button class="drill3" data-do="zone67-'+i+'">'+tr(...n)+'</button>').join('')+'</details>';
}
function chart(rows,tr){
 if(!rows||rows.length!==6)return '';
 const names=[tr('Rim','Aro'),tr('Left mid','Media izq.'),tr('Right mid','Media der.'),tr('Deep left','Triple izq.'),tr('Deep centre','Triple central'),tr('Deep right','Triple der.')];
 const pts=[[160,44],[87,78],[233,78],[50,151],[160,185],[270,151]];
 const shots=rows.map(([made,n],i)=>({made,n,i,miss:n-made}));
 const sum=k=>shots.reduce((a,b)=>a+b[k],0),total=sum('n');
 if(!total)return '';
 const focus=shots.filter(a=>a.miss>0).sort((a,b)=>b.miss-a.miss||a.n-b.n)[0];
 const pct=(m,n)=>Math.round(100*m/n)+'%';
 const rate=pct(sum('made'),total);
 const labels=shots.map(({i,made,n})=>{
  const [x,y]=pts[i],fill=!n?'#26344a':made/n>=.5?'#79f5c4':'#ffca50';
  return '<g transform="translate('+x+' '+y+')"><rect x="-34" y="-16" width="68" height="32" rx="8" fill="'+fill+'"/><text fill="'+(n?'#071322':'#c3d0e4')+'"><tspan x="0" y="-3" font-size="10">'+names[i]+'</tspan><tspan x="0" y="12" font-size="14">'+(n?made+'/'+n:'–')+'</tspan></text></g>';
 }).join('');
 const tip=!focus?tr('Perfect accuracy. Try a new spot.','Sin fallos. Prueba otra posición.'):tr('Next drill · Make 5 shots here','Próximo ejercicio · Anota 5 aquí')+' · '+names[focus.i]+' ('+focus.made+'/'+focus.n+')';
 return '<details open style="margin:14px auto;padding:12px;background:#101d31;color:#f5f8ff;border-radius:14px;max-width:420px"><summary style="cursor:pointer;font-weight:700">'+tr('My shots','Mis tiros')+' · '+sum('made')+'/'+total+' · '+rate+'</summary>'+
 '<svg viewBox="0 0 320 214" style="display:block;width:100%;margin:8px auto" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="700"><path d="M5 210V6H315V210Z M108 6V98H212V6 M16 6V61C51 206 269 206 304 61V6 M131 16H189 M108 98A52 46 0 0 0 212 98" fill="none" stroke="#516781" stroke-width="1.6"/><circle cx="160" cy="22" r="6" stroke="#ff985a" stroke-width="3" fill="none"/>'+labels+'</svg><small>'+tr('Unblocked shots only','Solo tiros sin tapón')+'</small><p style="color:#ffca50;margin:6px 0">'+tip+'</p>'+(focus?'<button class="drill3" data-do="zone67-'+focus.i+'">'+tr('Practice here · 5 in 10','Practica aquí · 5 de 10')+'</button>':'')+'</details>';
}
root.ShotMap={chart,picker};
})(globalThis);
