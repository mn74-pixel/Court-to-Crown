// The same local cutout drives the full-size fitting preview and small jersey cards.
window.Uniform=(()=>{
 const tag='<canvas class="uniform29" width="360" height="400" aria-hidden="true"></canvas>';
 function paint(canvas,image,av,club){
  const c=canvas.getContext('2d'),color=World.JERSEY[av[3]],ink=[2,3].includes(av[3])?'#111c31':'#fff8e4';
  c.save();c.scale(2,2);c.clearRect(0,0,180,200);
  const grad=(x,y,X,Y,...colors)=>{
   const g=c.createLinearGradient(x,y,X,Y);
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  };
  function path(d,fill,line,width){
   const p=new Path2D(d);
   if(fill){c.fillStyle=fill;c.fill(p)}
   if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p)}
  }
  c.fillStyle=grad(0,0,180,200,'#283e61','#0c192c','#112744');c.fillRect(0,0,180,200);
  c.fillStyle=grad(0,0,180,0,color+'c2',color+'08');
  for(let i=0;i<5;i++){c.save();c.translate(i*29,0);c.fill(new Path2D('M0 0H19L-42 168H-61Z'));c.restore()}
  const glow=c.createRadialGradient(90,83,4,90,83,96);
  glow.addColorStop(0,'#defaffaa');glow.addColorStop(1,'#4599c300');c.fillStyle=glow;c.fillRect(0,0,180,200);
  const m=image?.meta;
  const tone=m?'rgb('+m.skin.join(',')+')':'#263752';
  const rgb=m?'rgb('+(m.tone||m.skin).join(',')+')':'#41577b';
  path('M70 87H110L113 113L154 126Q171 130 176 163L181 200H-1L4 163Q9 130 26 126L67 113Z',grad(0,0,176,0,tone,rgb,tone,rgb,tone));
  path('M69 94H111L114 118L90 135L66 118Z',grad(0,95,0,132,'#170c13bd','#210c0900'));
  const jersey='M33 123L65 111Q90 150 115 111L147 123Q135 158 166 188L169 201H11L14 188Q45 158 33 123Z';
  path(jersey,color);
  path(jersey,grad(12,0,164,0,'#040c26a8','#ffffff20','#0f041117','#0000003a','#fff2','#050219aa'));
  path('M38 122Q48 161 17 191M142 122Q132 161 163 191M66 112Q90 151 114 112',null,ink,4);
  path('M58 115Q90 163 122 115M45 124Q55 159 23 196M135 124Q125 159 157 196',null,ink,1.3);
  c.textAlign='center';c.fillStyle=ink;c.font='16px Anton,sans-serif';c.fillText((club||'G H O S T').toUpperCase(),90,156,86);
  c.font='41px Anton,sans-serif';c.fillText(String(av[5]),90,196,63);
  if(m){
   const C=image.sheet.width/(image.photo?1:3);
   const scale=Math.min(265,104/Math.max(.25,m.chin[1]),80/Math.max(.15,m.chin[1]-m.top),111/Math.max(.25,m.fw));
   const x=90-scale*(m.brow[0]+m.chin[0])/2,y=109-scale*m.chin[1];
   c.shadowColor='#080c22aa';c.shadowBlur=10;c.shadowOffsetY=5;
   c.drawImage(image.sheet,0,0,C,C,x,y,scale,scale);
  }else{
   c.beginPath();c.ellipse(90,63,38,49,0,0,Math.PI*2);c.fillStyle='#13243e';c.fill();
   c.strokeStyle='#94f5ed';c.lineWidth=2;c.setLineDash([5,4]);c.stroke();c.setLineDash([]);
   path('M75 64H105M90 49V79',null,'#94f5ed',5);
  }
  c.restore();
 }
 function render(S,face,preview,club){
  for(const canvas of document.querySelectorAll('canvas.uniform29')){
   const fitting=canvas.closest('#fitting29');
   const img=fitting?preview:face;
   if(img||fitting)paint(canvas,img,S.av,club);
  }
  const inStudio=document.getElementById('studio');
  if(!inStudio.hidden)inStudio.querySelector('#stylePick').after(document.getElementById('fitting29'));
  else document.getElementById('playerPhoto').prepend(document.getElementById('fitting29'));
  const tr=(en,es)=>S.lang==='es'?es:en;
  document.getElementById('fitName29').textContent=S.name+' · #'+S.av[5];
  document.getElementById('fitLabel29').textContent=tr('PLAYER CARD','FICHA DE JUGADOR');
  document.getElementById('fitDesc29').textContent=preview?preview.photo?tr('Photo · This session only','Foto · Solo esta sesión'):tr('Cartoon · Saved locally when confirmed','Dibujo · Al confirmar se guarda aquí'):tr('Choose a front-facing photo. Preview your jersey here.','Elige una foto frontal. Aquí verás tu camiseta.');
 }
 return {tag,render};
})();
