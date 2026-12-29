/* Court lens: everything that happens to the picture between the 3D scene and the screen.
   High-range target, glow, floor mirror, reflected light room and an automatic quality step-down.
   The high-pass, mip-chain glow, mirrored camera and light room follow the three.js r149 examples
   LuminosityHighPassShader, UnrealBloomPass, Reflector and RoomEnvironment (MIT, see three-LICENSE.txt). */
window.CourtLens=(T,gl)=>{
 const MIRROR=1,ctx=gl.getContext(),info=gl.capabilities;
 const size=new T.Vector2(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const quad=new T.Mesh(new T.BufferGeometry());
 quad.geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 quad.frustumCulled=false;
 const stage=new T.Scene();stage.add(quad);
 const vert='varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
 const pass=(uniforms,fragmentShader,extra)=>new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:'varying vec2 v;'+fragmentShader,depthTest:false,depthWrite:false,toneMapped:false,...extra});
 function paint(material,target){quad.material=material;gl.setRenderTarget(target);gl.render(stage,eye)}

 // ---- What this device can do -------------------------------------------------
 const half=info.isWebGL2&&(gl.extensions.has('EXT_color_buffer_half_float')||gl.extensions.has('EXT_color_buffer_float'));
 const target=(w,h,o)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,...o});
 function works(){
  if(!half)return false;
  const probe=target(8,8,{depthBuffer:true,samples:4});
  gl.setRenderTarget(probe);
  const ok=ctx.checkFramebufferStatus(ctx.FRAMEBUFFER)===ctx.FRAMEBUFFER_COMPLETE;
  gl.setRenderTarget(null);probe.dispose();return ok;
 }
 // 3 everything, 2 smaller mirror, 1 glow without mirror, 0 plain picture.
 let level=works()?3:0;const best=level;
 let film=null,chain=[],mirror=null;

 // ---- Glow -------------------------------------------------------------------
 const px=new T.Vector2();
 const bright=pass({map:{value:null},px:{value:px}},`uniform sampler2D map;uniform vec2 px;
 vec3 hot(vec2 o){vec3 c=min(texture2D(map,v+o*px).rgb,vec3(3.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(1.04,1.7,l);}
 void main(){gl_FragColor=vec4((hot(vec2(-1.,-1.))+hot(vec2(1.,-1.))+hot(vec2(-1.,1.))+hot(vec2(1.,1.)))*.25,1.);}`);
 const down=pass({map:{value:null},px:{value:px}},`uniform sampler2D map;uniform vec2 px;
 void main(){vec4 c=texture2D(map,v)*.5;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);c+=texture2D(map,v+o*px)*.125;}gl_FragColor=c;}`);
 const up=pass({map:{value:null},px:{value:px},k:{value:1}},`uniform sampler2D map;uniform vec2 px;uniform float k;
 void main(){vec4 c=texture2D(map,v)*4.;
 c+=(texture2D(map,v+vec2(px.x,0.))+texture2D(map,v-vec2(px.x,0.))+texture2D(map,v+vec2(0.,px.y))+texture2D(map,v-vec2(0.,px.y)))*2.;
 c+=texture2D(map,v+px)+texture2D(map,v-px)+texture2D(map,v+vec2(px.x,-px.y))+texture2D(map,v+vec2(-px.x,px.y));
 gl_FragColor=c*k/16.;}`,{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:true});
 const grade=pass({map:{value:null},glow:{value:null},t:{value:0},grain:{value:1},power:{value:.8},cool:{value:0}},`uniform sampler2D map,glow;uniform float t,grain,power,cool;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 void main(){
  vec3 c=texture2D(map,v).rgb+texture2D(glow,v).rgb*power;
  // Leave the painted colours alone and roll only the brightest part off, like film.
  vec3 over=max(c-.82,0.);c=min(c,vec3(.82))+.18*(1.-exp(-over/.18));
  float l=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(l),c,1.07);
  c=mix(c,c*c*(3.-2.*c),.17);
  c+=vec3(-.004,.002,.014)*(1.+cool)*(1.-smoothstep(0.,.5,l));
  vec2 e=(v-.5)*vec2(1.,.86);c*=1.-.62*smoothstep(.16,.62,dot(e,e)*1.5);
  c+=(hash(gl_FragCoord.xy+floor(t*24.)*17.)-.5)*(.006+.012*grain);
  gl_FragColor=vec4(c,1.);
 }`);
 function resize(){
  gl.getDrawingBufferSize(size);
  if(film&&film.width===size.x&&film.height===size.y)return;
  film?.dispose();chain.forEach(o=>o.dispose());chain=[];
  film=target(size.x,size.y,{depthBuffer:true,samples:info.maxSamples>=4?4:0});
  let w=size.x/4,h=size.y/4;
  for(let i=0;i<5&&Math.min(w,h)>6;i++,w/=2,h/=2)chain.push(target(Math.ceil(w),Math.ceil(h)));
 }
 function bloom(){
  bright.uniforms.map.value=film.texture;px.set(1/size.x,1/size.y);paint(bright,chain[0]);
  for(let i=1;i<chain.length;i++){
   const a=chain[i-1];down.uniforms.map.value=a.texture;px.set(1/a.width,1/a.height);paint(down,chain[i]);
  }
  const auto=gl.autoClear;gl.autoClear=false;
  for(let i=chain.length-1;i>0;i--){
   const a=chain[i];up.uniforms.map.value=a.texture;up.uniforms.k.value=.86;px.set(1/a.width,1/a.height);paint(up,chain[i-1]);
  }
  gl.autoClear=auto;
 }

 // ---- Floor mirror -----------------------------------------------------------
 const shared={mirror:{value:null},mirrorAt:{value:new T.Matrix4()},gloss:{value:0},rough:{value:1.6},wet:{value:0}};
 const twin=new T.PerspectiveCamera(),aim=new T.Vector3(),spot=new T.Vector3();
 twin.layers.set(MIRROR);
 const bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 // Adds the mirror to a lit floor material. `extra` lets a venue draw its own light into the same floor.
 function polish(material,extra={uniforms:{},head:'',body:''}){
  material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,shared,extra.uniforms);
   s.vertexShader='varying vec4 vMirror;varying vec3 vCourt;uniform mat4 mirrorAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vec4 courtAt=modelMatrix*vec4(position,1.);vCourt=courtAt.xyz;vMirror=mirrorAt*courtAt;');
   s.fragmentShader='varying vec4 vMirror;varying vec3 vCourt;uniform sampler2D mirror;uniform float gloss,rough,wet;\n'+extra.head+'\n'+s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(extra.relief||'')).replace('#include <output_fragment>',extra.body+`
   if(gloss>0.){
    vec2 m=vMirror.xy/vMirror.w;
    m.x+=(dot(diffuseColor.rgb,vec3(.33))-.5)*.007;
    float pool=wet*smoothstep(.05,.5,sin(vCourt.x*1.1+1.7*sin(vCourt.z*.6))*sin(vCourt.z*1.3+1.4*sin(vCourt.x*.8))+.25*sin(vCourt.x*5.1+vCourt.z*3.7)),rough2=rough*(1.-.75*pool);
    vec3 shine=texture2D(mirror,m,rough2).rgb*.5+texture2D(mirror,m+vec2(0.,.007),rough2+.9*(1.-pool)).rgb*.3+texture2D(mirror,m+vec2(0.,.018),rough2+1.9*(1.-pool)).rgb*.2;
    float skim=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
    float much=gloss*(.24+.76*skim*skim*skim);much=min(.95,much*(1.-.35*wet)+pool*(.2+.6*skim));
    outgoingLight=outgoingLight*(1.-.55*much)+shine*much;
   }
   #include <output_fragment>`);
  };
  material.needsUpdate=true;
 }
 function reflect(scene,cam){
  const w=level>2?640:384,h=Math.max(64,Math.round(w*size.y/size.x));
  if(!mirror||mirror.width!==w||mirror.height!==h){
   mirror?.dispose();
   mirror=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
   shared.mirror.value=mirror.texture;
  }
  cam.updateMatrixWorld();
  cam.getWorldDirection(aim);spot.copy(cam.position).add(aim);
  twin.position.set(cam.position.x,-cam.position.y,cam.position.z);
  twin.up.set(0,-1,0);twin.lookAt(spot.x,-spot.y,spot.z);
  twin.projectionMatrix.copy(cam.projectionMatrix);twin.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  twin.updateMatrixWorld();
  shared.mirrorAt.value.copy(bias).multiply(twin.projectionMatrix).multiply(twin.matrixWorldInverse);
  const live=gl.shadowMap.autoUpdate;gl.shadowMap.autoUpdate=false;
  gl.setRenderTarget(mirror);gl.render(scene,twin);
  gl.shadowMap.autoUpdate=live;
 }

 // ---- Light room: what leather, steel and glass reflect -----------------------
 let maker,room=null;
 function studio(accent='#ffd9a0',second='#8fc8ff',dark=.12){
  maker??=new T.PMREMGenerator(gl);
  const sc=new T.Scene(),box=new T.BoxGeometry(1,1,1),used=[];
  const add=(color,power,x,y,z,a,b,c,side)=>{
   const m=new T.MeshBasicMaterial({color,side:side||T.FrontSide});m.color.multiplyScalar(power);used.push(m);
   const o=new T.Mesh(box,m);o.position.set(x,y,z);o.scale.set(a,b,c);sc.add(o);
  };
  add('#9fb4d6',dark,0,4,0,20,12,20,T.BackSide);
  add('#7c6a58',dark*2.2,0,-1.9,0,19,.1,19);
  for(const x of [-5,0,5])for(const z of [-5,3])add('#fffaf0',9,x,9.6,z,2.6,.1,1.1);
  add(accent,3.6,-9.6,4,0,.1,1.5,12);add(second,3.6,9.6,4,0,.1,1.5,12);
  add(accent,2.2,0,3,-9.6,11,1,.1);
  const next=maker.fromScene(sc,.035);
  used.forEach(m=>m.dispose());box.dispose();room?.dispose();room=next;return next.texture;
 }

 // ---- Quality: step down when this device cannot keep up, back up if it did not help ---
 let last=0,times=[],before=0,settled=false,skip=0;
 function pace(now){
  const d=now-last;last=now;
  if(settled||!level||d>120||d<=0){times.length=0;return}
  if(skip>0){skip--;return}
  times.push(d);if(times.length<50)return;
  const mid=times.sort((a,b)=>a-b)[25];times.length=0;
  if(before&&mid>before*.9){level++;settled=true;return}   // a frame cap, not a slow phone
  if(mid>21.5){before=mid;level--;skip=20}else before=0;
 }
 return {
  MIRROR,polish,studio,shared,
  get room(){return room?.texture||null},
  get level(){return level},set level(n){level=Math.max(0,Math.min(best,n));settled=true},
  // Things that may appear in the floor. Outlines and the floor itself never do.
  show(root,skipIt=()=>false){root.traverse(o=>{if(!skipIt(o))o.layers.enable(MIRROR)})},
  render(scene,cam,o={}){
   pace(performance.now());
   const gloss=o.gloss||0;
   gl.getDrawingBufferSize(size);
   if(!level){shared.gloss.value=0;gl.setRenderTarget(null);gl.render(scene,cam);return}
   resize();
   shared.gloss.value=level>1?gloss:0;shared.wet.value=o.wet||0;shared.rough.value=o.rough??1.6;
   if(level>1&&gloss)reflect(scene,cam);
   gl.setRenderTarget(film);gl.render(scene,cam);
   bloom();
   const u=grade.uniforms;u.map.value=film.texture;u.glow.value=chain[0].texture;
   u.t.value=o.calm?0:(o.t||0)%60;u.grain.value=o.calm?0:1;u.power.value=o.glow??.7;u.cool.value=o.cool||0;
   paint(grade,null);
  }
 };
};
