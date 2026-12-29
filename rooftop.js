// Paint the roof and the evening sky into the existing atlases. No animation
// loop, extra light sources or network assets. Units on the floor are metres.
(function(root){
'use strict';
function blend(c,x,y,u,v,colors){
 const g=c.createLinearGradient(x,y,u,v);
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
}
function shine(c,x,y,w,h,tint){
 c.save();c.translate(x,y);c.scale(w,h);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,tint);g.addColorStop(1,tint.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function polygon(c,d,color){
 c.fillStyle=color;c.beginPath();c.moveTo(d[0],d[1]);
 for(let i=2;i<d.length;i+=2)c.lineTo(d[i],d[i+1]);
 c.closePath();c.fill();
}
function badge(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r,r);
 const emblem=globalThis.document?.getElementById('ctcMark');
 if(emblem?.naturalWidth){c.drawImage(emblem,-1,-1,2,2);c.restore();return}
 const ink='#133952',mint='#73eadb';
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  for(let n=0;n<3;n++){
   const h=-.45+n*.33,a=2.18-.38*n;
   polygon(c,[.6,h+.13,a,h-.19,a-.25,h+.11,.62,h+.38],n===0?'#ffd18c':mint);
  }
  c.restore();
 }
 c.beginPath();c.arc(0,0,.91,0,Math.PI*2);c.fillStyle=ink;c.fill();
 c.lineWidth=.055;c.strokeStyle='#faf3c6';c.stroke();
 c.rotate(-.43);
 c.beginPath();c.arc(0,0,.76,0,Math.PI*2);c.clip();
 c.fillStyle=blend(c,0,-.8,0,.8,['#ffe3a3','#ff9849','#ff6646']);c.fill();
 c.beginPath();c.moveTo(-1,0);c.lineTo(1,0);c.moveTo(0,-1);c.lineTo(0,1);
 for(const d of [-1,1]){
  c.moveTo(-.9,d*.186);c.bezierCurveTo(-.41,d*.18,-.34,d*.67,-.34,d*1);
  c.moveTo(.9,d*.186);c.bezierCurveTo(.41,d*.18,.34,d*.67,.34,d*1);
 }
 c.lineWidth=.061;c.strokeStyle=ink;c.stroke();c.restore();
}
function floor(c,rect){
 const tau=Math.PI*2;
 rect(-12,-4,24,24,blend(c,0,-4,0,18,['#18223c','#315577','#14273d']));
 rect(-7.5,-1.6,15,14,blend(c,-6,-2,7,10,['#275878','#1f526b','#173353']));
 c.save();c.beginPath();c.rect(-7.5,-1.6,15,14);c.clip();
 c.beginPath();c.moveTo(-6.6,-1.6);c.arc(0,0,6.75,Math.PI-.211,.211,true);c.lineTo(6.6,-1.6);
 c.fillStyle=blend(c,-6,-1,6,6,['#3dc2b4','#24868e','#23597c']);c.fill();
 c.lineWidth=.39;c.strokeStyle='#78efcf34';c.stroke();
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1);
  for(let j=0;j<3;j++){
   const v=1.2+j*.24;
   polygon(c,[2.45,v,6.6,v-1.6,6.6,v-1.53,2.45,v+.07],'#7bf3da40');
  }
  polygon(c,[2.46,4.2,6.6,1.9,5.75,3.55,2.46,4.85],'#07355b20');
  for(let j=0;j<6;j++)rect(6.88,1.16+j*.47,.42,.045,'#72bfbf77');
  c.restore();
 }
 rect(-2.45,-1.6,4.9,5.8,blend(c,0,-1.6,0,4.2,['#11263e','#143554','#225477']));
 rect(-2.37,-1.58,4.74,.19,'#ffb154');
 for(const sign of [-1,1]){
  for(let i=0;i<5;i++){
   const x=sign*(1.64+i*.16);
   rect(x,-1.37,sign*.044,5.56,'#86dac322');
  }
  rect(2.31*sign,-1.36,.063*sign,5.52,'#60d7c6');
  for(let i=0;i<4;i++)rect(2.31*sign,.14+i*.949,.063*sign,.16,'#ffe8a5');
 }
 c.beginPath();c.arc(0,0,1.30,0,tau);c.fillStyle='#061d34a0';c.fill();
 c.lineWidth=.095;c.strokeStyle='#faac5c';c.stroke();
 c.beginPath();c.arc(0,4.2,1.78,0,tau);c.fillStyle='#152f49b5';c.fill();
 badge(c,0,4.2,.72);
 c.fillStyle='#9adee7aa';c.textAlign='center';c.save();c.translate(0,8.35);c.scale(.01,.01);c.font='400 68px Anton,Impact,sans-serif';
 c.fillText('COURT TO CROWN',0,0,410);c.restore();
 // Narrow joints in the acrylic surface and long slanting fence shadows.
 for(let x=-7.5;x<=7.5;x+=1.5)rect(x,-1.6,.013,14,'#001c3430');
 for(let y=-1.6;y<=12.4;y+=1.5)rect(-7.5,y,15,.013,'#001c342b');
 for(let i=-9;i<=9;i+=2.4)polygon(c,[i,-1.6,i+.085,-1.6,i+1.94,2.84,i+1.81,2.84],'#08254437');
 polygon(c,[-8,2.74,7.5,2.74,7.5,2.85,-8,2.85],'#08254428');
 c.restore();
 c.save();c.transform(1,0,.31,1,0,0);
 shine(c,-4,-1.2,7,8,'#ffad603c');shine(c,4.72,-.74,4,10,'#72cfff2b');
 for(let i=0;i<6;i++)shine(c,-4+i*1.35,-1.7,.3,4,'#ffe39d23');
 c.restore();
}
function rails(c,w,h){
 c.save();c.scale(w/1024,h/64);
 c.fillStyle=blend(c,0,0,0,64,['#276784','#162c49','#0d1d39']);c.fillRect(0,0,1024,64);
 for(let i=0;i<4;i++){
  const x=i*256;
  c.save();c.translate(x+128,31);
  c.transform(1,0,-.18,1,0,0);
  for(const s of [-1,1]){
   c.save();c.scale(s,1);
   for(let j=0;j<3;j++){
    const a=85+j*12;
    polygon(c,[a,-15,a+6,-15,a+17,0,a+6,15,a,15,a+11,0],['#ffb55e','#6de9c9','#387e97'][j]);
   }
   c.restore();
  }
  if(i===1||i===2){badge(c,0,0,21);c.restore();continue}
  c.textAlign='center';c.textBaseline='middle';c.font='400 25px Anton,Impact,sans-serif';
  c.fillStyle='#def1e8';c.fillText('COURT TO',-34,1,62);
  c.fillStyle='#91ffe7';c.fillText('CROWN',36,1,65);c.restore();
 }
 for(let i=0;i<1024;i+=64){
  c.fillStyle='#09152d88';c.fillRect(i,4,1,50);c.fillStyle='#87b1bc44';c.fillRect(i+1,4,1,50);
 }
 c.fillStyle='#64e5d0';c.fillRect(0,1,1024,2);
 c.fillStyle='#ffb05e';c.fillRect(0,57,1024,1.8);c.restore();
}
function dusk(c,w,sx,sy){
 c.save();
 // Each bank has an illuminated lip and a cool folded upper edge.
 const bank=(x,y,width,height,opacity)=>{
  c.save();c.translate(x,y);c.scale(width/400,height/80);c.globalAlpha=opacity;
  c.beginPath();c.moveTo(0,5);
  c.bezierCurveTo(84,-3,79,-19,114,-13);
  c.bezierCurveTo(144,-35,150,-30,169,-33);
  c.bezierCurveTo(176,-44,194,-43,215,-56);
  c.quadraticCurveTo(226,-64,236,-56);c.quadraticCurveTo(260,-57,269,-42);
  c.bezierCurveTo(295,-50,323,-33,329,-22);
  c.quadraticCurveTo(365,-27,401,-6);
  c.bezierCurveTo(255,1,211,12,120,7);c.closePath();
  c.fillStyle=blend(c,0,-70,0,10,['#7847787e','#a4537390','#e87683','#ffbc78']);c.fill();
  c.clip();shine(c,156,-6,99,26,'#ffe59099');
  for(let i=0;i<14;i++){
   const a=45+(i*71)%265,b=2-i*3;
   polygon(c,[a,b,a+94,b-5,a+32,b],'#ffe7c344');
  }
  c.restore();
 };
 for(const [x,y,a,b] of [[85,352,400,105],[486,399,336,55],[886,316,422,94],[1130,435,270,43],[1500,346,351,92],[1901,395,560,56],[2460,321,496,99]]){
  bank(x,y,a,b,.65);bank(x+a*.35,y+18,a*.65,b*.32,.5);
 }
 shine(c,sx,sy,207,69,'#ffb26592');
 for(let i=0;i<156;i++){
  const x=(i*491.7)%w,y=88+(i*17.27)%190;
  c.fillStyle=i%8?'#dceaff66':'#fff4d684';c.fillRect(x,y,1.36,1.36);
  if(i%8===0)shine(c,x,y,6,6,'#ffe7bc77');
 }
 c.restore();
}
root.Rooftop={floor,rails,dusk,shine};
})(globalThis);
