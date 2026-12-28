// The first rows have individual geometry. Distant tiers stay textured.
// Each batch draws all fans with one mesh, irrespective of attendance.
window.Terrace=(T=>{
 function build(root,level,accent,base,aisles,rnd){
  const palette=[base,base,'#444f75','#3a4967','#69779b','#26304c','#a5b1c7','#43294a',accent];
  const skin=['#b78367','#734837','#a16249','#e7ad89','#563529'];
  const hair=['#291c25','#18141f','#392019','#68432a','#aa7a58'];
  const pick=a=>a[Math.floor(rnd()*a.length)],fan=[];
  for(let row=0;row<3;row++){
   const seats=153+row*10;
   for(let j=0;j<seats;j++){
    const u=(j+.5*row)/seats;
    if(aisles&&Math.abs((u*10)%1-.5)<.088||!aisles&&(j%13===0))continue;
    if(rnd()>[0,0,.54,.84,.97][level])continue;
    const theta=u*2*Math.PI;
    fan.push({theta,r:11.97+row*.59,y:1.02+row*.575+.095*rnd(),
      shirt:pick(palette),skin:pick(skin),hair:rnd()>.86?accent:pick(hair),
      scale:.91+.21*rnd(),phase:6.28*rnd(),energy:rnd(),row});
   }
  }
  const obj=new T.Object3D(),color=new T.Color();
  function batch(geometry,n){
   const mesh=new T.InstancedMesh(geometry,new T.MeshLambertMaterial({emissive:0x070b18}),n);
   mesh.frustumCulled=false;root.add(mesh);return mesh;
  }
  const rails=new T.MeshBasicMaterial({color:'#344469'});
  for(let i=1;i<=2;i++){
   const hoop=new T.Mesh(new T.TorusGeometry(11.64+i*.59,.033,6,112),rails);
   hoop.rotation.x=Math.PI/2;hoop.position.set(0,1.08+i*.575,5.5);root.add(hoop);
  }
  const heads=batch(new T.SphereGeometry(1,7,5),fan.length*2);
  const body=new T.LatheGeometry([[.001,-.64],[1,-.60],[.9,-.03],[1,.28],[.88,.41],[.38,.49],[.01,.5]].map(p=>new T.Vector2(...p)),10);
  const shirts=batch(body,fan.length);
  const marks=batch(new T.BoxGeometry(1,1,1),fan.length*3);
  const eyes=batch(new T.BoxGeometry(1,1,1),fan.length*3);
  const shoulders=batch(new T.SphereGeometry(1,6,4),fan.length*2);
  const fists=batch(new T.SphereGeometry(1,6,4),fan.length*2);
  const arms=batch(new T.CylinderGeometry(.75,1,1,6),fan.length*2);
  arms.instanceMatrix.setUsage(T.DynamicDrawUsage);
  fists.instanceMatrix.setUsage(T.DynamicDrawUsage);
  function put(m,i,f,dx,dy,w,h,d,angle,col,inset=0){
   const theta=f.theta,cs=Math.cos(theta),sn=Math.sin(theta);
   obj.position.set(sn*(f.r-inset)+dx*cs,dy,5.5+cs*(f.r-inset)-dx*sn);
   obj.rotation.set(0,theta,angle,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix();
   m.setMatrixAt(i,obj.matrix);
   if(col)m.setColorAt(i,color.set(col).multiplyScalar(.49-.049*f.row));
  }
  fan.forEach((f,i)=>{
   const y=f.y+.56*f.scale,k=f.scale,lean=.025*Math.sin(f.phase);
   put(shirts,i,f,0,f.y+.197*k,.205*k,.53*k,.145,lean*3,f.shirt);
   put(heads,i*2,f,lean,y,.104*k,.147*k,.12,lean*5,f.skin);
   put(heads,i*2+1,f,lean,y+.095*k,.117*k,.09*k,.131,lean*6,f.hair);
   for(let j=0;j<2;j++){
    const side=j?1:-1;
    arms.setColorAt(2*i+j,color.set(f.skin).multiplyScalar(.42));
    fists.setColorAt(2*i+j,color.set(f.skin).multiplyScalar(.45));
    put(shoulders,i*2+j,f,side*.174*k,f.y+.336*k,.077*k,.088*k,.092*k,0,f.shirt);
    put(eyes,i*3+j,f,lean+side*.041*k,y,.027,.02,.018,side*.07,'#160e1b',.11);
    const stripe=f.phase<2.8;
    put(marks,i*3+j,f,side*(stripe?.036:.029),f.y+(stripe?.31:.18)*k,stripe?.085:.023,f.phase<1.2?.012:stripe?.026:.067,.011,
      stripe?side*.36:0,f.energy>.66?accent:f.energy<.38?f.shirt:'#878dae',.135);
   }
   put(eyes,i*3+2,f,lean,y-.062*k,.051,.015,.013,0,'#2c1522',.109);
   put(marks,i*3+2,f,0,f.y+.266*k,.134,.016,.017,0,f.phase>4?'#aab5cd':f.shirt,.131);
  });
  let last=-1;
  function animate(t,since){
   const tick=Math.floor(t*15);
   if(last===tick&&since<0)return;
   last=tick;
   fan.forEach((f,i)=>{
    const u=Math.max(0,Math.min(1,(since-.12*f.row-.12*f.energy)/.75));
    const wave=Math.sin(Math.PI*u);
    const lift=f.energy>.84?.96+.14*Math.sin(t*5+f.phase):wave*(.67+.39*f.energy);
    for(let j=0;j<2;j++){
     const side=j?1:-1,k=f.scale;
     const a=2.99-lift*2.62+.13*Math.sin(t*3+f.phase+j);
     put(arms,i*2+j,f,side*(.174+.191*Math.sin(a))*k,f.y+(.337+.191*Math.cos(a))*k,
      .049,.401*k,.049,-side*a,null,.011);
     put(fists,i*2+j,f,side*(.174+.382*Math.sin(a))*k,f.y+(.337+.382*Math.cos(a))*k,.053,.063,.056,-side*a,null,.014);
    }
   });
   arms.instanceMatrix.needsUpdate=fists.instanceMatrix.needsUpdate=true;
  }
  animate(0,-1);
  return animate;
 }
 return {build};
})(THREE);
