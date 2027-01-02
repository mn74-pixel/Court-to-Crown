// One standalone copy for a cold solo start. Deliberately exclude live requests,
// personal data and the optional computer vision models.
const prefix='gc-solo:'+self.registration.scope+':',store=prefix+'68N.1';
const home=new URL('./',self.registration.scope).href;
async function get(path){
 const r=await fetch(new URL(path,home),{cache:'default',priority:'low'});
 if(!r.ok)throw Error('Missing asset '+path);
 return r;
}
async function dataURL(file){
 const blob=await (await get(file)).blob();
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);
  reader.readAsDataURL(blob);
 });
}
async function limited(items,load){
 const result=[];let next=0;
 async function worker(){while(next<items.length){const i=next++;result[i]=await load(items[i])}}
 await Promise.all([worker(),worker(),worker()]);return result;
}
async function install(){
 let page=await (await get(home)).text();
 const assets=[...page.matchAll(/<script src="([\w.-]+\.js\?v=[\d.]+)"><\/script>|<link rel="stylesheet" href="([\w.-]+\.css\?v=[\d.]+)">/g)];
 if(!assets.some(m=>m[1]==='scenery.js?v=55'))throw Error('Missing career bundle');
 const files=await limited(assets,async m=>{
  const source=await (await get(m[1]||m[2])).text();
  return m[1]?'<script>'+source.replace(/<\/script/gi,'<\\/script')+'</script>':'<style>'+source+'</style>';
 });
 page=page.replace(/<link rel="preload"[^>]+>/g,'');
 for(const [i,m] of assets.entries())page=page.replace(m[0],()=>files[i]);
 const media=['fonts/anton.woff2','fonts/500.woff2','fonts/600.woff2','fonts/700.woff2','driveway.jpg?v=22','visitor.png?v=24'];
 const urls=await Promise.all(media.map(dataURL));
 for(const [i,key] of media.entries())page=page.split(key).join(urls[i]);
 for(const [key,paths] of Object.entries({"CourtArt": ["models/scenes/amber-front.webp", "models/scenes/amber.webp", "models/scenes/bridge-front.webp", "models/scenes/bridge.webp", "models/scenes/bund-front.webp", "models/scenes/bund.webp", "models/scenes/courtyard-front.webp", "models/scenes/courtyard.webp", "models/scenes/fans-shirt.webp", "models/scenes/fans.webp", "models/scenes/grit.webp", "models/scenes/park-front.webp", "models/scenes/park.webp", "models/scenes/pier-front.webp", "models/scenes/pier.webp", "models/scenes/room-doors.webp", "models/scenes/room-wall.webp", "models/scenes/square-front.webp", "models/scenes/square.webp", "models/scenes/sunset-front.webp", "models/scenes/sunset.webp", "models/scenes/wharf-front.webp", "models/scenes/wharf.webp"], "BodyArt": ["models/body/brow1.webp", "models/body/brow4.webp", "models/body/eye.webp", "models/body/hair-afro01.webp", "models/body/hair-bob02.webp", "models/body/hair-braid01.webp", "models/body/hair-long01.webp", "models/body/hair-ponytail01.webp", "models/body/hair-short01.webp", "models/body/hair-short02.webp", "models/body/hair-short03.webp", "models/body/hair-short04.webp", "models/body/lashes.webp", "models/body/skin-dark.webp", "models/body/skin-light.webp"]})){
  const images=await limited(paths,async path=>[path.split('/').pop().split('.')[0],await dataURL(path)]);
  page=page.replace('</head>',()=>'<script>window.'+key+'='+JSON.stringify(Object.fromEntries(images))+'</script></head>');
 }
 const cache=await caches.open(store);
 await cache.put(home,new Response(page,{headers:{'Content-Type':'text/html; charset=utf-8'}}));
}
self.addEventListener('install',event=>event.waitUntil(install()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==store)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.mode!=='navigate'||req.method!=='GET'||!req.url.startsWith(home))return;
 const file=u.pathname.slice(new URL(home).pathname.length);
 if(file!==''&&file!=='index.html'&&file!=='solo')return;
 // A sleeping or restarting host answers with 5xx. The saved solo game is more useful than an error page.
 event.respondWith(fetch(req).catch(()=>null).then(async live=>{
  if(live&&live.status<500)return live;
  try{
   const page=await (await caches.open(store)).match(home);
   if(page)return new Response(await page.arrayBuffer(),{headers:{'Content-Type':'text/html; charset=utf-8'}});
  }catch{} // Storage can be blocked or damaged. The answer of the server is then the best one left.
  return live||Response.error();
 }));
});
