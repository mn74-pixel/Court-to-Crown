/* The picture of the weather: rain, snow, fog and wind over the open courts. The graphics chip moves every drop,
   so the processor only counts time. Skyfall(T,scene) → {set(kind), tick(t,calm), gloss, get kind()}. Rules: weather.js. */
window.Skyfall=(T,scene)=>{
'use strict';
const root=new T.Group();root.visible=false;scene.add(root);
const clock={value:0},box=[15,9,17],mid=[0,0,4.5];
let kind='clear',made={},keep=null,floor=null;
const seeded=n=>{let a=n>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}};
const wrap='vec3 fly(vec3 p,vec3 v){vec3 b=vec3('+box.map(n=>n.toFixed(1)).join(',')+');vec3 q=mod(p*b+v*t,b);return q+vec3('+(mid[0]-box[0]/2).toFixed(2)+',0.,'+(mid[2]-box[2]/2).toFixed(2)+');}';
const flat=(vertexShader,fragmentShader,extra={})=>new T.ShaderMaterial({uniforms:{t:clock,dpr:{value:1}},vertexShader:'uniform float t;uniform float dpr;'+wrap+vertexShader,fragmentShader,transparent:true,depthWrite:false,...extra});
const dust=(n,seed)=>{const r=seeded(seed),a=new Float32Array(n*3),b=new Float32Array(n);for(let i=0;i<n;i++){a[i*3]=r();a[i*3+1]=r();a[i*3+2]=r();b[i]=r()}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('k',new T.BufferAttribute(b,1));return g};
const add=(o,order=6)=>{o.frustumCulled=false;o.renderOrder=order;return o};
/** a soft bank of cloud all around, behind the players and in front of the skyline */
function bank(color,top,strength){
 const m=new T.ShaderMaterial({uniforms:{c:{value:new T.Color(color)},t:clock},side:T.BackSide,transparent:true,depthWrite:false,
  vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 p;uniform vec3 c;uniform float t;void main(){float a=atan(p.z,p.x),n=.5+.5*sin(a*5.+t*.05+sin(p.y*.4+a*3.));float h=smoothstep('+top.toFixed(1)+',-2.,p.y+n*2.5);gl_FragColor=vec4(c,h*'+strength.toFixed(2)+');}'});
 const o=add(new T.Mesh(new T.CylinderGeometry(26,26,34,40,1,true),m),-3);o.position.set(0,8,5.5);return o;
}
const build={
 rain(){
  const n=520,r=seeded(8),a=new Float32Array(n*6),e=new Float32Array(n*2);
  for(let i=0;i<n;i++){const x=r(),y=r(),z=r();a.set([x,y,z,x,y,z],i*6);e[i*2]=0;e[i*2+1]=1}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('e',new T.BufferAttribute(e,1));
  const drops=add(new T.LineSegments(g,flat('attribute float e;varying float v;void main(){vec3 q=fly(position,vec3(-.9,-13.,.5));q+=vec3(.03,.42,-.016)*e;v=e;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}','varying float v;void main(){gl_FragColor=vec4(.78,.88,1.,.05+.3*(1.-v));}')));
  // Rings where the drops land: each lives a third of a second at a new place.
  const m=360,s=dust(m,21),rings=add(new T.Points(s,flat('attribute float k;varying float l;float h(float n){return fract(sin(n)*43758.5453);}void main(){float c=t*2.6+k*9.,n=floor(c);l=fract(c);vec3 q=vec3((h(n+k*91.)-.5)*15.,.012,h(n*1.7+k*37.)*15.-2.5);vec4 at=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*at;gl_PointSize=dpr*(5.+62.*l)/max(1.,-at.z);}','varying float l;void main(){vec2 p=(gl_PointCoord-.5)*vec2(2.,4.6);float d=length(p);float r=smoothstep(.72,.86,d)*smoothstep(1.,.88,d);gl_FragColor=vec4(.86,.93,1.,r*(1.-l)*.6);}')),1);
  return [bank('#56627c',14,.8),rings,drops];
 },
 snow(){
  const flakes=add(new T.Points(dust(620,5),flat('attribute float k;varying float a;void main(){vec3 q=fly(position,vec3(.25,-.85-.5*k,.1));q.x+=sin(t*(.6+k)+k*40.)*.28;q.z+=cos(t*(.5+k)+k*17.)*.22;vec4 at=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*at;gl_PointSize=dpr*(14.+20.*k)/max(1.,-at.z);a=.55+.4*k;}','varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,1.,1.,a*smoothstep(1.,.35,d));}')));
  return [bank('#a9b6cd',13,.86),flakes];
 },
 fog(){
  const puffs=add(new T.Points(dust(46,12),flat('attribute float k;varying float a;void main(){vec3 q=fly(position,vec3(.35+.2*k,0.,.05));q.y=.25+k*1.5;vec4 at=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*at;gl_PointSize=min(420.*dpr,dpr*(1300.+900.*k)/max(1.,-at.z));float edge=abs(q.x)/'+(box[0]/2).toFixed(1)+';a=(1.-edge*edge)*smoothstep(3.,7.,-at.z);}','varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.8,.84,.9,.075*a*smoothstep(1.,0.,d));}')));
  return [bank('#aab4c2',19,.95),puffs];
 },
 wind(){
  const leaves=add(new T.Points(dust(70,31),flat('attribute float k;varying float s;varying vec3 c;void main(){vec3 q=fly(position,vec3(5.5+2.*k,-.35,1.2));q.y=.1+mod(q.y,3.4)*(.4+.6*k)+.25*sin(t*3.+k*30.);s=t*(5.+4.*k)+k*20.;c=mix(vec3(.95,.55,.2),vec3(.72,.78,.36),step(.6,k));vec4 at=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*at;gl_PointSize=dpr*56./max(1.,-at.z);}','varying float s;varying vec3 c;void main(){vec2 p=gl_PointCoord-.5;float a=cos(s),b=sin(s);p=vec2(a*p.x-b*p.y,(b*p.x+a*p.y)*(2.2+1.4*sin(s*1.3)));if(length(p)>.46)discard;gl_FragColor=vec4(c*(.8+.3*a),.95);}')));
  const n=60,r=seeded(3),a=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const x=r(),y=r(),z=r();a.set([x,y,z,x,y,z],i*6);e[i*2+1]=1}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('e',new T.BufferAttribute(e,1));
  return [leaves,add(new T.LineSegments(g,flat('attribute float e;varying float v;void main(){vec3 q=fly(position,vec3(8.,0.,1.7));q-=vec3(.9,0.,.19)*e;q.y=q.y*.4+.3;v=e;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}','varying float v;void main(){gl_FragColor=vec4(1.,.96,.88,.16*(1.-v));}')))];
 }
};
const light={rain:{sun:.5,fog:['#4a566e',15,60],paint:.62,gloss:.6},snow:{sun:.72,fog:['#9fb0c8',15,58],paint:1.08,gloss:.12},fog:{sun:.62,fog:['#a3adbb',8,34],paint:.9,gloss:.2},wind:{sun:.95,fog:null,paint:1,gloss:0}};
/** call after the court is chosen; `court` is the floor, `sun` the main light, `photo` a photographed place */
function set(next,sun,court,photo){
 if(keep){keep.sun.intensity=keep.power;keep.court.material.color.copy(keep.paint);scene.fog.color.copy(keep.fog);scene.fog.near=keep.near;scene.fog.far=keep.far;keep=null}
 kind=build[next]?next:'clear';root.visible=kind!=='clear';
 for(const k in made)for(const o of made[k])o.visible=k===kind;
 if(kind==='clear')return;
 if(!made[kind]){made[kind]=build[kind]();root.add(...made[kind])}
 if(kind!=='wind')made[kind][0].visible=!photo;          // a photographed place has its own haze
 const l=light[kind];
 keep={sun,power:sun.intensity,court,paint:court.material.color.clone(),fog:scene.fog.color.clone(),near:scene.fog.near,far:scene.fog.far};
 sun.intensity*=l.sun;court.material.color.multiplyScalar(l.paint);
 if(l.fog){scene.fog.color.set(l.fog[0]);scene.fog.near=l.fog[1];scene.fog.far=l.fog[2]}
}
return {set,get kind(){return kind},get wet(){return kind==='rain'?1:0},get gloss(){return light[kind]?.gloss||0},
 tick(t,dpr){if(root.visible){clock.value=t%3600;for(const o of made[kind])if(o.material.uniforms.dpr)o.material.uniforms.dpr.value=dpr}}};
};
