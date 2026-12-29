/* The same thirty courts, one century on. A glass floor made of light tiles that answers the ball,
   holographic fans, camera drones and a view from orbit or from above a city.
   Self-contained: CourtFuture({scene,floor,gl,tex,lens}) → {select,hide,update,floor}. */
window.CourtFuture=({scene,gl,tex,lens})=>{
 const T=THREE,root=new T.Group();root.visible=false;scene.add(root);
 const YEAR=2126,RIPPLES=8;
 const mine=new T.Color('#5cf5d3'),theirs=new T.Color('#ff7c5c'),accent=new T.Color(),second=new T.Color(),base=new T.Color();
 const u={
  era:{value:0},now:{value:0},accent:{value:accent},second:{value:second},base:{value:base},
  ripples:{value:Array.from({length:RIPPLES},()=>new T.Vector4(0,0,-99,0))},
  feet:{value:Array.from({length:6},()=>new T.Vector4(0,-50,0,0))},
  drop:{value:new T.Vector3(0,-50,9)},score:{value:new T.Vector2(-99,0)},mine:{value:mine},theirs:{value:theirs}};
 // ---- Floor: every line is worked out per pixel, so it stays sharp up close ---
 const head=`uniform float era,now;uniform vec3 accent,second,base,mine,theirs,drop;uniform vec4 ripples[${RIPPLES}],feet[6];uniform vec2 score;
 float tileHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float box(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return abs(length(max(d,0.))+min(max(d.x,d.y),0.));}
 float line(float d,float w){float a=fwidth(d)+1e-4;return 1.-smoothstep(w-a,w+a,d);}
 float halo(float d,float w){return exp(-d*d/(w*w));}
 float court(vec2 p){
  float d=box(p,vec2(0.,5.4),vec2(7.5,7.));
  d=min(d,box(p,vec2(0.,1.3),vec2(2.45,2.9)));
  float far=length(p),free=length(p-vec2(0.,4.2));
  d=min(d,p.y>4.2||mod(atan(p.y-4.2,p.x)*6.,2.)<1.?abs(free-1.8):9.);
  d=min(d,p.y>0.?abs(far-1.3):9.);
  d=min(d,p.y>1.415?abs(far-6.75):abs(abs(p.x)-6.6)+max(0.,-1.6-p.y));
  return d;
 }`;
 const body=`
 if(era>0.){
  vec2 p=vCourt.xz;const vec2 r=vec2(1.,1.7320508);const float s=.52;
  vec2 q=p/s,a=mod(q,r)-r*.5,b=mod(q-r*.5,r)-r*.5,g=dot(a,a)<dot(b,b)?a:b,id=(q-g)*s;
  float rim=.5-max(dot(abs(g),r*.5),abs(g.x)),soft=fwidth(rim)+1e-4;
  float seam=1.-smoothstep(.012,.012+soft*1.5,rim),face=smoothstep(.02,.11,rim),n=tileHash(floor(id*31.));
  float play=step(abs(p.x),7.5)*step(abs(p.y-5.4),7.),paint=step(abs(p.x),2.45)*step(abs(p.y-1.3),2.9);
  float inside=p.y>1.415?step(length(p),6.75):step(abs(p.x),6.6)*step(-1.6,p.y);
  float calmGlow=pow(.5+.5*sin(now*.7+n*6.283),6.);
  vec3 tile=mix(accent,second,smoothstep(-6.,12.,p.y+p.x*.4));
  vec3 light=tile*(seam*(.10+.13*play)+face*play*(.018+.05*calmGlow*n+.035*inside)+face*paint*.10);
  // Rings run out tile by tile from wherever the ball comes down.
  for(int i=0;i<${RIPPLES};i++){
   vec4 w=ripples[i];float age=now-w.z;
   if(age>0.&&age<1.7){float x=distance(id,w.xy)-age*4.6;light+=mix(accent,vec3(1.),.35)*face*w.w*exp(-x*x*5.5)*exp(-age*2.5)*(.65+.7*n);}
  }
  // Tiles light up under every player in the colour of the team.
  for(int i=0;i<6;i++){
   vec4 f=feet[i];float d=distance(id,f.xy);
   vec3 team=mix(mine,theirs,f.z);
   light+=team*(face*.46*exp(-d*d*2.3)+halo(distance(p,f.xy)-.62,.035)*.5)*f.w;
  }
  // The ring under the ball closes as the ball comes down.
  float ringAt=abs(distance(p,drop.xy)-.16-drop.z*.17);
  light+=vec3(1.,.72,.32)*halo(ringAt,.028)*.9*smoothstep(4.2,.4,drop.z);
  float since=now-score.x;
  if(since>0.&&since<2.4){
   vec3 team=mix(mine,theirs,score.y);float d=length(id),x=d-since*8.5;
   light+=team*face*(1.25*exp(-x*x*.75)*exp(-since*.85)+.5*exp(-since*3.)*(.4+.6*n)*step(.35,n));
  }
  float d=court(p);
  light+=mix(vec3(1.),accent,.35)*(line(d,.034)*1.05+halo(d,.13)*.2);
  float edge=box(p,vec2(0.,5.4),vec2(7.72,7.22));light+=accent*(line(edge,.022)*1.5+halo(edge,.2)*.24);
  outgoingLight=outgoingLight*(1.-.5*seam)+light;
 }`;

 // ---- Backdrops: heavy shaders, painted once into a texture when a court opens ---
 const skyHead=`varying vec2 v;uniform vec3 accent,second,base;uniform float seed;
 float hash(vec2 p){p=fract(p*vec2(123.34,456.21)+seed);p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float hash3(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*noise(p);p=p*2.03+vec3(3.1,1.7,5.3);a*=.5;}return s;}
 vec3 stars(vec2 a){vec3 c=vec3(0.);for(int i=0;i<3;i++){float k=float(i),n=70.+k*70.;vec2 g=a*n,id=floor(g),f=fract(g)-.5;float h=hash(id+k*17.);
  vec2 o=vec2(hash(id+3.),hash(id+7.))-.5;float d=length(f-o*.6);c+=step(.93,h)*exp(-d*d*(150.-k*30.))*mix(vec3(.65,.8,1.),vec3(1.,.86,.7),hash(id+9.))*(1.3-.3*k);}return c;}
 vec3 dirOf(vec2 a){return vec3(sin(a.x)*cos(a.y),sin(a.y),-cos(a.x)*cos(a.y));}`;
 const orbit=`void main(){
  vec2 a=vec2((v.x-.5)*3.14159265,-.5235988+v.y*1.5707963);vec3 d=dirOf(a);
  float dust=fbm(d*2.3+seed),veil=fbm(d*5.+dust*2.);
  vec3 c=vec3(.004,.008,.024)+stars(a)*(.6+dust)+mix(accent,second,veil)*pow(max(0.,dust*1.55-.42),2.2)*.36;
  // The planet: a real ray-sphere hit, lit from the side, with a night half full of cities.
  vec3 o=normalize(vec3(.33+.12*sin(seed*9.),-.19,-1.))*2.05,sun=normalize(vec3(-.95,.42,.30));
  float b=dot(d,o),h=b*b-dot(o,o)+1.,miss=sqrt(max(0.,dot(o,o)-b*b));
  if(h>0.){
   vec3 n=normalize(d*(b-sqrt(h))-o),q=n*1.9+vec3(seed*7.,2.,seed*3.);
   float land=fbm(q),lift=fbm(q*4.),cloud=smoothstep(.49,.72,fbm(q*2.1+vec3(fbm(q*3.)*1.3)));
   float ground=smoothstep(.49,.515,land),day=smoothstep(-.12,.35,dot(n,sun));
   vec3 sea=mix(vec3(.01,.05,.15),vec3(.02,.22,.36),smoothstep(.36,.5,land));
   vec3 soil=mix(vec3(.10,.23,.12),vec3(.42,.33,.2),smoothstep(.35,.62,lift));
   vec3 lit=mix(sea,soil,ground);
   vec3 shine=reflect(d,n);lit+=(1.-ground)*pow(max(0.,dot(shine,sun)),26.)*vec3(.85,.7,.45);
   lit=mix(lit,vec3(.86,.92,1.),cloud*.86)*(.06+1.12*day);
   float town=smoothstep(.56,.72,fbm(q*7.))*smoothstep(.45,.85,noise(q*62.));
   lit+=vec3(1.,.66,.27)*town*ground*(1.-day)*(1.-cloud)*1.5;
   float skim=1.-max(0.,-dot(d,n));
   lit+=mix(vec3(.16,.42,.95),accent,.18)*pow(skim,3.2)*(.18+1.05*day);
   c=lit;
  }else{
   float air=exp(-(miss-1.)*17.);vec3 n=normalize(d*b-o);
   c+=mix(vec3(.2,.52,1.),accent,.2)*air*(.12+1.*smoothstep(-.35,.6,dot(n,sun)));
  }
  gl_FragColor=vec4(c,1.);
 }`;
 const metropolis=`void main(){
  vec2 a=vec2((v.x-.5)*3.14159265,-.5235988+v.y*1.5707963);vec3 d=dirOf(a);float e=a.y;
  vec3 low=mix(accent,second,.45)*.26;
  vec3 c=mix(low,vec3(.01,.014,.05),smoothstep(-.06,.62,e));
  c+=stars(a)*smoothstep(.2,.7,e)*.8;
  float cl=fbm(vec3(a.x*2.6,e*11.,seed*5.));c=mix(c,mix(accent,second,.5)*.42,smoothstep(.45,.8,cl)*exp(-abs(e-.24)*6.)*.6);
  vec2 m=(a-vec2(-.42,.47))*vec2(cos(.47),1.);float md=length(m);
  float disc=smoothstep(.103,.1,md),crater=fbm(vec3(m*24.,seed));
  c=mix(c,vec3(.80,.86,1.)*(.55+.5*crater)*smoothstep(-.13,.1,m.x+m.y*.5+.06),disc);c+=second*.3*exp(-md*9.);
  for(int i=0;i<5;i++){
   float k=float(i),near=k/4.,n=mix(38.,11.,near),x=a.x*n+k*17.37,id=floor(x),f=fract(x)-.5;
   float h1=hash(vec2(id,k)),h2=hash(vec2(id+5.,k+2.)),wide=.24+.24*h2;
   float top=mix(.05,.30,h1*h1*h1)*mix(1.,.85,near)+.09*(1.-near)-near*.10;
   float step1=step(.45,h2)*step(top-.06*h1-.03,e);wide*=mix(1.,.55,step1);
   float spire=step(.7,h1)*step(abs(f),.018)*step(e,top+.055);
   if((abs(f)<wide&&e<top)||spire>0.){
    vec3 haze=mix(low*1.9,vec3(.010,.014,.045),pow(near,.6));
    vec3 col=haze*(.72+.35*smoothstep(-.3,top,e));
    col+=accent*.10*smoothstep(wide*.72,wide,abs(f));
    vec2 g=vec2((f/wide*.5+.5)*mix(4.,7.,h2),e*mix(120.,64.,near)),w=floor(g),z=fract(g);
    float on=step(.8,hash(w+id*3.1+k*11.))*step(.16,z.x)*step(z.x,.84)*step(.25,z.y)*step(z.y,.8);
    vec3 lamp=mix(vec3(1.,.72,.42),mix(second,accent,h1),step(.62,hash(w*1.7+id)));
    col+=lamp*on*mix(.16,.5,near)*(.35+.65*hash(w+9.));
    float strip=step(.88,h2)*smoothstep(.10,.02,abs(abs(f)-wide*.86)/wide);col+=mix(accent,second,step(.5,h1))*strip*.6;
    float band=step(.72,h1)*smoothstep(.012,.004,abs(e-top+.028));col+=mix(second,accent,h2)*band*1.1;
    c=mix(c,col,1.);
   }
   // Lanes of flying traffic between the rows of towers.
   float lane=.05+.055*k+.02*sin(a.x*2.+k),dy=abs(e-lane);
   float car=step(.62,hash(vec2(floor(a.x*n*7.),k+4.)))*smoothstep(.0042,.0008,dy)*smoothstep(.5,.1,abs(fract(a.x*n*7.)-.5));
   c+=mix(vec3(1.,.42,.25),vec3(.72,.9,1.),step(.5,fract(k*.5+.25)))*car*.95;
  }
  c=mix(c,low*1.25,smoothstep(.02,-.34,e)*.75);
  gl_FragColor=vec4(c,1.);
 }`;
 let sky=null,skyKey='';
 const dome=new T.Mesh(new T.SphereGeometry(70,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{map:{value:null}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  // One painted half serves both ends of the hall, mirrored, so it can be twice as sharp.
  fragmentShader:`varying vec3 d;uniform sampler2D map;void main(){vec3 n=normalize(d);float a=atan(n.x,-n.z);if(abs(a)>1.5707963)a=sign(a)*3.14159265-a;
   float e=clamp((asin(clamp(n.y,-1.,1.))+.5235988)/1.5707963,.002,.998);gl_FragColor=vec4(texture2D(map,vec2(a/3.14159265+.5,e)).rgb,1.);}`}));
 dome.position.set(0,2,5.5);dome.renderOrder=-5;dome.frustumCulled=false;root.add(dome);
 function paintSky(kind,seed){
  const key=[kind,seed,accent.getHexString()].join();if(key===skyKey)return;skyKey=key;
  sky?.dispose();
  const wide=Math.min(gl.capabilities.maxTextureSize,lens.level>1?2560:2048);
  sky=new T.WebGLRenderTarget(wide,wide/2,{depthBuffer:false,generateMipmaps:false,type:lens.level?T.HalfFloatType:T.UnsignedByteType});
  const m=new T.ShaderMaterial({uniforms:{accent:u.accent,second:u.second,base:u.base,seed:{value:seed}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:skyHead+(kind?metropolis:orbit),depthTest:false,depthWrite:false});
  const q=new T.Mesh(new T.PlaneGeometry(2,2),m),s=new T.Scene();q.frustumCulled=false;s.add(q);
  gl.setRenderTarget(sky);gl.render(s,new T.OrthographicCamera(-1,1,1,-1,0,1));gl.setRenderTarget(null);
  q.geometry.dispose();m.dispose();dome.material.uniforms.map.value=sky.texture;
 }

 // ---- The hall ----------------------------------------------------------------
 const glow=(color,power=1,more={})=>{const m=new T.MeshBasicMaterial({color,fog:false,...more});m.userData.power=power;return m};
 const lampA=glow('#fff',1.7),lampB=glow('#fff',1.35),veilA=glow('#fff',.028,{transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
 const hull=new T.MeshStandardMaterial({color:'#141b30',roughness:.38,metalness:.7,fog:false});
 const put=(geo,mat,x=0,y=0,z=5.5,where=root)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);where.add(o);return o};
 const deck=put(new T.CircleGeometry(16.4,72),new T.MeshBasicMaterial({color:'#070b18',fog:false}),0,-.03);deck.rotation.x=-Math.PI/2;deck.userData.under=true;
 const lie=(r,t,y,m,seg=128)=>{const o=put(new T.TorusGeometry(r,t,6,seg),m,0,y);o.rotation.x=Math.PI/2;return o};
 lie(16.4,.05,0,lampA);lie(12.4,.03,.9,lampB);lie(14.2,.035,2.55,lampA);lie(16.2,.05,4.2,lampB);
 for(const [r,y,h] of [[12.4,-.05,.95],[14.2,1.55,1],[16.2,3.2,1]]){
  const rail=put(new T.CylinderGeometry(r,r,h,96,1,true),veilA,0,y+h/2);rail.renderOrder=1;
 }
 // Ribs of the dome, one draw call.
 const rib=new T.TorusGeometry(19.4,.16,6,56,Math.PI),ribs=new T.InstancedMesh(rib,hull,9),strip=new T.InstancedMesh(new T.TorusGeometry(19.2,.03,4,56,Math.PI),lampB,9);
 const m4=new T.Matrix4(),e3=new T.Euler();
 for(let i=0;i<9;i++){m4.makeRotationFromEuler(e3.set(0,(i+.5)*Math.PI/9,0)).setPosition(0,-1,5.5);ribs.setMatrixAt(i,m4);strip.setMatrixAt(i,m4)}
 ribs.frustumCulled=strip.frustumCulled=false;root.add(ribs,strip);
 // Light rig over the court.
 const rig=new T.Group();rig.position.set(0,9.6,5.5);root.add(rig);
 for(const [r,m] of [[4.4,lampA],[4.7,hull],[6.6,lampB],[6.9,hull]]){const o=new T.Mesh(new T.TorusGeometry(r,m===hull?.13:.06,6,96),m);o.rotation.x=Math.PI/2;rig.add(o)}
 // The holographic crowd: one point per fan, all in one call.
 const fanMap=tex(64,96,c=>{
  const g=c.createLinearGradient(0,0,0,96);g.addColorStop(0,'#fff');g.addColorStop(.62,'#ffffffc0');g.addColorStop(1,'#fff0');c.fillStyle=g;
  c.beginPath();c.ellipse(32,24,9,11,0,0,7);c.fill();c.beginPath();c.moveTo(9,94);c.lineTo(11,52);c.quadraticCurveTo(14,38,32,37);c.quadraticCurveTo(50,38,53,52);c.lineTo(55,94);c.fill();
  c.globalCompositeOperation='destination-out';c.fillStyle='#0009';for(let y=0;y<96;y+=5)c.fillRect(0,y,64,1.6);
 });
 const crowdU={now:u.now,cheer:{value:0},accent:u.accent,second:u.second,map:{value:fanMap},high:{value:800}};
 (()=>{
  const at=[],who=[];let s=11;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  for(const [r,y,n] of [[12.95,1.1,92],[13.5,1.55,98],[14.8,2.75,104],[15.4,3.2,110],[16.9,4.45,116],[17.6,4.95,122]])for(let i=0;i<n;i++){
   if(rnd()<.13)continue;const a=(i+rnd()*.4)/n*6.2832;at.push(Math.sin(a)*r,y,5.5+Math.cos(a)*r);who.push(rnd(),rnd()*6.283,a);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('who',new T.Float32BufferAttribute(who,3));
  const fans=new T.Points(g,new T.ShaderMaterial({uniforms:crowdU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`attribute vec3 who;uniform float now,cheer,high;varying float k,flick;void main(){vec3 p=position;k=who.x;
    float wave=.5+.5*sin(who.z*2.-now*1.1);p.y+=.03*sin(now*2.+who.y)+cheer*.34*abs(sin(now*(6.+2.*who.x)+who.y));
    flick=.24+.09*sin(now*1.7+who.y)+.8*cheer+.12*wave;vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;gl_PointSize=min(150.,1.32*projectionMatrix[1][1]*high/max(.5,-e.z));}`,
   fragmentShader:`uniform sampler2D map;uniform vec3 accent,second;varying float k,flick;void main(){vec2 q=vec2((gl_PointCoord.x-.5)*1.5+.5,1.-gl_PointCoord.y);if(abs(q.x-.5)>.5)discard;
    float a=texture2D(map,q).a;gl_FragColor=vec4(mix(mix(accent,second,step(.5,k)),vec3(1.),step(.93,k)*.6)*a*flick,1.);}`}));
  fans.frustumCulled=false;fans.renderOrder=2;root.add(fans);
 })();
 // A ring of moving text above the first tier, and a score that hangs in the air.
 const banner=put(new T.CylinderGeometry(14.05,14.05,.86,96,1,true),new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:.8}),0,5.6);banner.renderOrder=3;
 const board=tex(1024,288,()=>{}),boards=[];
 for(const k of [-1,1]){
  const o=put(new T.PlaneGeometry(4.5,1.266),new T.MeshBasicMaterial({map:board,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false}),k*5.3,4.15,-3.7);
  o.rotation.y=-k*.42;o.renderOrder=4;boards.push(o);
 }
 let written='',names=['CTC','RIVALS'],where='';
 function write(g){
  const live=g&&g.mode==='match'&&Array.isArray(g.score),text=live?g.score.map(n=>String(n)):[],key=text+'|'+where+'|'+accent.getHexString()+live;
  if(key===written)return;written=key;
  const c=board.image.getContext('2d'),A='#'+mine.getHexString(),B='#'+theirs.getHexString(),C='#'+accent.getHexString();
  c.clearRect(0,0,1024,288);c.textAlign='center';c.fillStyle=C+'1c';c.fillRect(0,0,1024,288);
  c.strokeStyle=C;c.lineWidth=5;c.strokeRect(5,5,1014,278);c.fillStyle=C;c.fillRect(5,5,120,9);c.fillRect(899,274,120,9);
  if(live){
   for(const i of [0,1]){
    const x=i?776:248;c.fillStyle=i?B:A;c.font='400 46px Anton,Impact,sans-serif';c.fillText(names[i],x,66);
    c.font='400 190px Anton,Impact,sans-serif';c.shadowColor=c.fillStyle;c.shadowBlur=22;c.fillText(text[i],x,252);c.shadowBlur=0;
   }
   c.fillStyle=C;c.fillRect(507,60,9,172);
  }else{
   c.fillStyle='#fff';c.font='400 112px Anton,Impact,sans-serif';c.fillText(where||'COURT TO CROWN',512,146,930);
   c.fillStyle=C;c.font='400 74px Anton,Impact,sans-serif';c.fillText('COURT TO CROWN   /   '+YEAR,512,246,930);
  }
  c.fillStyle='#0002';for(let y=0;y<288;y+=6)c.fillRect(0,y,1024,2);board.needsUpdate=true;
 }
 // Light rings round the hoop.
 const crown=new T.Group();crown.position.set(0,3.05,0);root.add(crown);
 const arcs=[[.36,.0065,4.4],[.43,.005,2.6],[.5,.0065,1.2]].map(([r,t,len],i)=>{const o=new T.Mesh(new T.TorusGeometry(r,t,5,56,len),i%2?lampB:lampA);o.rotation.x=Math.PI/2;crown.add(o);return o});
 // Three camera drones keep an eye on the ball.
 const drones=[0,1,2].map(i=>{
  const d=new T.Group();
  const shell=new T.Mesh(new T.SphereGeometry(.17,20,12),hull);shell.scale.set(1,.55,1.1);
  const ring=new T.Mesh(new T.TorusGeometry(.27,.022,6,36),lampA);ring.rotation.x=Math.PI/2;
  const iris=new T.Mesh(new T.SphereGeometry(.062,14,10),lampB);iris.position.z=.155;
  d.add(shell,ring,iris);root.add(d);d.userData={a:i*2.1+.5,y:3.7+i*.5};return d;
 });
 lens.show(root,o=>o.userData.under);

 // ---- One place to choose a court ----------------------------------------------
 let ground=null,cheer=-9,prevY=0,falling=0,prevT=0,slot=0,made=null,open=false;
 const tint=c=>{const h={};c.getHSL(h);c.setHSL(h.h,Math.min(1,h.s*1.05+.08),Math.min(.68,Math.max(.52,h.l)));return c};
 function select(a,b,name,round){
  accent.set(a);tint(accent);base.set(b);
  // Warm courts get a cool partner and the other way round, so the two never blur into one glow.
  const hue={};accent.getHSL(hue);second.setHSL(hue.h<.2||hue.h>.86?.56+.03*(round%3):round%3?.80:.90,.86,.64);
  for(const m of [lampA,lampB,veilA])m.color.copy(m===lampB?second:accent).multiplyScalar(m.userData.power);
  hull.color.copy(base).lerp(new T.Color('#1a2138'),.6);
  where=(name||'COURT TO CROWN').toUpperCase();
  banner.material.map?.dispose();
  banner.material.map=tex(2048,96,(c,w,h)=>{
   c.fillStyle='#'+accent.getHexString();c.fillRect(0,0,w,4);c.fillRect(0,h-4,w,4);c.font='400 62px Anton,Impact,sans-serif';c.textBaseline='middle';
   c.fillText(where,40,h/2+3,560);c.fillStyle='#fff';c.fillText('COURT TO CROWN',760,h/2+3);c.fillStyle='#'+second.getHexString();c.fillText('EARTH LEAGUE  '+YEAR,1330,h/2+3,640);
  });
  banner.material.map.wrapS=T.RepeatWrapping;banner.material.map.repeat.x=-3;
  ground?.dispose();
  ground=tex(1024,1024,(c,w)=>{
   c.fillStyle='#070c1c';c.fillRect(0,0,w,w);c.scale(w/24,w/24);c.translate(12,4);
   const g=c.createRadialGradient(0,2,0,0,2,13);g.addColorStop(0,b);g.addColorStop(1,'#070c1c');c.globalAlpha=.5;c.fillStyle=g;c.fillRect(-7.5,-1.6,15,14);c.globalAlpha=.62;
   c.textAlign='center';c.fillStyle='#'+accent.getHexString();c.font='400 1.35px Anton,Impact,sans-serif';c.fillText(where,0,9.75,8);
   c.globalAlpha=.4;c.fillStyle='#fff';c.font='400 .5px Anton,Impact,sans-serif';c.fillText('COURT TO CROWN  /  '+YEAR,0,10.55);
  });
  paintSky(round%2,(round%30+31)*.137%1);
  lens.studio('#'+accent.getHexString(),'#'+second.getHexString(),.05);
  root.visible=open=true;u.era.value=1;written='';write(null);forget();
  return ground;
 }
 function forget(){for(const r of u.ripples.value)r.z=-99;u.score.value.x=-99;cheer=-9;made=null;prevY=0;falling=0}
 function hide(){open=root.visible=false;u.era.value=0}
 const drip=(x,z,power)=>{const r=u.ripples.value[slot=(slot+1)%RIPPLES];r.set(x,z,u.now.value,Math.min(1.5,power))};
 const eye=new T.Vector3();
 /** s: {t,calm,beat}; ball: the mesh; players: [{pos,visible,side,lift}] ; g: the running game or null */
 function update(s,ball,players,g,cam){
  if(!open)return;
  const t=s.t%3600,dt=Math.min(.1,Math.max(0,t-prevT));if(t<prevT-.001)forget();prevT=t;
  u.now.value=t;crowdU.high.value=gl.domElement.height*.5;
  for(let i=0;i<6;i++){const p=players[i],f=u.feet.value[i];if(p?.g.visible)f.set(p.g.position.x,p.g.position.z,i>2?1:0,Math.max(0,1-(p.g.footHeight||0)*.9)*(s.calm?.55:1));else f.set(0,-50,0,0)}
  const b=ball.position,seen=ball.visible;u.drop.value.set(b.x,seen?b.z:-50,Math.max(0,b.y-.122));
  // The ball turned upwards close to the floor: that is a bounce, in play, in flight or in a replay.
  const vy=dt?(b.y-prevY)/dt:0;prevY=b.y;
  if(seen&&!s.calm&&dt){
   if(vy<-.4)falling=Math.max(falling*.8,-vy);
   else if(falling&&b.y<.7){if(falling>.8)drip(b.x,b.z,.35+falling*.12);falling=0}
  }
  const path=g?.phase==='air'?g.flight?.path:s.flight;
  const after=path&&path.through!=null?(g?g.time/path.seconds:s.u)-path.through:-1;
  if(after>=0&&after<.25&&made!==path&&(!g||g.flight.ok)){made=path;cheer=t;u.score.value.set(t,g?.attack?1:0)}
  if(after<0)made=null;
  const loud=s.calm?0:Math.max(0,1-(t-cheer)/2.2);
  crowdU.cheer.value=t<cheer?0:loud*loud;
  write(g);
  if(s.calm)return;
  banner.rotation.y=t*.035;rig.rotation.y=t*.05;
  arcs.forEach((o,i)=>{o.rotation.z=t*(i%2?-1:.8)*(.5+3*loud)});crown.scale.setScalar(1+.35*Math.sin(Math.PI*Math.min(1,loud*1.2))*loud);
  for(const d of drones){
   const {a,y}=d.userData,q=a+t*.13;d.position.set(Math.sin(q)*8.9,y+.14*Math.sin(t*1.4+a),4.6+Math.cos(q)*8.6);
   d.visible=!cam||d.position.distanceTo(cam.position)>3.4;eye.copy(b);if(!seen)eye.set(0,3,0);d.lookAt(eye);
  }
 }
 return {select,hide,update,floor:{uniforms:u,head,body},get open(){return open}};
};
