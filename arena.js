/* Each level keeps just its own floor, stands and lighting in GPU memory. */
// Each row gives the location, accent and paint under the rim.
const careerCourts=[
 ['Sunset Row','#ffc450','#18324a'],['Grove Park','#ffe693','#153f48'],['East Bridge','#4dfaff','#212052'],
 ['Foundry','#ff8146','#542932'],['Ice House','#74efff','#16476a'],['Varsity Hall','#fff19c','#155044'],
 ['Shipyard','#5ccbed','#193154'],['Ironworks','#ffca87','#5a2632'],
 ['Dock Nine','#66edce','#0c464b'],['Metro Dome','#fd819d','#531535'],['Crown Hall','#ffa83b','#162d57'],
 ['Amber Deck','#ffe38a','#732339'],['Midnight Rose','#ff7b99','#423269'],['Baltic Dome','#70d7ff','#152749'],['Velvet Court','#6dfff5','#004141'],['Spree','#ff9f4b','#512b14'],['Danube Hall','#f998ff','#452365'],
 ['Neon Bay','#ff8097','#492248'],['Neon Heights','#93ebff','#2c215b'],
 ['Pier 33','#ffc762','#482541'],['Crossline','#70edce','#193c45'],
 ['Gold City','#ffd76a','#6d4014'],['Marina Lights','#80efff','#122c55'],
 ['Sunburst','#ffa072','#602633'],['Island Dome','#e4fb64','#1c3246'],
 ['Harbour Hall','#68f3ff','#1e3472'],['Skywire','#ed88ff','#2d2950'],
 ['Summit','#ff5e55','#441326'],['Canal Lights','#ffbe57','#771b39'],['Crownlight','#ffd368','#111d3b']
];
window.CourtArena=({scene,floor,sun,tex,street,extras})=>{
 const T=THREE,root=new T.Group(),yard=floor.material.map;
 scene.add(root);
 // Independent of the backdrop so signs remain on photographed courts.
 const signs=new T.Group();scene.add(signs);
 let campaigns={},refresh=null;
 if(typeof location!=='undefined'&&/^https?:$/.test(location.protocol)&&typeof fetch==='function'){
  fetch('./models/sponsors.json',{cache:'no-store'}).then(r=>r.ok?r.json():{}).then(c=>{campaigns=c||{};refresh?.()}).catch(()=>{});
 }
 function sponsors(round,indoor){
  signs.clear();refresh=null;
  if(round<0)return;
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=144;
  const c=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map:texture,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const geo=new T.PlaneGeometry(1,1);
  function panel(x,y,z,w,flat=false){
   const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,w*.1875,1);
   if(flat)m.rotation.x=-Math.PI/2;signs.add(m)
  }
  for(const s of [-1,1])panel(s*4.45,indoor?.52:.51,-2.36,indoor?5.4:4.85);
  panel(3.9,.012,2.1,2.12,true);panel(0,.66,-1.69,1.14);
  refresh=()=>{
   const cfg=campaigns[round]||campaigns.default||{};
   c.fillStyle='#101629';c.fillRect(0,0,768,144);
   c.fillStyle=/^#[0-9a-f]{6}$/i.test(cfg.tint)?cfg.tint:'#ffc53d';
   c.fillRect(0,0,14,144);c.fillRect(754,0,14,144);c.textAlign='center';c.font='900 82px sans-serif';
   c.fillText(String(cfg.label||'COURT TO CROWN').slice(0,30),384,102,696);texture.needsUpdate=true;
   if(/^models\/[a-z0-9_-]+\.(png|webp)$/i.test(cfg.image)){
    const img=new Image();img.onload=()=>{if(mat===signs.children[0]?.material){c.drawImage(img,0,0,768,144);texture.needsUpdate=true}};img.src=cfg.image;
   }
  };refresh()
 }
 let lastBasket,cheerAt=-10,volume=1;
 let fans=[],clockPanel,digits, last='',seed,stream,lights=[],ticker,confetti;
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
 function hardwood(n,a,base,name,style){
  return tex(1536,1536,(c,w)=>{
   c.scale(64,64);c.translate(12,4);c.fillStyle=base;c.fillRect(-12,-4,24,24);
   for(let j=0;j<90;j++){
    const z=-1.6+j*.16;
    for(let x=-7.5;x<7.5;){
     const d=Math.min(7.5-x,.45+rnd()*2.2);
     const wood=style===1?[38,41,73]:style===2?[32,53,60]:[28,56,53];
     c.fillStyle='hsl('+(wood[0]+6*rnd())+' '+wood[1]+'% '+(wood[2]+16*rnd())+'%)';c.fillRect(x,z,d,.164);
     c.fillStyle='#70441755';c.fillRect(x,z,d,.012);c.fillRect(x,z,.012,.16);
     for(let k=0;k<4;k++){c.fillStyle=rnd()>.5?'#5c240e17':'#fff9cf38';c.fillRect(x,z+rnd()*.154,rnd()*d,.012)}
     x+=d;
    }
   }
   c.fillStyle=base+'f4';c.fillRect(-2.45,-1.6,4.9,5.8);
   // Paint inlaid under the clear coat. Keep court markings on top.
   c.save();c.beginPath();c.rect(-2.45,-1.6,4.9,5.8);c.clip();
   const paint=c.createLinearGradient(0,-1.6,0,4.2);
   paint.addColorStop(0,'#00052081');paint.addColorStop(1,a+'4d');
   c.fillStyle=paint;c.fillRect(-2.45,-1.6,4.9,5.8);
   c.fillStyle=a+'1f';
   if(style===1){
    for(let i=0;i<24;i+=2){
     const u=i*Math.PI/12;
     c.beginPath();c.moveTo(0,0);c.arc(0,0,6,u,u+.14);c.fill();
    }
   }else if(style===2){
    c.strokeStyle=a+'55';c.lineWidth=.10;
    for(let i=0;i<5;i++){c.beginPath();c.arc(0,0,1.52+.22*i,0,Math.PI);c.stroke()}
   }else for(let j=0;j<7;j++){
    const z=4.8-j*.9;
    c.beginPath();c.moveTo(-2.5,z);c.lineTo(0,z-1.6);c.lineTo(2.5,z);c.lineTo(2.5,z+.16);
    c.lineTo(0,z-1.44);c.lineTo(-2.5,z+.16);c.fill();
   }
   c.restore();
   for(const side of [-1,1]){
    c.save();c.scale(side,1);c.fillStyle=base+'56';
    for(let i=0;i<5;i++){
      const x=5.1+i*.36;c.beginPath();c.moveTo(x,12.8);c.lineTo(x+.68,11.86);c.lineTo(x+.88,11.86);c.lineTo(x+.2,12.8);c.fill();
    }
    c.restore();
   }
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
   c.fillStyle=base;c.font='bold 22px Helvetica';c.fillText('C O U R T   T O   C R O W N',0,50);
   c.resetTransform();const gr=c.createLinearGradient(0,0,w,0);
   for(let j=0;j<=10;j++)gr.addColorStop(j/10,j%2?'#ffffdd21':'#ffffff00');
   c.fillStyle=gr;c.fillRect(0,0,w,w);
   // Broken reflections across the grain avoid a second scene render on phones.
   c.save();c.globalCompositeOperation='screen';
   for(const sign of [-1,1])for(const offset of [2.4,5.45]){
    const x=768+sign*64*offset,y=552;
    const glow=c.createRadialGradient(x,0,0,x,0,106);
    glow.addColorStop(0,'#fffada39');glow.addColorStop(.42,'#e1faff21');glow.addColorStop(1,'#daefff00');
    c.save();c.translate(0,y);c.scale(1,5.2);c.fillStyle=glow;c.fillRect(x-106,-100,212,200);c.restore();
    for(let j=-38;j<=38;j++){
     c.globalAlpha=.32*(1-Math.abs(j)/38)*(.3+.7*rnd());c.fillStyle='#fffbec';
     c.fillRect(x-26+10*rnd(),y+10.24*j,17+rnd()*24,1+3*rnd());
    }
    c.globalAlpha=1;
   }
   c.restore();
  })
 }
 function audience(n,a,b,front){
  return tex(2048,512,(c,w,h)=>{
   c.fillStyle='#060b17';c.fillRect(0,0,w,h);
   const shirt=[b,b,a,'#8c93a6','#3c4356','#20242f','#e8e4da','#7d4a44'],drawn=window.CourtCrowd?.drawn;
   for(let j=0;j<8;j++){
    const y=j*64+64;
    c.fillStyle='#1b2338';c.fillRect(0,y-9,w,9);c.fillStyle='#2d3753';c.fillRect(0,y-10,w,2);
    if(front&&j>=5){c.fillStyle=j%2?'#0c142a':'#1b2743';c.fillRect(0,y-64,w,62);continue}
    if(!drawn)continue;
    for(let i=0;i<43;i++){
     if(i%11<1||rnd()>[0,0,.49,.83,1][n])continue;
     // Standing on the step behind the next row: only the upper half is in view.
     c.save();c.beginPath();c.rect(0,y-140,w,132);c.clip();CourtCrowd.paint(c,i*48+rnd()*14,y+66+rnd()*8,186,pick(shirt),Math.floor(rnd()*12),rnd()<.7?0:rnd()<.5?1:rnd()<.5?2:3);c.restore();
     if(n>=3&&rnd()<.03){c.fillStyle='#a9cdff51';c.beginPath();c.arc(i*48+9,y-56,7,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(i*48+9,y-56,2,0,7);c.fill()}
    }
   }
   const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#03081a99');g.addColorStop(1,'#0b152870');c.fillStyle=g;c.fillRect(0,0,w,h);
  });
 }
 // A quiet rooftop for drills. The markings share the same world coordinates
 // as the game court, so the shot distances and the arc stay in sync.
 function practiceCourt(){
  floor.material.map=tex(1536,1536,(c,w)=>{
   c.scale(w/24,w/24);c.translate(12,4);
   const rect=(x,z,a,b,col)=>{c.fillStyle=col;c.fillRect(x,z,a,b)};
   const arc=(z,r,start,end)=>{c.beginPath();c.arc(0,z,r,start,end);c.stroke()};
   const white='#ecfcf9',gold='#ffd07e';
   Rooftop.floor(c,rect);
   c.strokeStyle=gold;c.lineWidth=.07;c.strokeRect(-7.68,-1.78,15.36,14.36);
   c.strokeStyle=white;c.lineWidth=.065;
   c.strokeRect(-7.5,-1.6,15,14);c.strokeRect(-2.45,-1.6,4.9,5.8);
   arc(4.2,1.8,0,Math.PI);arc(0,1.30,0,Math.PI);
   c.setLineDash([.21,.19]);arc(4.2,1.8,Math.PI,2*Math.PI);c.setLineDash([]);
   c.beginPath();c.moveTo(-6.6,-1.6);c.lineTo(-6.6,1.415);
   c.arc(0,0,6.75,Math.PI-.211,.211,true);c.lineTo(6.6,-1.6);c.stroke();
   for(const k of [-1,1]){
    for(const z of [.2,1.1,2.1,3.05])rect(k*2.45,z,k*.18,.06,white);
    for(let i=0;i<3;i++)rect(k*(.3+i*.2),9.35,k*.09,.3,gold);
    rect(k*.98,9.475,k*6.5,.04,'#c7fcfa72');
   }
   c.resetTransform();
   for(let i=0;i<58000;i++){
    c.fillStyle=rnd()>.48?'#ffffff13':'#081e331b';c.fillRect(rnd()*w,rnd()*w,1+rnd()*2,1+rnd()*2)
   }
  });
  // Padded rails and wooden benches, all outside the playing area.
  for(const [w,x,z,ry] of [[19,0,-2.6,0],[19,0,13.6,Math.PI],[16.2,-9.5,5.5,Math.PI/2],[16.2,9.5,5.5,-Math.PI/2]]){
   const map=tex(2048,128,Rooftop.rails);
   put(new T.PlaneGeometry(w,1.15),{map},.575,z,x).rotation.y=ry;
  }
  for(const k of [-1,1]){
   const x=k*3.65,z=-2.14;
   const box=(a,b,d,y,x0,color)=>put(new T.BoxGeometry(a,b,d),{color},y,z,x0);
   for(const i of [-1,1])box(.12,.42,.46,.21,x+i*.97,0x112237);
   box(2.5,.11,.5,.46,x,0xc17b4b);box(2.5,.035,.51,.51,x,0xffcb82);
   for(const i of [0,1]){
    const cx=k*(2.03-.42*i);
    box(.32,.048,.32,.024,cx,0xcf5332);
    put(new T.CylinderGeometry(.038,.145,.38,12),{color:0xff863b},.23,z,cx);
    put(new T.CylinderGeometry(.069,.092,.075,12),{color:0xfff3d9},.276,z,cx);
   }
  }
 }
 // A second skyline fits behind the fence, clear of every game camera.
 function openAir(park,a,b,crew){
  // Bake the night lighting into the court and skyline, no extra render pass.
  function glow(c,x,y,r,color){
   const halo=c.createRadialGradient(x,y,0,x,y,r);
   halo.addColorStop(0,color+'96');halo.addColorStop(.24,color+'45');halo.addColorStop(1,color+'00');
   c.fillStyle=halo;c.fillRect(x-r,y-r,2*r,2*r);
  }
  const backdrop=tex(2048,1024,(c,w,h)=>{
   const rect=(x,y,l,d,col)=>{c.fillStyle=col;c.fillRect(x,y,l,d)};
   const dot=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=col;c.fill()};
   const sky=c.createLinearGradient(0,80,0,810);
   (park?['#4486ab','#8bd7db','#ffdf9a']:['#060d29','#252664','#b44c91']).forEach((col,i)=>sky.addColorStop(i/2,col));
   rect(0,0,w,h,sky);
   if(park){
    for(let i=0;i<65;i++)rect(rnd()*w,500+rnd()*175,rnd()*275+25,1+rnd()*5,'#fffada52');
   }else{
    for(let i=0;i<500;i++)dot(rnd()*w,rnd()*630,rnd()*1.7,'#fefaffac');
    glow(c,836,572,150,'#a8cdff');
    dot(836,572,32,'#edeeff');
    c.save();c.globalCompositeOperation='screen';
    for(let i=0;i<36;i++){
      const x=rnd()*w,y=560+145*rnd(),l=20+260*rnd();
      rect(x,y,l,1+rnd()*3,'#ffadd517');
    }
    for(let i=0;i<9;i++)glow(c,i*256,747,196,i%2?'#e453b1':'#3c9bff');
    c.restore();
   }
   for(let row=0;row<2;row++)for(let x=0;x<w;){
    const l=20+rnd()*83,y=720+rnd()*90-125*rnd()+row*61;
    rect(x,y,l,h,park?['#639297','#406d79'][row]:['#36315c','#141a3e'][row]);
    for(let i=x+6;i<x+l-5;i+=10)for(let j=y+8;j<886;j+=13){
     if(rnd()>.58)rect(i,j,5,7,park?'#99bfbc7d':pick(['#6b8bf5','#ffbd6a','#f675ab']));
    }
    x+=l;
   }
   if(park){
    rect(0,872,w,152,'#203c36');
    for(let row=0;row<2;row++)for(let k=0;k<28;k++){
     const x=k*76,y=645+rnd()*110+row*62;
     rect(x-6,y,12,270,'#24353c');
     for(let j=0;j<3;j++){
      c.beginPath();c.moveTo(x,y+163);c.lineTo(x+(j-1)*63,y+23);c.strokeStyle='#24353c';c.lineWidth=5;c.stroke();
     }
     for(let j=0;j<63;j++){
      const u=rnd()*6.28,r=Math.sqrt(rnd())*82;
      const dy=Math.sin(u)*r;
      const cx=x+r*Math.cos(u),cy=y+dy,rad=12+rnd()*24;
      const col=dy<-33?pick(['#95b85e','#739f5a','#aeae55']):dy>35?'#1e453e':pick(['#376451','#437951','#365848']);
      dot(cx,cy,rad,col);
      for(let m=0;m<21;m++){
       const angle=m*.30;
       dot(cx+Math.cos(angle)*rad,cy+Math.sin(angle)*rad,2+rnd()*7,col);
       dot(cx+(rnd()-.5)*rad*1.6,cy-rnd()*rad,rnd()*3,'#ecf9912e');
      }
     }
    }
   }else{
    // Bridge deck and lit suspension cables.
    for(let x=0;x<=w;x+=512){
     rect(x-16,524,32,500,'#111331');rect(x+8,526,4,498,'#704480');
     dot(x,521,5,'#ff6167');
     for(let j=0;j<512;j+=8){
      const y=542+165*Math.sin(j/512*Math.PI);
      if(j%32===0)rect(x+j,y,3,736-y,'#24183a');
      if(!(j%24))glow(c,x+j,y,16,'#ff9b60');
      dot(x+j,y,3,j%24?'#8a85bc':'#ffce98');
     }
    }
    c.shadowColor='#f049fc';c.shadowBlur=16;
    rect(0,733,w,40,'#111830');rect(0,738,w,5,'#f585dc');rect(0,745,w,2,a);
   }
  });
  band(20,-4,32,20,backdrop,2);
  sun.color.set(park?'#fff5cf':'#e6f4ff');sun.intensity=park?1.06:1.04;
  floor.material.color.set('#fff');
  floor.material.map=tex(1536,1536,(c,w)=>{
   c.scale(64,64);c.translate(12,4);
   c.fillStyle=b;c.fillRect(-12,-4,24,24);
   c.fillStyle=park?'#408b76':crew?'#173370':'#4357a4';c.fillRect(-7.5,-1.6,15,14);
   c.save();c.beginPath();c.rect(-7.5,-1.6,15,14);c.clip();
   c.beginPath();c.arc(0,0,6.75,0,7);c.fillStyle=park?'#72ae88':crew?'#222966':'#61368f';c.fill();
   c.strokeStyle=park?'#f8e6964d':crew?'#6388ff57':'#ff76c66b';c.lineWidth=crew?.068:.16;
   for(let i=0;i<9;i++){
    c.beginPath();
    if(park)c.arc(0,0,7+i*.36,0,Math.PI);
    else{c.moveTo(-8,2+i*.42);c.lineTo(0,9+i*.42);c.lineTo(8,2+i*.42)}
    c.stroke();
   }
   c.restore();c.fillStyle=b;c.fillRect(-2.45,-1.6,4.9,5.8);
   if(!park){
    c.save();c.globalCompositeOperation='screen';
    for(const dir of [-1,1]){
     c.save();c.translate(dir*5.2,1.1);c.scale(.7,1.75);
     const col=dir>0?'#ec38b8':'#0cf1ff';
     glow(c,0,0,5,col);glow(c,.25,0,2.1,col);
     for(let j=0;j<800;j++){
      const y=rnd()*6,x=(rnd()+rnd()-1)*(1.05+y*.39);
      c.fillStyle=col+(Math.abs(x)<.41?'3c':'17');c.fillRect(x,y,.035+rnd()*.41,.012+rnd()*.02);
     }
     c.restore();
    }
    if(crew){
     c.save();c.translate(0,2.57);c.scale(1,1.35);c.transform(1,0,-.17,1,0,0);
     c.textAlign='center';c.font='400 1.05px Anton,Impact,sans-serif';c.fillStyle='#849ffc6f';c.fillText('CTC',0,.3);
     c.restore();
    }
    c.restore();c.shadowColor=a;c.shadowBlur=14;
   }
   c.strokeStyle=a;c.lineWidth=.09;c.strokeRect(-7.67,-1.77,15.34,14.34);
   c.strokeStyle='#fffcf1';c.lineWidth=.068;c.strokeRect(-7.5,-1.6,15,14);c.strokeRect(-2.45,-1.6,4.9,5.8);
   for(const [z,r] of [[0,1.3],[4.2,1.8]]){c.beginPath();c.arc(0,z,r,0,Math.PI);c.stroke()}
   c.beginPath();c.moveTo(-6.60,-1.6);c.lineTo(-6.60,1.415);c.arc(0,0,6.75,Math.PI-.211,.211,true);c.lineTo(6.6,-1.6);c.stroke();
   c.scale(1/64,1/64);c.textAlign='center';c.font='400 67px Anton,Impact,sans-serif';c.fillStyle=a;
   c.fillText(crew?'C T C   /   N I G H T   R U N':careerCourts[park?1:2][0].toUpperCase(),0,crew?745:673);
   c.resetTransform();
   for(let i=0;i<46000;i++){c.fillStyle=rnd()>.5?'#ffffff19':'#050a1833';c.fillRect(rnd()*w,rnd()*w,1+rnd()*3,1+rnd()*2)}
  });
 }
 // One video feed for both end boards. Only sample the game canvas during a shot.
 function broadcast(n,l,title,a,roof){
  const final=n===4,es=l==='es',gold=final?'#ffcd68':a;
  const map=tex(512,256,()=>{}),c=map.image.getContext('2d');
  map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const w=[0,2.7,3.35,4,4.65][n],y=2.1+w/4,z=-4.15;
  for(const side of [-1,1]){
   const x=side*4.32;
   const panel=put(new T.PlaneGeometry(w,w/2),{map},y,z,x);
   panel.rotation.y=-side*.24;
   const frame=new T.Mesh(new T.BoxGeometry(w+.16,w/2+.16,.17),new T.MeshPhongMaterial({color:0x202431}));
   panel.add(frame);frame.position.z=-.22;
   for(const j of [-1,1]){
    const bar=new T.Mesh(new T.BoxGeometry(.061,roof-y,.061),frame.material);
    panel.add(bar);bar.position.set(j*w*.35,(roof-y)/2,-.22);
   }
  }
  let key='',game,shot,take,at=-1,end=-1,count=0;
  const frames=[];
  function paint(s,g){
   take=false;
   const live=g&&!g.training&&Array.isArray(g.score);
   if(!live||g!==game||s.calm||g.replay){shot=null;count=0;end=-1;game=g}
   const air=live&&g.phase==='air'&&g.flight;
   if(air&&!s.calm&&!g.replay&&n>=3){
    if(shot!==air){shot=air;count=0;at=-1;end=-1}
    if(end<0&&s.t>=at){take=true;at=s.t+.09}
    if(end<0&&air.ok&&air.path.through!=null&&g.time>=air.path.through*air.path.seconds){
     end=s.t+.18;
    }
   }
   const index=end>=0&&count>2&&s.t>=end&&s.t<end+count*.17?Math.floor((s.t-end)/.17):-1;
   const clock=live?Math.max(0,Math.ceil(g.clock||0)):0;
   const time=live?(g.ot?'OT':Math.floor(clock/60)+':'+String(clock%60).padStart(2,'0')):'CTC';
   const points=live?g.score:[0,0],next=[time,...points,index,!!g?.tight,!!live].join('/');
   if(next===key)return;key=next;
   const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
   function label(str,x,y,size,color='#fff',max=480){
    c.fillStyle=color;c.font='900 '+size+'px Anton, Impact, sans-serif';c.textAlign='center';c.fillText(str,x,y,max);
   }
   box(0,0,512,256,'#080e1a');box(0,0,512,6,gold);box(0,250,512,6,gold);
   if(index>=0){
    c.drawImage(frames[index],0,0,352,256);
    box(8,10,112,32,'#bc2537');label(es?'REPETICIÓN':'REPLAY',64,35,23,'#fff',102);
    label(points[0],431,98,80,'#8fe7ff',142);label(points[1],431,209,80,gold,142);
    box(375,128,112,2,'#445069');
   }else{
    label(final?(es?'★   GRAN FINAL   ★':'★   THE FINALS   ★'):title,256,46,32,gold);
    box(8,61,163,138,'#14273c');box(341,61,163,138,'#302229');
    label(points[0],90,182,117,'#f4fcff',151);label(points[1],422,182,117,'#fff6de',151);
    label(time,256,147,51,g?.tight?'#ff6859':gold,150);
    label(es?'LOCAL':'HOME',90,236,29,'#99deff');label(es?'VISITA':'AWAY',422,236,29,gold);
    label(g?.tight?'CLUTCH':live?(es?'EN VIVO':'LIVE'):'CTC',256,233,24);
   }
   for(let j=0;j<256;j+=4)box(0,j,512,1,'#00000022');
   map.needsUpdate=true;
  }
  function capture(canvas){
   if(!take||count>=18)return;
   take=false;
   const frame=frames[count]??=document.createElement('canvas');
   if(!frame.width||frame.width!==264){frame.width=264;frame.height=192}
   const w=Math.min(canvas.width,canvas.height*1.375),h=w/1.375;
   frame.getContext('2d').drawImage(canvas,(canvas.width-w)/2,(canvas.height-h)/2,w,h,0,0,264,192);
   count++;
  }
  paint({},null);return {paint,capture};
 }
 // A single fabric mesh and one draw call for both fan sections.
 function flags(a,b,n){
  const pos=[],uv=[],ids=[],cols=10;
  for(const side of [-1,1])for(let row=0;row<(n===4?3:1);row++){
   const k=pos.length/3,theta=side*(.66+row*.43),r=12.8+row*.62;
   for(let j=0;j<=2;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/2,t=theta+side*u*.116;
    pos.push(r*Math.sin(t),2.52+row*.64+v*.92,5.5-r*Math.cos(t));
    uv.push(u,v);
    const q=k+j*(cols+1)+i;
    if(j&&i)ids.push(q,q-1,q-cols-2,q,q-cols-2,q-cols-1);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(ids);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const fabric=tex(256,160,(c,w,h)=>{
   c.fillStyle=a;c.fillRect(0,0,w,h);c.fillStyle=b;c.fillRect(0,16,w,128);
   c.fillStyle=a;c.beginPath();for(let j=0;j<10;j++){const f=j*Math.PI/5,r=j%2?25:60;c.lineTo(128+Math.sin(f)*r,80-Math.cos(f)*r)}c.fill();
  });
  put(geo,{side:T.DoubleSide,map:fabric},0,0);
  const p=geo.attributes.position;
  return (t,power)=>{
   for(let i=0;i<p.count;i++){
    const u=uv[2*i],f=t*5-u*5+Math.floor(i/33)*2;
    p.setXYZ(i,pos[i*3],pos[i*3+1]+(.08+power*.22)*Math.sin(f)*u+power*.28,pos[i*3+2]+.16*u*Math.cos(f));
   }
   p.needsUpdate=true;
  };
 }
let board,waveFlags,shine=0;
 function wipe(){
  const ad=signs.children[0];if(ad){ad.geometry.dispose();ad.material.map.dispose();ad.material.dispose()}signs.clear();refresh=null;
  waveFlags=board=null;cheerAt=-10;lastBasket=null;
  root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.material){o.material.map?.dispose();o.material.dispose();o.geometry.dispose()}});root.clear();
  fans=[];lights=[];ticker=confetti=clockPanel=stream=null;last='';
 }
 // A photographed place takes over everything around the court.
 function outside(on){if(on){root.visible=false;for(const o of street)o.visible=false}last=''}
 function select(n,l,caption="",practice=false,round=-1,design){
  const profile=design?[caption,...Playbook.paint[design[1]]]:careerCourts[round],style=design?design[2]:round<0?0:round%3;
  const key=(design?design.join(''):'')+n+l+caption+'/'+round+(practice?'/practice':'');
  if(last===key)return;wipe();sponsors(practice||design?-1:round,!!n);last=key;root.visible=true;
  // How much the floor mirrors: polished wood indoors, wet asphalt under neon, dry paint elsewhere.
  shine=n?.5:!practice&&profile&&(design?design[0]>1:style===2)?.42:0;seed=76+n+Math.max(round,0)*23;stream=null;fans=[];lights=[];ticker=confetti=clockPanel=null;digits=-1;
  if(floor.material.map!==yard)floor.material.map.dispose();
  for(const o of street)o.visible=n===0&&!(practice&&o.userData.boundary);
  for(const o of extras)o.visible=false;
  scene.fog.color.set(n?'#07102b':'#c8604a');scene.fog.near=n?18:26;scene.fog.far=n?56:95;
  sun.color.set(n?'#fff5ee':'#ffd6a4');sun.intensity=n?1.06:.95;
  floor.material.specular.setHex(n?0x171924:0x040405);
  floor.material.color.set(n?'#d8dce2':'#fff4eb');
  if(practice&&!n){
   sun.color.set('#ffdaaf');floor.material.color.set('#ffffff');floor.material.specular.setHex(0x101318);
   practiceCourt();return;
  }
  if(design){
   scene.fog.color.set(['#9f6254','#994360','#161635','#3d155e'][design[3]]);
  }
  if(!n&&profile&&(design?design[0]>0:style)){openAir(design?design[0]===1:style===1,profile[1],profile[2],design?design[0]===3:caption.startsWith('CTC   /'));if(design)tag();return}
  function tag(){
   sun.color.set(['#fff4eb','#f6bf96','#abcaff','#c0aaff'][design[3]]);
   sun.intensity=[1.11,1.03,.86,.98][design[3]];
   const map=floor.material.map,c=map.image.getContext('2d'),w=map.image.width;
   c.save();c.resetTransform();c.scale(w/24,w/24);c.translate(12,4);
   c.fillStyle=profile[2]+'db';c.fillRect(-2.39,-1.54,4.78,5.66);
   c.beginPath();c.arc(0,0,1.3,0,Math.PI);c.strokeStyle='#fffcde';c.lineWidth=.06;c.stroke();
   c.beginPath();c.arc(0,4.2,1.8,Math.PI,2*Math.PI);c.setLineDash([.25,.25]);c.stroke();c.setLineDash([]);
   c.fillStyle=profile[1]+'55';
   for(let j=0;j<5;j++){
    c.beginPath();c.arc(0,1.23,.37+j*.33,design[2]*1.57,design[2]*1.57+4.4);c.lineWidth=.11;c.strokeStyle=c.fillStyle;c.stroke();
   }
   for(const side of [-1,1]){
    c.save();c.translate(side*5.45,3.8);c.rotate(side*Math.PI/2);
    c.fillStyle=profile[1]+'74';c.font='400 .61px Anton,Impact';c.textAlign='center';
    c.fillText(['HOME','ARENA','FAN ZONE'][design[5]||0],0,0,3.2);c.restore();
   }
   c.fillStyle=profile[1];c.font='400 .59px Anton,Impact';c.textAlign='center';c.fillText(caption,0,3.54,4.25);
   c.restore();map.needsUpdate=true;
  }
  if(!n){
   floor.material.map=tex(1024,1024,(c,w)=>{
    c.drawImage(yard.image,0,0,w,w);c.fillStyle='#373c4330';c.fillRect(0,0,w,w);
    for(let i=0;i<42000;i++){c.fillStyle=rnd()>.45?'#ffffff16':'#070d1d2b';c.fillRect(rnd()*w,rnd()*w,1+rnd()*2,1+rnd())}
   });if(design)tag();return;
  }
  const a=profile?.[1]||['','#ff754b','#42dbe2','#c092ff','#ffd368'][n],b=profile?.[2]||['','#154369','#103555','#281459','#111d3b'][n];
  const title=caption||(l==='es'?['','CLUB','CUARTOS','SEMIFINAL','LA FINAL']:['','CLUB','QUARTERFINALS','SEMIFINALS','THE FINAL'])[n];
  const host=Destinations.at(round,l);
  const city=host?.city.toUpperCase();
  floor.material.map=hardwood(n,a,b,city||title,style);if(design)tag();
  // Fill the apron up to the stands beyond the textured 24 m floor.
  const apron=put(new T.PlaneGeometry(54,54),{color:b},-.025);
  apron.rotation.x=-Math.PI/2;apron.userData.under=true;
  const led=tex(128,80,()=>{});
  led.generateMipmaps=false;led.minFilter=T.LinearFilter;
  clockPanel=put(new T.PlaneGeometry(.76,.475),{map:led},4.25,-.34);
  clockPanel.visible=false;
  const housing=new T.Mesh(new T.BoxGeometry(.78,.493,.103),new T.MeshPhongMaterial({color:0x182338}));
  housing.position.z=-.056;clockPanel.add(housing);
  for(const side of [-1,1]){
   const strut=new T.Mesh(new T.BoxGeometry(.039,.155,.05),new T.MeshPhongMaterial({color:0x4e5e70}));
   strut.position.set(side*.195,-.282,-.064);clockPanel.add(strut);
  }
  for(const side of [-1,1]){
    const pad=tex(256,64,(ctx,w,h)=>{
      ctx.fillStyle=b;ctx.fillRect(0,0,w,h);ctx.fillStyle=a;
      ctx.fillRect(0,0,w,5);ctx.fillRect(0,59,w,5);
      if(host){
       ctx.save();ctx.translate(143,7);Destinations.horizon(ctx,113,52,host.id,b,a);ctx.restore();
       ctx.textAlign='left';ctx.font='400 33px Anton,Impact';ctx.fillText(city,9,45,128);
      }else{ctx.font='italic 900 39px Helvetica,Arial';ctx.textAlign='center';ctx.fillText('CTC  /  3×3',128,46,233)}
    });
    put(new T.BoxGeometry(3,.72,.18),{map:pad},.36,-1.99,side*4.85);
  }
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
  if(n>=3)waveFlags=flags(a,b,n);
  board=broadcast(n,l,title,a,roof);
  if(n===1){
   window.CourtCrowd?.bleachers(root,2,a,b,rnd);
   const wall=tex(1024,1024,(c,w)=>{
    c.fillStyle='#a1b3c2';c.fillRect(0,0,w,w);
    for(let i=0;i<50;i++){c.fillStyle='#1b2c4540';c.fillRect(0,i*22,w,1)}
    if(round===3){
     c.fillStyle='#622e32';c.fillRect(0,0,w,695);
     for(let j=0;j<30;j++)for(let i=-1;i<18;i++){
      c.fillStyle=pick(['#914c3d','#ab6150','#82443b']);c.fillRect(i*60+(j%2)*30,j*24,57,21);
     }
    }else if(round===5){
     c.fillStyle='#624234';c.fillRect(0,0,w,695);
     for(let i=0;i<64;i++){c.fillStyle=pick(['#ce9160','#d2996a','#cd8852']);c.fillRect(i*16,0,14,695)}
    }
    c.fillStyle=b;c.fillRect(0,695,w,330);c.fillStyle=a;c.fillRect(0,659,w,20);
    if(round===5){
     for(let i=0;i<4;i++){
      const x=94+i*234;c.fillStyle=b;c.fillRect(x,0,166,382);
      c.fillStyle=a;c.fillRect(x+8,346,150,9);c.font='400 98px Anton,Impact,sans-serif';c.fillText(['04','08','11','23'][i],x+34,250);
     }
    }else for(let i=0;i<6;i++)for(let j=0;j<3;j++){
     c.fillStyle='#152642';c.fillRect(50+i*155,115+j*100,157,102);c.fillStyle=j===0?'#99ccfa':j===1?'#c5edff':'#fff5c7';c.fillRect(56+i*155,121+j*100,145,90)}
    c.fillStyle='#203452';c.fillRect(0,0,25,w);c.fillStyle='#fcfcf6';c.font='italic 900 100px Helvetica';c.textAlign='center';c.fillText(profile?profile[0].toUpperCase():'COURT TO CROWN',512,584,900);
    for(let j=0;j<12;j++){c.fillStyle='#04112060';c.fillRect(84*j,695,4,329)}
   });
   band(11.5,-.05,10.2,11.5,wall,8);
   for(let i=-1;i<=1;i++)put(new T.BoxGeometry(21,.25,.25),{color:0x263957},8.2,5.5+i*5);
  }else{
   band(11.6,-.1,1.15,11.6,sign(profile?profile[0].toUpperCase():'COURT TO CROWN',false),10);
   if(profile&&style){
    // Gaps in the seating form access tunnels or vertical LED boards.
    const tall=style===2;
    for(let i=0;i<10;i++){
     const angle=(i+.5)*Math.PI/5,height=tall?5.8:3.1;
     const map=tex(256,512,(c,w,h)=>{
      c.fillStyle=b;c.fillRect(0,0,w,h);c.fillStyle=a;
      c.fillRect(7,8,7,h);c.fillRect(w-14,8,7,h);c.fillRect(8,8,w-16,6);
      if(tall){
       c.save();c.translate(169,256);c.rotate(-Math.PI/2);c.font='400 122px Anton,Impact,sans-serif';c.textAlign='center';
       c.fillText(profile[0].toUpperCase(),0,0,436);c.restore();
      }else{
       c.fillStyle='#091023';c.fillRect(22,116,w-44,h);
       c.fillStyle='#ffffff';c.font='900 58px Helvetica';c.textAlign='center';c.fillText('A'+i,128,86);
       for(let j=0;j<9;j++){c.fillStyle='#374161';c.fillRect(36,246+j*30,w-72,6)}
      }
     });
     const panel=put(new T.PlaneGeometry(tall?1.4:2.4,height),{map},1.08+height/2,5.5+11.46*Math.cos(angle),11.46*Math.sin(angle));
     panel.lookAt(0,panel.position.y,5.5);
    }
   }
   const section=design?[b,'#17464b','#56183e'][design[5]]:b;
   window.CourtCrowd?.stands(root,n,a,section,!!(profile&&style),rnd);
   if(window.CourtCrowd&&!CourtCrowd.drawn){const mine=last;CourtCrowd.ready.then(ok=>{if(ok&&last===mine)fans.forEach((f,i)=>{f.crowd.material.map.dispose();f.crowd.material.map=audience(n,a,section,i===0)})})}
   let radius=11.8,y=1;
   for(let i=0;i<n-1;i++){
    const crowd=band(radius,y,3.9,radius+4,audience(n,a,section,i===0),4+i);
    fans.push({crowd,y:crowd.position.y});
    y+=3.88;radius+=4;
    const ring=band(radius-.13,y,.96,radius-.13,sign(i%2?city||'COURT TO CROWN':title,i%2===0),12+i*4);
    if(i===0)ticker=ring;y+=.94;
   }
   band(radius,y,roof-y+.1,radius,sign('★   C T C   ★',false),8);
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
     c.font='900 62px Helvetica';c.textAlign='center';c.fillText('CTC',128,366)
    });
    const panel=put(new T.PlaneGeometry(2.4,4.7),{map:ban,alphaTest:.5},9.9,5.5+14*Math.cos(f),14*Math.sin(f));panel.lookAt(0,9.9,5.5);
   }
   stream=new Float32Array(540);
   for(let j=0;j<540;j+=3){const k=rnd()*6.28;stream[j]=Math.cos(k)*9;stream[j+1]=rnd()*11;stream[j+2]=5.5+Math.sin(k)*9}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(stream,3));
   confetti=new T.Points(geo,new T.PointsMaterial({color:a,size:.065}));confetti.visible=false;root.add(confetti);
  }
 }
 function update(s,g){
  board?.paint(s,g);
  if(clockPanel){
   clockPanel.visible=!!(g&&!g.training);
   if(clockPanel.visible&&digits!==Math.ceil(g.sc)){
    digits=Math.ceil(g.sc);
    const m=clockPanel.material.map,c=m.image.getContext('2d');
    CourtCraft.clock(c,digits);
    m.needsUpdate=true;
   }
  }
  window.CourtCrowd?.tick(s.t,s.calm);
  if(s.calm){if(confetti)confetti.visible=false;return;}
  const path=g?.phase==='air'&&g.flight?.path;
  const time=path&&path.through!=null?g.time-path.through*path.seconds:-1;
  if(time>=0&&g.flight.ok&&!g.replay&&lastBasket!==g.flight){
   lastBasket=g.flight;cheerAt=s.t;
   const tight=Math.abs(g.score[0]-g.score[1])<=2&&g.clock<30;
   volume=(g.attack?.62:1)+(tight?.64:0)+(path.dunk?.55:0)+(!g.attack&&!g.network?(g.p?.journey?.rep?.[2]||0)/230:0);
   window.CourtCrowd?.cheer(volume);
  }
  if(!g||s.t<cheerAt)cheerAt=-10;
  const wave=g?.replay?time:s.t-cheerAt;
  for(let i=0;i<fans.length;i++){
   const {crowd,y}=fans[i];
   const q=Math.min(1,Math.max(0,(wave-.046*(i%9))/.83));
   const cheer=Math.sin(q*Math.PI)**2*volume;
   crowd.position.y=y+.013*Math.sin(2*s.t+i)+.105*cheer;
   crowd.material.color.setScalar(.955+.045*cheer);
  }
  waveFlags?.(s.t,Math.max(0,1-Math.abs(wave-.75)/.75));
  if(ticker)ticker.rotation.y=s.t*.019;
  for(const p of lights)p.material.opacity=.83+.17*(1-s.beat);
  if(confetti){confetti.visible=!!g&&(g.done||wave>=0&&wave<1.6&&volume>1.3);confetti.rotation.y=s.t*.05;confetti.position.z=5.5*(1-Math.cos(confetti.rotation.y));confetti.position.x=-5.5*Math.sin(confetti.rotation.y);
   for(let i=1;i<540;i+=3)stream[i]=11-((i*3.93+s.t*1.35)%11);
   confetti.geometry.attributes.position.needsUpdate=true}
 }
 return {select,update,outside,capture:canvas=>board?.capture(canvas),get shine(){return shine}};
};
