// Cross sections run from the lower joint to the upper joint. Geometry is
// shared across lineups. Inverse kinematics only scales the long axis.
window.Athlete = (T=>{
 const shapes=new Map();
 function surface(name,rows,segments=16,profile=null){
  if(shapes.has(name))return shapes.get(name);
  const pos=[],uv=[],tri=[],tint=[];
  rows.forEach(([y,w,d=w,light=1],i)=>{
   for(let j=0;j<=segments;j++){
    const u=j/segments,a=u*2*Math.PI,x=Math.sin(a),z=Math.cos(a);
    const [X,Y,Z,k]=profile?profile(x,z,y,w,d,a,i):[x*w,y,z*d,1];
    pos.push(X,Y,Z);uv.push(u,(i/(rows.length-1)));
    const L=light*k;tint.push(L,L,L);
    if(i&&j){const q=i*(segments+1)+j,r=q-segments-1;tri.push(r-1,r,q,q,q-1,r-1)}
   }
  });
  const g=new T.BufferGeometry();
  for(const [key,data,n] of [['position',pos,3],['uv',uv,2],['color',tint,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,n));
  g.setIndex(tri);g.computeVertexNormals();
  const normals=g.attributes.normal;
  for(let j=0;j<rows.length;j++){
   const a=j*(segments+1),b=a+segments;
   const v=new T.Vector3().fromBufferAttribute(normals,a).add(new T.Vector3().fromBufferAttribute(normals,b)).normalize();
   for(const i of [a,b])normals.setXYZ(i,v.x,v.y,v.z);
  }
  g.userData.kit=true;shapes.set(name,g);return g;
 }
 const specs={
  upper:[[-.52,.04,.04,.8],[-.37,.051],[-.15,.058],[.03,.062],[.19,.058],[.35,.067],[.5,.065,.065,.92],[.58,.044],[.6,0]],
  fore:[[-.52,.031,.031,.76],[-.35,.034],[-.16,.038],[.14,.051],[.26,.052],[.44,.047],[.51,.042]],
  thigh:[[-.51,.055],[-.34,.066],[-.11,.079],[.24,.088],[.5,.082]],
  calf:[[-.5,.034],[-.28,.038],[-.02,.049],[.16,.063],[.26,.065],[.42,.056],[.51,.055]],
  sock:[[-.52,.043,.043,.8],[-.37,.045],[-.15,.044],[.31,.048],[.39,.051],[.49,.051],[.5,.045]],
  shorts:[[-.5,.078,.082,.6],[-.49,.108,.107],[-.42,.109,.106],[-.22,.11,.105],[.02,.109,.103],[.19,.105,.104],[.36,.1,.104,.86],[.48,.093,.092,.73],[.5,.055,.055,.64]],
  waist:[[-.108,.133,.085,.68],[-.076,.164,.109,.86],[-.037,.174,.116,.92],[.006,.171,.118,.91],[.016,.172,.12,.58],[.034,.166,.119,.74],[.043,.152,.108]],
  neck:[[-.5,.094,.084,.78],[-.3,.069,.069,.82],[.02,.059,.065,.7],[.49,.065,.068,.49]]
 };
 function part(name){
  if(name==='waist')return surface(name,specs[name],32,(x,z,y,w,d,a)=>{
   const crease=Math.sin(9*a+8*y)+Math.cos(5*a-11*y);
   const v=Math.max(0,-y*8);
   return [x*(w+.002*crease),y+.025*v*(1-x*x),z*(d+.004*v*crease)+.009*v,.97+.055*v*crease];
  });
  if(name==='shorts')return surface(name,specs[name],24,(x,z,y,w,d,a)=>{
   const fold=Math.cos(7*a+.7*y)+.55*Math.cos(11*a-3*y);
   return [x*(w+fold*.003),y,z*(d+fold*.004),.935+.065*fold];
  });
  return surface(name,specs[name]);
 }
 function torso(){
  const rows=[[-.25,.152,.108,.66],[-.218,.16,.111,.89],[-.186,.163,.114],[-.15,.158,.108],[-.11,.151,.104],[-.067,.154,.107],[-.026,.163,.111],[.019,.174,.116],[.066,.183,.124],[.107,.197,.129],[.15,.2,.125],[.192,.198,.115],[.224,.184,.105],[.244,.163,.09],[.254,.127,.078],[.26,.079,.069]];
  return surface('tank',rows,48,(x,z,y,w,d,a,i)=>{
   const hem=Math.max(0,1-(y+.18)*5);
   const fold=.65*Math.cos(a*11+5*y)+.45*Math.sin(a*7-7*y)+.28*Math.cos(a*17-9*y);
   const v=fold*(.003+.005*hem)*(.45+.55*x*x);
   const collar=i<11?0:(i-11)/4;
   const dip=collar*collar*(.021+.048*Math.max(0,z))*Math.pow(Math.abs(z),4);
   return [x*(w+v),y-dip,z*(d+v)+(y+.16)*.023,.97+fold*(.03+.09*hem)-.14*collar*collar];
  });
 }
 // Profiled, overlapping fingers, one draw call per hand.
 function palm(){
  const rows=[[-.085,0,0],[-.081,.018,.018],[-.064,.038,.024],[-.027,.049,.03],[.01,.047,.029],[.042,.037,.026],[.061,.03,.024],[.072,0,0]];
  return surface('palm',rows,32,(x,z,y,w,d)=>{
   const crease=(.5+.5*Math.cos(Math.PI*4*x))**6*Math.min(1,Math.max(0,-y*22));
   return [x*w,y+.005*crease,z*d+.014*Math.max(0,-y*12)**2,.98-.21*crease];
  });
 }
 // Contoured trainers from heel to toe, with a raised toe box and rolled sole.
 function trainer(sole){
  const sections=sole?
   [[-.107,.001,.025,.025],[-.098,.041,.013,.055],[-.08,.054,.001,.057],[-.03,.057,0,.047],[.04,.05,.009,.038],[.092,.064,.001,.036],[.145,.066,0,.036],[.181,.05,.01,.042],[.202,.031,.023,.052],[.213,0,.046,.046]]:
   [[-.096,0,.08,.08],[-.089,.041,.045,.138],[-.069,.05,.039,.159],[-.025,.054,.037,.137],[.02,.051,.035,.15],[.043,.05,.033,.146],[.082,.054,.031,.105],[.114,.062,.03,.088],[.16,.057,.032,.078],[.193,.038,.036,.069],[.207,0,.05,.05]];
  return surface(sole?'midsole':'sneaker',sections.map(([y,w,d])=>[y,w,d]),22,(x,z,along,width,lo,a,i)=>{
   const hi=sections[i][3],round=t=>Math.sign(t)*Math.pow(Math.abs(t),.68);
   return [width*round(x),lo+(hi-lo)*(.5-.5*round(z)),along,.83-.17*z];
  });
 }
 function material(color,map,shine=0x0b0908){
  return new T.MeshPhongMaterial({color,map:map||null,vertexColors:true,specular:shine,shininess:22});
 }
 function trim(c,w,h,base,accent,alt){
  c.fillStyle=base;c.fillRect(0,0,w,h);
  c.fillStyle=alt;c.fillRect(0,0,w,64);c.fillRect(0,h-51,w,51);
  c.fillStyle=accent;c.fillRect(0,66,w,7);c.fillRect(0,h-42,w,9);
  for(const x of [w/4,3*w/4]){
   c.save();c.translate(x,0);
   c.beginPath();c.moveTo(-26,0);c.lineTo(26,0);c.lineTo(26,h-128);c.lineTo(60,h-48);c.lineTo(-60,h-48);c.lineTo(-26,h-128);c.closePath();
   c.fillStyle=alt;c.fill();c.strokeStyle=accent;c.lineWidth=5;c.stroke();
   for(let j=0;j<3;j++){c.fillStyle=accent;c.fillRect(-13,247+j*14,26,6)}
   c.restore();
  }
 }
 return {part,torso,palm,material,trim,trainer};
})(THREE);
