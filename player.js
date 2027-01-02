/* Court to Crown: a player on the court. Turns the game's poses into joints for the body in body.js,
   and carries what is worn on top: glasses, goggles, buns, watch, chain and a head drawn from a photo.
   Needs three.min.js, gear-mesh.js and body.js. */
window.CourtPlayer=({THREE:T,tex,canvas,JERSEY,HAIR,kicks=()=>null})=>{
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),E=(x=0,y=0,z=0)=>new T.Euler(x,y,z);
/* A ghost is light on a real body: bright at the edges, with bands that climb. The veil keeps only its front. */
const bones='#include <common>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n';
const ghostMat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,uniforms:{t:{value:0}},
 vertexShader:bones+'varying vec3 n,v;varying float y;void main(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\n vec4 p=modelViewMatrix*vec4(transformed,1.);n=normalize(normalMatrix*objectNormal);v=normalize(-p.xyz);y=(modelMatrix*vec4(transformed,1.)).y;gl_Position=projectionMatrix*p;}',
 fragmentShader:'uniform float t;varying vec3 n,v;varying float y;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.7);float s=.8+.2*smoothstep(.42,.58,fract(y*26.-t*1.6));gl_FragColor=vec4(vec3(.5,.88,1.)*(f*1.2+.12)*s,1.);}'});
const veil=new T.MeshBasicMaterial({colorWrite:false,transparent:true});
function gearGeometry(n){
 const [coords,index]=GearMesh[n],g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(coords.map(x=>x/10000),3));
 g.setIndex(index);g.computeVertexNormals();return g;
}
/* A masked photo or a drawing, as a solid: the outline of the drawing is blown up like a balloon, the drawing goes on the front
   and hair on the back. img.sheet holds one photo or 3 x 2 expressions, img.meta where chin, nose and ears are. */
