// Optional, reproducible single-file edition. The regular site has no build step.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
const output=process.argv[2];
if(!output||!output.endsWith('.html'))throw Error('Provide a new .html file name');
const raw=file=>readFileSync(resolve(import.meta.dirname,file.split('?')[0]));
const read=file=>raw(file).toString('utf8');
const script=s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'</script>';
function change(s,old,n){
 if(!s.includes(old))throw Error('Missing source anchor '+old);
 return s.replace(old,()=>n);
}
// Inflate only the model and the particular WASM flavor this device uses.
// Object URLs are scoped to this page. No upload or network model fetches.
function pocket(zipped){
 const entries=new Map();
 async function inflate(name){
  const bytes=Uint8Array.from(atob(zipped[name]),s=>s.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const blob=await new Response(stream).blob();
  return URL.createObjectURL(blob.slice(0,blob.size,name.endsWith('.wasm')?'application/wasm':name.endsWith('.js')?'text/javascript':'application/octet-stream'));
 }
 function url(name){
  if(!entries.has(name))entries.set(name,inflate(name).catch(e=>{entries.delete(name);throw e}));
  return entries.get(name);
 }
 async function pose(){
  const {FilesetResolver,PoseLandmarker}=await import(await url('face/vision_bundle.js'));
  const files=await FilesetResolver.forVisionTasks('face');
  for(const key of ['wasmLoaderPath','wasmBinaryPath'])files[key]=await url(files[key]);
  const modelAssetBuffer=new Uint8Array(await (await fetch(await url('models/pose_lite.bin'))).arrayBuffer());
  return PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetBuffer,delegate:'CPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.43,minPosePresenceConfidence:.43,minTrackingConfidence:.61});
 }
 return {url,pose};
}
const assets=['face/vision_bundle.js','models/pose_lite.bin','bounce.js'];
for(const name of ['vision_wasm_internal','vision_wasm_nosimd_internal']){
 for(const ext of ['js','wasm'])assets.push('face/'+name+'.'+ext);
}
const visuals={"CourtArt": ["models/scenes/amber-front.webp", "models/scenes/amber.webp", "models/scenes/bridge-front.webp", "models/scenes/bridge.webp", "models/scenes/bund-front.webp", "models/scenes/bund.webp", "models/scenes/courtyard-front.webp", "models/scenes/courtyard.webp", "models/scenes/fans-shirt.webp", "models/scenes/fans.webp", "models/scenes/grit.webp", "models/scenes/park-front.webp", "models/scenes/park.webp", "models/scenes/pier-front.webp", "models/scenes/pier.webp", "models/scenes/room-doors.webp", "models/scenes/room-wall.webp", "models/scenes/square-front.webp", "models/scenes/square.webp", "models/scenes/sunset-front.webp", "models/scenes/sunset.webp", "models/scenes/wharf-front.webp", "models/scenes/wharf.webp"], "BodyArt": ["models/body/brow1.webp", "models/body/brow4.webp", "models/body/eye.webp", "models/body/hair-afro01.webp", "models/body/hair-bob02.webp", "models/body/hair-braid01.webp", "models/body/hair-long01.webp", "models/body/hair-ponytail01.webp", "models/body/hair-short01.webp", "models/body/hair-short02.webp", "models/body/hair-short03.webp", "models/body/hair-short04.webp", "models/body/lashes.webp", "models/body/skin-dark.webp", "models/body/skin-light.webp"]};
const archive=Object.fromEntries(assets.map(f=>[f,gzipSync(raw(f),{level:6}).toString('base64')]));
const faces=['portrait','mimic','byhand','matte','brush','toon','draw-face'];
const licenses=['models/CREDITS.md','three-LICENSE.txt','fonts/anton-OFL.txt','fonts/barlow-OFL.txt','face/LICENSE.txt'].map(read).join('\n');
let page=read('index.html').replace(/<link rel="preload"[^>]+>/g,'');
page=change(page,'<title>Court to Crown</title>','<title>Court to Crown · Game Day</title>');
page=change(page,'<script src="vault.js',script('window.CourtPocket=('+pocket.toString()+')('+JSON.stringify(archive)+');')+
 faces.map(k=>script(read('face/'+k+'.js'))).join('\n')+'<script src="vault.js');
page=page.replace(/<script src="([\w.-]+\.js\?v=[\d.]+)"><\/script>|<link rel="stylesheet" href="([\w.-]+\.css\?v=[\d.]+)">/g,(_,js,css)=>{
 if(css)return '<style>'+read(css)+'</style>';
 let src=read(js);
 if(js.startsWith('sensors.js?')){
  const a=src.indexOf(' const {FilesetResolver'),b=src.indexOf(' if(signal.aborted){model.close()',a);
  if(a<0||b<a)throw Error('Check pose initialization');
  src=src.slice(0,a)+' model=await CourtPocket.pose();\n'+src.slice(b);
  src=change(src,"addModule('./bounce.js?v=68')","addModule(await CourtPocket.url('bounce.js'))");
 }
 if(js.startsWith('vault.js?'))src=change(src,"staticSite=location.hostname.endsWith('.github.io')","staticSite=true");
 return script(src);
});
for(const f of ['fonts/anton.woff2','fonts/500.woff2','fonts/600.woff2','fonts/700.woff2','driveway.jpg?v=22','visitor.png?v=24']){
 const type=f.includes('.woff2')?'font/woff2':f.includes('.png')?'image/png':'image/jpeg';
 if(!page.includes(f))throw Error('Missing media '+f);
 page=page.split(f).join('data:'+type+';base64,'+raw(f).toString('base64'));
}
page=page.replace(/ const welcome=!Playbook.decode[^\n]+/,' const welcome=false;');
page=page.replace(/if\(!openPlay\(\)[^\n]+run3.intro\(\);/,'openPlay();');
page=change(page,"if('serviceWorker' in navigator","if(false&&'serviceWorker' in navigator");
page=page.replaceAll("hand=location.protocol==='file:'","hand=true").replaceAll("$('align').hidden=location.protocol==='file:'","$('align').hidden=true");
for(const [key,paths] of Object.entries(visuals)){
 const images=Object.fromEntries(paths.map(path=>[path.split('/').pop().split('.')[0],'data:image/webp;base64,'+raw(path).toString('base64')]));
 page=change(page,'</head>',script('window.'+key+'='+JSON.stringify(images))+'</head>');
}
page=change(page,'</head>','<script type="text/plain" id="licenses">'+licenses.replace(/<\/script/gi,'<\\/script')+'</script></head>');
if(!page.includes('root.RimSchool=')||!page.includes('root.RimUI=')||!page.includes('root.DailyUI=')||!page.includes('CourtLens')||!page.includes('CourtScenery')||!page.includes('Versus.Mirror')||page.includes('<script src='))throw Error('Incomplete file');
writeFileSync(output,page,{flag:'wx'});
console.log(output,Buffer.byteLength(page),'bytes');
