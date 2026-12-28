// Session-only touch corrections in crop coordinates. The original, the
// automatic result and the committed strokes stay separate until Apply.
(function(host){
'use strict';
function paint(c,source,s){
 const p=s.points;
 c.save();
 c.globalCompositeOperation=s.restore?'source-over':'destination-out';
 c.strokeStyle=s.restore?c.createPattern(source,'no-repeat'):'#000';
 c.lineCap=c.lineJoin='round';c.lineWidth=s.width;
 c.beginPath();c.moveTo(...p[0]);c.lineTo(p[0][0]+.01,p[0][1]);
 for(let i=1;i<p.length;i++)c.lineTo(...p[i]);
 c.stroke();c.restore();
}
function apply(canvas,data,strokes){
 if(!strokes?.length)return;
 const c=canvas.getContext('2d'),n=canvas.width;
 // Protect the central face so even an accidental swipe can't wipe the mesh.
 c.save();c.beginPath();c.rect(0,0,n,n);c.moveTo(n/2+data.fw*.28,n/2);
 c.ellipse(n/2,n/2,data.fw*.28,data.fh*.28,0,0,Math.PI*2);c.clip('evenodd');
 for(const s of strokes)paint(c,data.pixels,s);
 c.restore();
}
function edit(a,original,light,lang,done){
 const es=lang==='es',t=(en,sp)=>es?sp:en;
 const box=document.createElement('dialog');box.id='edges30';
 box.setAttribute('aria-labelledby','edges30title');
 box.innerHTML='<header><h2 id="edges30title">'+t('Refine edges','Retocar bordes')+'</h2><button id="edgeBg">'+t('Background','Fondo')+'</button></header>'+
 '<p>'+t('Drag along the edge. Lift to check your work.','Pasa el dedo por el borde. Levanta para revisar.')+'</p>'+
 '<canvas id="edgePad" width="768" height="768"></canvas>'+
 '<div><button id="erase30" aria-pressed="true">'+t('Erase','Borrar')+'</button><button id="restore30" aria-pressed="false">'+t('Restore','Restaurar')+'</button><button id="undo30">'+t('Undo','Deshacer')+'</button></div>'+
 '<label>'+t('Brush','Pincel')+'<input type="range" min="3" max="30" value="12"></label>'+
 '<div><button id="cancel30">'+t('Cancel','Cancelar')+'</button><button id="apply30">'+t('Apply','Aplicar')+' ✓</button></div>';
 document.body.append(box);
 const get=id=>box.querySelector('#'+id),pad=get('edgePad'),g=pad.getContext('2d');
 const base=document.createElement('canvas'),n=base.width=base.height=original.width;
 const c=base.getContext('2d'),strokes=(a.strokes||[]).slice();
 let active=null,restore=false;
 function render(point){
  c.clearRect(0,0,n,n);c.drawImage(original,0,0);apply(base,a.data,strokes);
  const bg=light?'#f4f3e8':'#0a1427';
  g.save();g.scale(pad.width/n,pad.height/n);
  g.fillStyle=bg;g.fillRect(0,0,n,n);g.drawImage(base,0,0);
  get('undo30').disabled=!strokes.length;
  if(point){
   const [x,y]=point,X=x<n/2?n-68:68,Y=70;
   g.strokeStyle='#75ffde';g.lineWidth=2;
   g.beginPath();g.arc(X,Y,60,0,Math.PI*2);g.stroke();g.clip();
   g.fillRect(X-60,Y-60,120,120);g.drawImage(base,X-x*3,Y-y*3,n*3,n*3);
   g.beginPath();g.arc(X,Y,strokes.at(-1).width*1.5,0,Math.PI*2);
   g.strokeStyle='#111';g.lineWidth=3;g.stroke();g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke();
  }
  g.restore();
 }
 function move(e){
  if(e.pointerId!==active)return;
  const r=pad.getBoundingClientRect(),p=[(e.clientX-r.left)*n/r.width,(e.clientY-r.top)*n/r.height];
  strokes.at(-1).points.push(p);render(p);
 }
 pad.onpointerdown=e=>{
  if(active!==null||!e.isPrimary||e.button!==0)return;
  active=e.pointerId;pad.setPointerCapture(active);
  strokes.push({restore,width:+box.querySelector('input').value,points:[]});move(e);
 };
 pad.onpointermove=move;
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
  if(e.pointerId===active){active=null;if(e.type==='pointercancel')strokes.pop();render()}
 };
 get('edgeBg').onclick=()=>{light=!light;render()};
 for(const id of ['erase30','restore30'])get(id).onclick=()=>{
  restore=id==='restore30';
  get('erase30').setAttribute('aria-pressed',!restore);
  get('restore30').setAttribute('aria-pressed',restore);
 };
 get('undo30').onclick=()=>{if(active===null){strokes.pop();render()}};
 get('cancel30').onclick=()=>box.close();
 get('apply30').onclick=()=>{if(active===null){a.strokes=strokes;box.close();done()}};
 box.onclose=()=>box.remove();box.showModal();render();
}
host.CourtFace.brush={apply,edit};
})(globalThis);