const MOODS = ['neutral', 'blink', 'focus', 'flight', 'win', 'miss'];
const drawnHead = img => { if (img.geo) return img; const m = img.meta, C = img.sheet.width / (img.photo ? 1 : 3), n = 160, G = 56, a = canvas(n, n, c => c.drawImage(img.sheet, 0, 0, C, C, 0, 0, n, n)).getContext('2d').getImageData(0, 0, n, n).data, S = .335 / m.fh, px = S / n, D = .128, flat = m.line * S * 1.3, dist = new Float32Array(n * n);
  const out = []; for (let y = -1; y <= n; y++) for (let x = -1; x <= n; x++) if (x < 0 || y < 0 || x >= n || y >= n || a[(y * n + x) * 4 + 3] < 128) { let edge = false; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = x + u, q = y + v; if (p >= 0 && q >= 0 && p < n && q < n && a[(q * n + p) * 4 + 3] >= 128) edge = true; } if (edge) out.push(x, y); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (a[(y * n + x) * 4 + 3] >= 128) { let b = 1e9; for (let i = 0; i < out.length; i += 2) b = Math.min(b, (x - out[i]) ** 2 + (y - out[i + 1]) ** 2); dist[y * n + x] = Math.max(0, Math.sqrt(b) * px - flat); }
  let z = dist.map(d => { const k = 1 - Math.min(1, d / D); return Math.sqrt(1 - k * k); }); for (let pass = 0; pass < 4; pass++) { const o = z.slice(); for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; o[i] = dist[i] ? (z[i] * 2 + z[i - 1] + z[i + 1] + z[i - n] + z[i + n]) / 6 : 0; } z = o; }
  /* the solid ends just inside the drawn ink line; its rim is snapped to that edge so both halves meet cleanly */
  const inner = (x, y) => x >= 0 && y >= 0 && x < n && y < n && dist[y * n + x] > 0, rim = []; let below = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (inner(x, y)) { if (!(inner(x - 1, y) && inner(x + 1, y) && inner(x, y - 1) && inner(x, y + 1))) rim.push(x, y); if (y / n > m.chin[1] + m.fh * .07) below++; } img.long = below > n * n * .008;
  const snap = (u, v) => { const X = u * n - .5, Y = v * n - .5; let b = 1e9, k = 0; for (let i = 0; i < rim.length; i += 2) { const d = (X - rim[i]) ** 2 + (Y - rim[i + 1]) ** 2; if (d < b) { b = d; k = i; } } let x = 0, y = 0, w = 0; for (let i = 0; i < rim.length; i += 2) { const d = (rim[k] - rim[i]) ** 2 + (rim[k + 1] - rim[i + 1]) ** 2; if (d < 9) { const g = Math.exp(-d / 4); x += rim[i] * g; y += rim[i + 1] * g; w += g; } } return [(x / w + .5) / n, (y / w + .5) / n]; };
  const grid = []; for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) { const u = i / G, v = j / G; grid.push(inner(Math.round(u * n - .5), Math.round(v * n - .5)) ? [u, v, 1] : [...snap(u, v), 0]); }
  const at = (u, v) => { const x = clamp(u * n - .5, 0, n - 1.001), y = clamp(v * n - .5, 0, n - 1.001), i = x | 0, j = y | 0, p = x - i, q = y - j; return lerp(lerp(z[j * n + i], z[j * n + i + 1], p), lerp(z[(j + 1) * n + i], z[(j + 1) * n + i + 1], p), q); };
  const cx = (m.chin[0] + m.nose[0] + m.brow[0]) / 3, make = side => { const pos = [], uv = [], idx = []; for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) { const [u, v, inn] = grid[j * (G + 1) + i], h = inn ? at(u, v) : 0; let d = side * h * (side > 0 ? .118 : .15); if (side > 0 && inn) { const X = (u - m.nose[0]) * S, Y = (v - m.nose[1]) * S, t = clamp((v - m.brow[1]) / (m.nose[1] - m.brow[1]), 0, 1); d += .026 * Math.exp(-(X * X) / .0004 - (Y > 0 ? Y * Y / .0002 : 0) - (Y < 0 ? (1 - t) * 2.2 : 0)); } pos.push((u - cx) * S, (m.chin[1] - v) * S, d); uv.push(u, 1 - v); } const on = (i, j) => { const p = j * (G + 1) + i; return grid[p][2] || grid[p + 1][2] || grid[p + G + 1][2] || grid[p + G + 2][2]; };
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) if (on(i, j)) { const p = j * (G + 1) + i, q = p + 1, r = p + G + 1, s = r + 1; side > 0 ? idx.push(p, r, q, q, r, s) : idx.push(p, q, r, q, s, r); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  /* back of the head: hair down to the nape, skin below the ears when the hair is short */
  const rgb = c => `rgb(${c})`, back = canvas(256, 256, c => { c.drawImage(img.sheet, 0, 0, C, C, 0, 0, 256, 256); c.globalCompositeOperation = 'source-in'; c.fillStyle = rgb(m.bald ? m.skin : m.hair); c.fillRect(0, 0, 256, 256); c.globalCompositeOperation = 'source-atop'; const y = (m.ear + m.fh * .2) * 256, X = m.chin[0] * 256, w = m.fw * 256; c.fillStyle = rgb(m.skin); if (!img.long) { c.beginPath(); c.moveTo(X - w * .62, y - w * .06); c.quadraticCurveTo(X, y + w * .22, X + w * .62, y - w * .06); c.lineTo(X + w * .62, 256); c.lineTo(X - w * .62, 256); c.fill(); }
    if (!m.bald && !img.photo) { c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(X + i * w * .05, y - w * 1.0); c.quadraticCurveTo(X + i * w * .17, y - w * .7, X + i * w * .13, y - w * .12); c.stroke(); } } });
  img.geo = [make(1), make(-1)]; img.tex = new T.CanvasTexture(img.sheet); img.tex.anisotropy = 8; if (!img.photo) img.tex.repeat.set(1 / 3, 1 / 2); img.back = new T.CanvasTexture(back); return img; };
