/* Each level keeps just its own floor, stands and lighting in GPU memory. */
window.CourtArena=({scene,floor,sun,tex,street,extras})=>{
 const T=THREE,root=new T.Group(),yard=floor.material.map;
 scene.add(root);
 let last='',seed,stream,lights=[],ticker,confetti;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 const put=(geo,props,y=0,z=5.5,x=0)=>{
  const o=new T.Mesh(geo,new T.MeshBasicMaterial(props));o.position.set(x,y,z);root.add(o);return o;
 };
 function band(r,y,h,top,map,repeats=1){
  const g=new T.CylinderGeometry(top,r,h,80,1,true);
  // Reverse horizontal UVs to read from court level.
  map.wrapS=T.RepeatWrapping;map.repeat.x=-repeats;map.offset.x=.5;
  return put(g,{map,side:T.BackSide},y+h/2);
 }
 function hardwood(n,a,base,name){
  return tex(1536,1536,(c,w)=>{
   c.scale(64,64);c.translate(12,4);c.fillStyle=base;c.fillRect(-12,-4,24,24);
   for(let j=0;j<90;j++){
    const z=-1.6+j*.16;
    for(let x=-7.5;x<7.5;){
     const d=Math.min(7.5-x,.45+rnd()*2.2);
     c.fillStyle='hsl('+(30+6*rnd())+' 60% '+(58+16*rnd())+'%)';c.fillRect(x,z,d,.164);
     c.fillStyle='#70441755';c.fillRect(x,z,d,.012);c.fillRect(x,z,.012,.16);
     for(let k=0;k<4;k++){c.fillStyle=rnd()>.5?'#5c240e17':'#fff9cf38';c.fillRect(x,z+rnd()*.154,rnd()*d,.012)}
     x+=d;
    }
   }
   c.fillStyle=base;c.fillRect(-2.45,-1.6,4.9,5.8);
   c.strokeStyle=a;c.lineWidth=.14;c.strokeRect(-7.65,-1.75,15.3,14.7);
   c.strokeStyle='#fff9ed';c.lineWidth=.063;c.strokeRect(-7.5,-1.6,15,14.4);c.strokeRect(-2.45,-1.6,4.9,5.8);
   c.beginPath();c.arc(0,4.2,1.8,0,Math.PI);c.stroke();
   c.beginPath();c.setLineDash([.25,.25]);c.arc(0,4.2,1.8,Math.PI,2*Math.PI);c.stroke();c.setLineDash([]);
   c.beginPath();c.arc(0,0,1.3,0,Math.PI);c.stroke();
   c.strokeStyle=base;c.beginPath();c.moveTo(-6.60,-1.6);c.lineTo(-6.60,1.415);c.arc(0,0,6.75,Math.PI-.211,.211,true);c.lineTo(6.6,-1.6);c.stroke();
   for(const side of [-1,1])for(const z of [.2,1.1,2.1,3.05])c.fillRect(side*2.45,z,side*.18,.05);
   c.translate(0,9.7);c.scale(1/64,1/64);
   c.textAlign='center';c.fillStyle=base;c.font='900 72px Helvetica,Arial';c.fillText(name,0,0,670);
   c.strokeStyle=base;c.lineWidth=4;c.beginPath();c.moveTo(-220,18);c.lineTo(220,18);c.stroke();
   c.fillStyle=base;c.font='bold 22px Helvetica';c.fillText('G H O S T    /    C O U R T',0,50);
   c.resetTransform();const gr=c.createLinearGradient(0,0,w,0);
   for(let j=0;j<=10;j++)gr.addColorStop(j/10,j%2?'#ffffdd21':'#ffffff00');
   c.fillStyle=gr;c.fillRect(0,0,w,w);
  })
 }
 function audience(n,a,b){
  return tex(2048,512,(c,w,h)=>{
   c.fillStyle='#060b17';c.fillRect(0,0,w,h);
   const shirt=[b,b,b,'#48608b','#313c59','#172447','#6c758b','#201833',a,'#eee4cd'];
   for(let j=0;j<11;j++){
    let y=j*46+23;
    c.fillStyle='#2d3753';c.fillRect(0,y+23,w,2);
    for(let i=0;i<64;i++){
     let x=i*32+rnd()*6,dy=y+rnd()*9;
     if(i%16<2){c.fillStyle=j%2?a:'#778292';c.fillRect(x,dy,32,3);continue}
     if(rnd()>[0,0,.49,.83,.99][n])continue;
     c.fillStyle=pick(['#b68364','#714137','#f2ba8b','#9c6154']);c.beginPath();c.arc(x,dy-9,8,0,7);c.fill();
     c.fillStyle=pick(['#332225','#160e10','#bd7333']);c.beginPath();c.arc(x,dy-11,9,Math.PI,6.29);c.fill();
     c.fillStyle=pick(shirt);c.beginPath();if(c.roundRect)c.roundRect(x-14,dy,28,30,7);else c.rect(x-14,dy,28,30);c.fill();
     if(rnd()<.18){c.strokeStyle=c.fillStyle;c.lineWidth=6;c.beginPath();c.moveTo(x-15,dy-15);c.lineTo(x-9,dy+12);c.lineTo(x+10,dy+10);c.lineTo(x+16,dy-20);c.stroke()}
     if(n>=3&&rnd()<.09){c.fillStyle='#ffffff';c.fillRect(x-3,dy-25,5,5)}
    }
   }
   const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#03081ad9');g.addColorStop(1,'#0b152849');c.fillStyle=g;c.fillRect(0,0,w,h);
  });
 }
 function select(n,l,caption=""){
  if(last===n+l+caption)return;last=n+l+caption;seed=76+n;stream=null;lights=[];ticker=confetti=null;
  root.traverse(o=>{if(o.material){o.material.map?.dispose();o.material.dispose();o.geometry.dispose()}});root.clear();
  if(floor.material.map!==yard)floor.material.map.dispose();
  for(const o of street)o.visible=n===0;
  for(const o of extras)o.visible=false;
  scene.fog.color.set(n?'#07102b':'#c8604a');scene.fog.near=n?18:26;scene.fog.far=n?56:95;
  sun.color.set(n?'#fff5ee':'#ffd6a4');sun.intensity=n?1.06:.82;
  floor.material.color.set(n?'#ffffff':'#b6aca8');
  if(!n){
   floor.material.map=tex(1024,1024,(c,w)=>{
    c.drawImage(yard.image,0,0,w,w);c.fillStyle='#373c43a8';c.fillRect(0,0,w,w);
    for(let i=0;i<42000;i++){c.fillStyle=rnd()>.45?'#ffffff16':'#070d1d2b';c.fillRect(rnd()*w,rnd()*w,1+rnd()*2,1+rnd())}
    for(let i=0;i<14;i++){let x=rnd()*w,y=rnd()*w;c.beginPath();c.moveTo(x,y);for(let j=0;j<18;j++)c.lineTo(x+=rnd()*18-8,y+=rnd()*15);c.lineWidth=1;c.strokeStyle='#09091188';c.stroke()}
   });return;
  }
  const a=['','#ff754b','#42dbe2','#c092ff','#ffd368'][n],b=['','#154369','#103555','#281459','#111d3b'][n];
  const title=caption||(l==='es'?['','CLUB','CUARTOS','SEMIFINAL','LA FINAL']:['','CLUB','QUARTERFINALS','SEMIFINALS','THE FINAL'])[n];
  floor.material.map=hardwood(n,a,b,title);
  const sign=(text,invert)=>tex(1024,128,(c,w,h)=>{
   c.fillStyle=invert?a:b;c.fillRect(0,0,w,h);c.fillStyle=invert?b:a;
   for(let j=-1;j<3;j++){c.beginPath();c.moveTo(20+j*44,h);c.lineTo(80+j*44,0);c.lineTo(106+j*44,0);c.lineTo(46+j*44,h);c.fill()}
   c.font='italic 900 79px Helvetica, Arial';c.textAlign='center';c.fillText(text,594,93,790);
   c.fillRect(0,0,w,5);c.fillRect(0,h-5,w,5);
   c.fillStyle='#00000032';for(let j=0;j<128;j+=4)c.fillRect(0,j,w,1);
  });
  // The high half-court camera sits at 8.35 metres.
  const roof=n===1?10:Math.max(10.5,7.8+(n-2)*4.8);
  put(new T.CylinderGeometry(33,33,.25,48),{color:0x091121},roof);
  if(n===1){
   const wall=tex(1024,1024,(c,w)=>{
    c.fillStyle='#a1b3c2';c.fillRect(0,0,w,w);
    for(let i=0;i<50;i++){c.fillStyle='#1b2c4540';c.fillRect(0,i*22,w,1)}
    c.fillStyle=b;c.fillRect(0,695,w,330);c.fillStyle=a;c.fillRect(0,659,w,20);
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
     c.fillStyle='#152642';c.fillRect(50+i*155,115+j*100,157,102);c.fillStyle=j===0?'#99ccfa':j===1?'#c5edff':'#fff5c7';c.fillRect(56+i*155,121+j*100,145,90)}
    c.fillStyle='#203452';c.fillRect(0,0,25,w);c.fillStyle='#fcfcf6';c.font='italic 900 100px Helvetica';c.textAlign='center';c.fillText('GHOST COURT',512,584,900);
    for(let j=0;j<12;j++){c.fillStyle='#04112060';c.fillRect(84*j,695,4,329)}
   });
   band(11.5,-.05,10.2,11.5,wall,8);
   for(let i=-1;i<=1;i++)put(new T.BoxGeometry(21,.25,.25),{color:0x263957},8.2,5.5+i*5);
  }else{
   band(11.6,-.1,1.15,11.6,sign('GHOST COURT',false),10);
   let radius=11.8,y=1;
   for(let i=0;i<n-1;i++){
    band(radius,y,3.9,radius+4,audience(n,a,b),4+i);
    y+=3.88;radius+=4;
    const ring=band(radius-.13,y,.96,radius-.13,sign(i%2?'GHOST COURT':title,i%2===0),12+i*4);
    if(i===0)ticker=ring;y+=.94;
   }
   band(radius,y,roof-y+.1,radius,sign('★   G C   ★',false),8);
  }
  const ht=n===1?7.4:5.7+(n-2)*1.25,ra=n===1?8:11.2;
  for(let i=0;i<(n===1?6:14);i++){
   const k=(i+.5)*Math.PI*2/(n===1?6:14),X=ra*Math.sin(k),Z=ra*Math.cos(k);
   const lamp=tex(256,128,c=>{
    const g=c.createRadialGradient(128,64,5,128,64,93);g.addColorStop(0,'#ffffffaa');g.addColorStop(.36,a+'60');g.addColorStop(1,a+'00');c.fillStyle=g;c.fillRect(0,0,256,128);
    c.fillStyle='#ffffff';for(let u=0;u<6;u++)for(let v=0;v<2;v++)c.fillRect(83+15*u,53+12*v,12,9)
   });
   const p=put(new T.PlaneGeometry(5.4,2.7),{map:lamp,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending},ht,5.5+Z,X);
   p.lookAt(0,2,5.5);lights.push(p);
  }
  if(n===4){
   // Cut metal championship pennants, flying gold paper beyond the court.
   for(let i=0;i<12;i++){
    const f=i*Math.PI/6,ban=tex(256,512,(c,w,h)=>{
     c.fillStyle=a;c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,510);c.lineTo(128,432);c.lineTo(0,510);c.fill();
     c.fillStyle=b;c.fillRect(12,12,232,396);c.fillStyle=a;
     c.beginPath();c.moveTo(42,150);c.lineTo(93,201);c.lineTo(128,124);c.lineTo(163,201);c.lineTo(214,150);c.lineTo(194,260);c.lineTo(62,260);c.fill();c.fillRect(62,274,132,12);
     c.font='900 62px Helvetica';c.textAlign='center';c.fillText('GC',128,366)
    });
    const panel=put(new T.PlaneGeometry(2.4,4.7),{map:ban,alphaTest:.5},9.9,5.5+14*Math.cos(f),14*Math.sin(f));panel.lookAt(0,9.9,5.5);
   }
   stream=new Float32Array(540);
   for(let j=0;j<540;j+=3){const k=rnd()*6.28;stream[j]=Math.cos(k)*9;stream[j+1]=rnd()*11;stream[j+2]=5.5+Math.sin(k)*9}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(stream,3));
   confetti=new T.Points(geo,new T.PointsMaterial({color:a,size:.065}));root.add(confetti);
  }
 }
 function update(s){
  if(s.calm)return;
  if(ticker)ticker.rotation.y=s.t*.019;
  for(const p of lights)p.material.opacity=.83+.17*(1-s.beat);
  if(confetti){confetti.rotation.y=s.t*.05;confetti.position.z=5.5*(1-Math.cos(confetti.rotation.y));confetti.position.x=-5.5*Math.sin(confetti.rotation.y);
   for(let i=1;i<540;i+=3)stream[i]=11-((i*3.93+s.t*1.35)%11);
   confetti.geometry.attributes.position.needsUpdate=true}
 }
 return {select,update};
};
