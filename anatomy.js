// Articulated arm skins. Rings bridge the elbow on the joint bisector,
// sharing normals rather than intersecting separate upper/lower cylinders.
window.Anatomy=(T=>{
 const V=()=>new T.Vector3(),N=14;
 const section=[
  [.064,.028,.025,.8],[.13,.033,.031,.94],[.32,.037,.036,1],
  [.57,.045,.045,1],[.74,.052,.049,1],[.86,.048,.046,.99],[.94,.047,.046,.98],
  [1,.046,.045,.94],[1.06,.047,.046,.98],[1.14,.049,.048,1],[1.34,.056,.059,1],
  [1.50,.058,.063,1],[1.65,.057,.058,.98],[1.82,.066,.067,1],
  [2,.071,.072,1],[2.12,.061,.061,.97],[2.2,.037,.038,.96],[2.24,0,0,.94]];
 const circle=Array.from({length:N},(_,i)=>[Math.cos(i*2*Math.PI/N),Math.sin(i*2*Math.PI/N)]);
 function arm(){
  const g=new T.BufferGeometry(),indices=[],tint=[];
  for(let i=0;i<section.length;i++)for(let j=0;j<N;j++){
   const k=i*N+j,l=i*N+(j+1)%N,f=section[i][3];
   tint.push(f,f,f);
   if(i)indices.push(k-N,l-N,k,k,l-N,l);
  }
  g.setIndex(indices);g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  for(const key of ['position','normal'])g.setAttribute(key,new T.BufferAttribute(new Float32Array(tint.length),3).setUsage(T.DynamicDrawUsage));
  // The mesh lives in player space, including during jump shots.
  g.boundingSphere=new T.Sphere(new T.Vector3(0,1.3,0),2);
  return g;
 }
 const fore=V(),up=V(),x=V(),y=V(),z=V(),center=V();
 function flex(g,shoulder,elbow,wrist){
  const {position,normal}=g.attributes;
  fore.subVectors(elbow,wrist).normalize();up.subVectors(shoulder,elbow).normalize();
  x.crossVectors(fore,up);
  if(x.lengthSq()<.0001)x.set(1,0,0).addScaledVector(fore,-fore.x);
  if(x.lengthSq()<.0001)x.set(0,1,0);
  x.normalize();
  const bend=1-fore.dot(up);
  for(let i=0;i<section.length;i++){
   const [q,w,d]=section[i];
   if(q<1)center.lerpVectors(wrist,elbow,q);else center.lerpVectors(elbow,shoulder,q-1);
   const smooth=Math.max(0,1-Math.abs(q-1)/.18);
   center.addScaledVector(up,.014*smooth*smooth).addScaledVector(fore,-.014*smooth*smooth);
   y.lerpVectors(fore,up,Math.max(0,Math.min(1,(q-.82)/.36))).normalize();
   z.crossVectors(y,x);
   const slope=(section[Math.max(0,i-1)][1]-section[Math.min(section.length-1,i+1)][1])/.082;
   for(let j=0;j<N;j++){
    const [a,b]=circle[j],k=i*N+j;
    const r=d*(1+bend*(q>1.17&&q<1.7?.075:0));
    position.setXYZ(k,center.x+w*a*x.x+r*b*z.x,center.y+w*a*x.y+r*b*z.y,center.z+w*a*x.z+r*b*z.z);
    normal.setXYZ(k,a*x.x+b*z.x+slope*y.x,a*x.y+b*z.y+slope*y.y,a*x.z+b*z.z+slope*y.z);
   }
  }
  position.needsUpdate=normal.needsUpdate=true;
 }
 // One reusable mesh for each hand. Curled tips follow the palm on release.
 function hand(){
  const pos=[],tint=[],tri=[];
  function shape(rows,offset,spread){
   const start=pos.length/3;
   rows.forEach(([height,width,depth,curve,light],i)=>{
    for(let j=0;j<N;j++){
     const [a,b]=circle[j],k=start+i*N+j,l=start+i*N+(j+1)%N;
     pos.push(offset+spread*height+a*width,height,curve+b*depth);
     tint.push(light,light,light);
     if(i)tri.push(k-N,k,l-N,k,l,l-N);
    }
   });
  }
  shape([[-.037,0,0,.003,.84],[-.029,.041,.017,.002,.89],[-.014,.046,.024,0,1],[.011,.043,.027,0,1],[.038,.033,.025,0,1],[.06,0,0,0,.87]],0,0);
  for(let j=0;j<4;j++){
   const length=[.058,.064,.06,.049][j],u=j-1.5;
   shape([[-.025-length,0,0,.021,.95],[-.021-length,.007,.007,.018,1],[-.024-length*.64,.010,.011,.008,1],[-.022-length*.4,.010,.011,.003,.93],[-.021,.011,.014,0,1],[-.007,.006,.007,0,.85]],u*.019,-u*.046);
  }
  const geo=new T.BufferGeometry();geo.setIndex(tri);
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));geo.computeVertexNormals();geo.userData.kit=true;
  return geo;
 }
 // Shared rest geometry and two pose-space folds. No updates to shared vertices.
 function garment(base,short){
  const p=base.attributes.position;
  base.morphAttributes.position=[-1,1].map(side=>{
   const a=p.clone();
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const v=Math.atan2(x,z),hem=short?(.5-y):Math.max(0,.52-y*1.95);
    const gather=Math.sin(6*v+side*y*(short?5:21))*.005+Math.cos(10*v-6*y)*.003;
    const wind=side*hem*(short?.009:.006);
    a.setXYZ(i,x+Math.sin(v)*hem*gather+wind,y+hem*.012*Math.sin(v*3+side),z+hem*gather*Math.cos(v)+Math.abs(wind));
   }
   return a;
  });
  return base;
 }
 function fold(mesh,q){
  const a=mesh.morphTargetInfluences;
  a[0]=Math.max(0,Math.min(1,-q));a[1]=Math.max(0,Math.min(1,q));
 }
 return {arm,flex,hand:hand(),garment,fold};
})(THREE);
