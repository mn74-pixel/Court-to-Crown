// Fixed equipment in court metres. Batch the small hardware into one draw
// per moving assembly. All materials and panels are built once at startup.
window.CourtCraft=(()=>{
 const T=THREE;
 function parts(parent){
  const vertices=[],colors=[],normals=[];
  function add(shape,color,x,y,z,rx=0,ry=0,rz=0){
   const geo=shape.index?shape.toNonIndexed():shape;
   geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z);
   vertices.push(...geo.attributes.position.array);normals.push(...geo.attributes.normal.array);
   const c=new T.Color(color);
   for(let i=0;i<geo.attributes.position.count;i++)colors.push(c.r,c.g,c.b);
   geo.dispose();if(geo!==shape)shape.dispose();
  }
  return {
   bar:(w,h,d,...args)=>add(new T.BoxGeometry(w,h,d),...args),
   stud:(r,h,...args)=>add(new T.CylinderGeometry(r,r,h,8),...args),
   build(){
    const geo=new T.BufferGeometry();
    for(const [key,a] of Object.entries({position:vertices,normal:normals,color:colors}))geo.setAttribute(key,new T.Float32BufferAttribute(a,3));
    const obj=new T.Mesh(geo,new T.MeshPhongMaterial({vertexColors:true,shininess:30,specular:0x515766}));
    parent.add(obj);return obj;
   }
  };
 }
 function fixture(scene,ring){
  const f=parts(scene),half=Math.PI/2,red='#e44011',blue='#14273d',steel='#97b2c7';
  f.bar(1.86,.035,.063,steel,0,3.966,-.406);
  f.bar(1.855,.014,.013,'#d7f0ff',0,3.981,-.375);
  f.bar(1.86,.035,.105,blue,0,2.88,-.405);
  f.bar(1.86,.007,.008,steel,0,2.96,-.354);
  f.bar(.239,.178,.035,blue,0,3.045,-.365);
  f.bar(.19,.132,.029,red,0,3.052,-.338);
  f.bar(.41,1.88,.43,blue,0,.94,-1.75);
  for(const s of [-1,1]){
   f.bar(.024,1.09,.065,steel,.918*s,3.427,-.405);
   f.bar(.055,.27,.112,blue,.902*s,3.016,-.40);
   f.bar(.014,1.81,.014,steel,.168*s,.95,-1.533);
   f.bar(.045,.047,1.47,blue,.323*s,3.32,-1.078,0,s*.422);
   for(const y of [3.105,3.585]){
    f.stud(.024,.014,blue,.26*s,y,-.374,half);
    f.stud(.014,.018,steel,.26*s,y,-.365,half);
   }
   for(const y of [3.01,3.095])f.stud(.012,.019,steel,.074*s,y,-.319,half);
   f.bar(.022,.035,.182,red,.069*s,3.017,-.284,.27,-s*.18);
   for(let i=0;i<4;i++)f.bar(.018,.056,.092,blue,s*(.42+.112*i),2.917,-.4);
  }
  f.build();
  const clips=parts(ring);
  for(let i=0;i<12;i++){
   const k=i*Math.PI/6,x=Math.cos(k)*.233,y=Math.sin(k)*.233;
   clips.stud(.009,.028,red,x,y,.019,half);
   clips.stud(.011,.013,'#dddfe6',x,y,.031,half);
  }
  clips.build();
 }
 function panels(c){
  c.beginPath();c.moveTo(0,256);c.lineTo(1024,256);
  for(const x of [0,512,1024]){c.moveTo(x,0);c.lineTo(x,512)}
  for(const x of [256,768]){
   c.moveTo(x+116,256);
   c.bezierCurveTo(x+116,176,x+179,92,x,92);
   c.bezierCurveTo(x-179,92,x-116,176,x-116,256);
   c.bezierCurveTo(x-116,336,x-179,420,x,420);
   c.bezierCurveTo(x+179,420,x+116,336,x+116,256);
  }
 }
 function leather(tex,base,dark,lite){
  const height=!base;
  return tex(1024,512,(c,w,h)=>{
   c.fillStyle=base||'#858585';c.fillRect(0,0,w,h);
   for(let j=0;j<90;j++){
    const y=(j+.5)*h/90,n=Math.round(180*Math.sin(y*Math.PI/h)),step=w/n;
    for(let i=0;i<n;i++){
     const x=step*(i+(j%2)*.5);
     c.fillStyle=dark||'#cfcfcf';c.beginPath();c.ellipse(x,y,step*.41,2.32,0,0,7);c.fill();
     if(!height){c.fillStyle=lite;c.beginPath();c.ellipse(x-.35,y-.74,step*.34,1.75,0,0,7);c.fill()}
    }
   }
   panels(c);
   for(const [width,col] of [[17,height?'#666':'#47251286'],[12,height?'#171717':'#211514'],[6,height?'#000':'#100f11']]){
    c.strokeStyle=col;c.lineWidth=width;c.stroke();
   }
   if(!height){
    c.fillStyle='#2d160dde';c.textAlign='center';c.font='italic 900 48px Helvetica,Arial';
    c.fillText('GHOST',256,198,181);c.fillRect(195,206,122,3);
    c.font='900 22px Helvetica';c.fillText('3 × 3',256,233);
    c.font='italic 900 66px Helvetica';c.fillText('GC',768,204);c.fillRect(721,211,91,5);
    c.beginPath();c.arc(222,331,7,0,7);c.fill();
   }
  });
 }
 function clock(c,digits){
  const col=digits<=4?'#ff4a26':'#ffc14a';
  c.fillStyle='#050a16';c.fillRect(0,0,128,80);
  c.strokeStyle='#4b5c75';c.lineWidth=3;c.strokeRect(2,2,124,76);
  c.fillStyle='#bbc3d7';for(const x of [7,118])for(const y of [7,70])c.fillRect(x,y,3,3);
  const codes=[63,6,91,79,102,109,125,7,127,111];
  const text=String(Math.max(0,digits)).padStart(2,'0');
  for(let i=0;i<2;i++){
   c.save();c.translate(25+i*42,8);
   for(let j=0;j<7;j++){
    const lit=codes[+text[i]]&(1<<j);
    c.fillStyle=lit?col:'#231d1d';c.shadowColor=col;c.shadowBlur=lit?5:0;
    const [x,y,a]=[[5,1,0],[34,6,1],[34,34,1],[5,57,0],[7,34,1],[7,6,1],[5,29,0]][j];
    c.save();c.translate(x,y);if(a)c.rotate(Math.PI/2);
    c.beginPath();c.moveTo(0,3);c.lineTo(3,0);c.lineTo(21,0);c.lineTo(24,3);c.lineTo(21,6);c.lineTo(3,6);c.fill();c.restore();
   }
   c.restore();
  }
  c.fillStyle='#14071055';for(let j=0;j<80;j+=3)c.fillRect(0,j,128,1);
 }
 function laces(){
  const p=parts(new T.Group());
  for(let i=0;i<4;i++){
   const h=.151-.012*i,z=.041+.013*i;
   for(const s of [-1,1])p.bar(.061,.005,.006,'#ffffff',0,h,z,.72,s*.194,-s*.145);
  }
  for(const s of [-1,1]){
   p.bar(.006,.011,.078,'#ffffff',s*.053,.081,-.019, .42,0,0);
   p.bar(.006,.012,.042,'#ffffff',s*.051,.074,.031,-.47,0,0);
   for(let i=0;i<4;i++)p.bar(.008,.015,.006,'#6b7480',s*.064,.019,.106+.012*i,.22);
  }
  const model=p.build();model.material.dispose();return model.geometry;
 }
 return {leather,fixture,clock,laces};
})();