const std=o=>new T.MeshStandardMaterial({roughness:.6,metalness:0,envMapIntensity:.5,...o});
let curls;
const curly=()=>curls||=(()=>{const g=new T.SphereGeometry(.043,36,26),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+.055*Math.sin(x*310+2*Math.sin(y*150))*Math.sin(y*280)*Math.sin(z*330+1)+.03*Math.sin(Math.atan2(z,x)*3+y*170);p.setXYZ(i,x*n,y*n*.93,z*n)}g.computeVertexNormals();g.userData.kit=true;return g})();
const FACE=V(0,1.62,.075).sub(Body.J.head);          // between the eyes, seen from the head joint
class Player{
 constructor(av,ex,img,isGhost,away=false,isBench=false){
  const g=this.g=new T.Group(),tone=img&&!isGhost&&img.meta.tone;
  this.kit=av.slice();this.away=away;this.label=-1;this.ghost=!!isGhost;this.now='';
  const cartoon=!!img&&!isGhost,shirt=isGhost?null:Body.jersey(av,JERSEY,away,'',!isBench);if(shirt)shirt.offset.x=.5;
  const rig=this.rig=new Body.Rig(av,ex,{group:g,JERSEY,HAIR,shirt,kick:av[3]===4?'#ff3d14':JERSEY[av[3]],ghost:isGhost?ghostMat:null,veil,away,cartoon,bald:img&&img.meta.bald,tone:tone?`rgb(${tone.map(v=>Math.round(v*.87))})`:null});
  this.kick=isGhost?ghostMat:rig.kick;this.defaultKick=this.kick.color?.clone();
  // Names the rest of the game uses. The skeleton follows them, or they follow the skeleton.
  const child=(p=g)=>{const o=new T.Object3D();p.add(o);return o};
  this.torso=child();this.crown=child();this.watchAt=child();this.hand=[child(),child()];this.foot=[child(),child()];
  this.head={rotation:E()};this.shirt={material:rig.shirtMaterial,scale:V(1,1,1),rotation:E()};
  if(cartoon){
   this.img=drawnHead(img);
   for(let i=0;i<2;i++){const map=i?img.back:img.tex,m=new T.MeshStandardMaterial({map,color:0x9a9a9a,emissive:0x707070,emissiveMap:map,roughness:.8,envMapIntensity:.2}),o=new T.Mesh(img.geo[i],m);o.castShadow=true;o.scale.setScalar(.8);o.position.set(0,-.093,.018);this.crown.add(o)}
  }else if(!isGhost)this.wear(av,ex);
  g.traverse(o=>o.layers.enable(1));
  this.pose({y:0,c:.07,l:.08,hR:[-.36,1.02,.22],hL:[.33,.95,.1],fL:[.2,0,.14],fR:[-.17,0,-.07]});this.settle();
 }
 wear(av,ex){
  const on=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.copy(FACE).add(V(x,y,z));o.castShadow=true;this.crown.add(o);return o};
  if(av[1]===3&&!av[6]?.[4]){const m=std({color:HAIR[av[2]],roughness:.85,bumpMap:null});for(const s of [-1,1]){const o=on(curly(),m,s*.05,.062,-.082);o.rotation.set(-.3,s*.8,-s*.5)}}
  if(ex[2]===1){
   const frame=std({color:'#15110f',roughness:.28}),glass=new T.MeshStandardMaterial({color:'#dfeeff',transparent:true,opacity:.13,roughness:.04,envMapIntensity:1.6,depthWrite:false});
   for(const s of [-1,1]){
    const o=on(new T.TorusGeometry(.0225,.0021,10,36),frame,s*.0325,-.003,.083);o.scale.set(1.12,.92,1);o.rotation.y=s*.2;
    const l=on(new T.CircleGeometry(.0225,28),glass,s*.0325,-.003,.083);l.scale.copy(o.scale);l.rotation.copy(o.rotation);l.castShadow=false;
    const arm=on(new T.CylinderGeometry(.0018,.0014,.098,6),frame,s*.0675,.003,.03);arm.rotation.set(Math.PI/2,0,s*-.14);
   }
   const b=on(new T.TorusGeometry(.0085,.0018,8,16,Math.PI),frame,0,-.002,.0885);b.scale.y=.6;
  }
  if(ex[2]===2){
   const lens=new T.MeshStandardMaterial({color:'#ff8a1e',transparent:true,opacity:.6,roughness:.05,metalness:.2,envMapIntensity:1.6,side:T.DoubleSide}),strap=std({color:'#17120f',roughness:.85,side:T.DoubleSide});
   const curve=(r,h,a,m,y=0)=>{const o=on(new T.CylinderGeometry(r,r,h,40,1,true,-a,a*2),m,0,y,.0);o.scale.z=1.24;return o};
   curve(.0745,.036,.86,lens,-.002);for(const y of [-.021,.017])curve(.0752,.0042,.88,strap,y);
   const back=on(new T.CylinderGeometry(.0775,.0775,.013,40,1,true,.84,Math.PI*2-1.68),strap,0,0,-.012);back.scale.z=1.26;
  }
 }
 /** what the wardrobe adds: watch and chain ids, name on the jersey; paint(id) gives the colour */
 dress(watch,chain,label,paint,name){
  for(const [k,id] of [[0,watch],[1,chain]]){
   const key=k?'chain':'watch';
   if(!this[key]&&id>=0){
    const o=this[key]=new T.Mesh(gearGeometry(k),new T.MeshStandardMaterial({metalness:.85,roughness:.28,envMapIntensity:1.2}));o.castShadow=true;(k?this.torso:this.watchAt).add(o);
    if(k){o.position.set(0,-.012,.012);o.scale.setScalar(.96)}
    else{o.scale.setScalar(.94);const face=new T.Mesh(new T.CylinderGeometry(.019,.019,.004,24),new T.MeshStandardMaterial({color:0x102032,roughness:.1}));face.rotation.x=Math.PI/2;face.position.z=.051;o.add(face)}
    o.traverse(x=>x.layers.enable(1));
   }
   if(this[key]){this[key].visible=id>=0;if(id>=0)this[key].material.color.set(paint(id))}
  }
  if(this.label!==label&&!this.ghost){this.label=label;const m=this.shirt.material,t=Body.jersey(this.kit,JERSEY,this.away,name,true);t.offset.x=.5;m.map.dispose();m.map=t}
 }
 free(){
  this.rig.free();this.img?.geo.forEach(g=>g.dispose());
  for(const at of [this.crown,this.torso,this.watchAt])at.traverse(o=>{if(!o.isMesh)return;if(!o.geometry.userData.kit)o.geometry.dispose();o.material.map?.dispose();o.material.dispose()});
  this.g.parent?.remove(this.g);
 }
 /** change the expression: another cell of the drawn sheet, or the muscles of the face */
 mood(n){
  if(this.now===n)return;this.now=n;
  if(this.img){if(this.img.photo)return;const k=Math.max(0,MOODS.indexOf(n));this.img.tex.offset.set(k%3/3,k<3?.5:0);return}
  this.rig.express(n);
 }
 pose(p){
  this.g.footHeight=p.y;
  // Shift weight onto the planted foot. Keep ball targets in player space.
  const load=clamp((p.fR[1]-p.fL[1])*.24,-.036,.036)*clamp(1-p.y*8,0,1);
  const y=p.y,hip=V(load,.95-p.c+y,0),turn=E(p.l,p.tw||0,p.roll||0),tq=new T.Quaternion().setFromEuler(turn),legs=[],arms=[];
  this.torso.position.copy(hip);this.torso.quaternion.copy(tq);
  this.head.rotation.set(-p.l*.8+(p.nod||0),p.turn||0,-.54*(p.roll||0));
  const crossed=p.hL[0]<0&&p.hR[0]>0;
  for(let i=0;i<2;i++){
   const s=i?-1:1,f=i?p.fR:p.fL,a=V(load+s*.1,hip.y-.02,0),an=V(f[0],f[1]+y*.92+.1,f[2]-y*.25),k=Body.knee(a,an,.43,.43,V(s*.22+(an.x-a.x)*.65,0,1)),pitch=clamp(y*1.4+f[1]*(2.1-clamp(f[2],-.3,.3)*3),0,.54);
   // The foot turns about its ball: the heel lifts, the toes stay where they push off.
   const foot=new T.Quaternion().setFromEuler(E(pitch,s*.15,0)),sole=V(an.x,an.y-.1,an.z);
   legs.push({a,kn:k.at,pole:k.pole,an,sole,foot});this.foot[i].position.copy(sole);this.foot[i].quaternion.copy(foot);this.foot[i].rotation.y=s*.15;
   const h=V(...(i?p.hR:p.hL));h.y+=y-p.c*.8;
   const sh=V(s*.194,.443,0).applyQuaternion(tq).add(hip),pole=V(s*(p.tap===s?.44:.75),-.7,-.35),el=Body.knee(sh,h,.297,.283,pole).at;
   arms.push({sh,h,pole,el,wrist:p.wrist&&i===(p.leftWrist?0:1)?p.wrist:0,flat:p.transfer!=null?.8*(.5-s*p.transfer*.5):p.tap===s?.8:0,tuck:crossed});this.hand[i].position.copy(h);
  }
  this.joints={hip,torso:turn,pelvis:E(0,(p.tw||0)*.21+(p.pelvis||0),0),head:this.head.rotation,legs,arms};
  this.g.updateMatrixWorld();
 }
 /** last step before the picture: hands find the ball, clothes and hair follow the movement */
 settle(ball,dt=0,t=0,calm=false){
  const rig=this.rig,at=ball?this.g.worldToLocal(V().copy(ball)):null,q=this.g.position;
  if(dt>0&&dt<.2){
   const c=Math.cos(-this.g.rotation.y),s=Math.sin(-this.g.rotation.y),was=this.was||=V().copy(q).setY(this.g.footHeight),hop=(this.g.footHeight-was.y)/dt;
   let dx=(q.x-was.x)/dt,dz=(q.z-was.z)/dt;if(Math.hypot(dx,dz)>14)dx=dz=0;const fwd=clamp(dz*c-dx*s,-7,7),side=clamp(dx*c+dz*s,-7,7),lift=clamp(hop,-4,4);
   this.run=lerp(this.run||0,Math.hypot(fwd,side),1-Math.exp(-dt*8));
   const w=calm?.35:1;rig.goal={L:w*(fwd*.022-lift*.03+side*.01),R:w*(fwd*.022-lift*.03-side*.01),tail:w*(fwd*.07-lift*.09),tx:w*side*.05};
   was.copy(q).setY(this.g.footHeight);
  }
  rig.settle(this.joints,{ball:at,breath:(this.shirt.scale.x-1)+(calm?0:.006*Math.sin(t*2.1+this.g.id))});
  rig.live(dt,0,t);
  this.crown.position.copy(rig.headAt);this.crown.quaternion.copy(rig.headQ);
  const L=rig.side.L;this.watchAt.position.lerpVectors(L.h,L.el,.13);this.watchAt.quaternion.setFromUnitVectors(V(0,1,0),V().subVectors(L.h,L.el).normalize());
  this.shirt.scale.x=1;
 }
}
return {Player,ghostMat,veil,MOODS,ready:Body.ready};
};
