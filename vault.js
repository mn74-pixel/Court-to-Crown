// One atomic record per active cloud player. Anonymous v34 keys remain untouched.
window.CourtStore=(()=>{
 'use strict';
 // The branded landing page forwards ?solo. Keep challenge links in the same mode.
 const solo=location.pathname==='/solo'||/(?:^|[?&])solo(?:=1)?(?:&|$)/.test(location.search||'');
 if(solo&&location.pathname!=='/solo'&&!location.hostname.endsWith('.github.io')&&location.protocol!=='file:'){
  const url=new URL(location.href);url.searchParams.delete('solo');url.pathname='/solo';
  history.replaceState(null,'',url.pathname+url.search+url.hash);
 }
 const prefix=solo?'ctc.solo.':'';
 const slot=prefix+'ghostcourt.active35',profile='ghostcourt',career=profile+'.world1',league=profile+'.league1',yard=profile+'.driveway';
 const read=()=>JSON.parse(localStorage.getItem(slot));
 let record=null,timer,flight,status='local',retry=0,frozen=false;
 try{record=read()}catch{}
 const id=record?.id,staticSite=location.hostname.endsWith('.github.io')||location.protocol==='file:'||solo;
 const write=r=>{localStorage.setItem(slot,JSON.stringify(r));record=r};
 const active=()=>!frozen&&read()?.id===id;
 const photo=uid=>'gc35.image.'+uid;
 function getItem(k){
  if(!id)return localStorage.getItem(prefix+k);
  if(k===profile)return JSON.stringify({...JSON.parse(record.keys[k]),...JSON.parse(localStorage.getItem(photo(id)))});
  return record.keys[k]??null;
 }
 function notify(state){
  status=state;window.dispatchEvent(new Event('gc-save'));
 }
 function later(delay){
  if(!timer&&!frozen&&id)timer=setTimeout(()=>{timer=null;flush().catch(()=>{})},delay);
 }
 function setItem(k,v){
  if(frozen)return;
  if(!id){if(!read())localStorage.setItem(prefix+k,v);return}
  if(!active()||read().serial!==record.serial)return;
  if(k===profile){
   const {face3,fmeta,...rest}=JSON.parse(v);
   if(face3)localStorage.setItem(photo(id),JSON.stringify({face3,fmeta}));else localStorage.removeItem(photo(id));
   v=JSON.stringify(rest);
  }
  if(record.keys[k]===v)return;
  const dirty=record.dirty||[profile,career,league,yard].includes(k);
  write({...record,serial:record.serial+1,dirty,keys:{...record.keys,[k]:v}});
  if(dirty){if(!['conflict','session'].includes(status))notify('pending');later(2400)}
 }
 function removeItem(k){if(id)setItem(k,null);else if(!frozen)localStorage.removeItem(prefix+k)}
 function pack(fallback){
  return CareerData.pack(JSON.parse(getItem(profile))||fallback,JSON.parse(getItem(career))||Tour.load(),JSON.parse(getItem(league)),getItem(yard)==='23');
 }
 // AbortSignal.timeout is missing before iOS 16.
 function deadline(ms){
  if(AbortSignal.timeout)return AbortSignal.timeout(ms);
  const c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal;
 }
 async function request(op,extra={}){
  if(staticSite)throw Error('unavailable');
  const r=await fetch('./account35',{method:'POST',credentials:'same-origin',cache:'no-store',keepalive:op==='save',
   signal:deadline(18000),headers:{'Content-Type':'application/json','X-Court':'35'},body:JSON.stringify({op,id,...extra})});
  const result=await r.json();
  if(!r.ok)throw Error(result.error||'offline');
  return result;
 }
 function flush(){
  if(!id||frozen||!record.dirty)return Promise.resolve();
  if(flight)return flight;
  if(status==='conflict'||status==='session')return Promise.reject(Error(status));
  const {serial,rev}=record;
  flight=Promise.resolve().then(async()=>{
   try{
    if(!active()||read().serial!==serial)throw Error('conflict');
    const r=await request('save',{rev,data:pack()});
    if(!active()||read().serial!==record.serial)return;
    const dirty=record.serial!==serial;
    write({...record,rev:r.rev,updated:r.updated,dirty});
    retry=0;notify(dirty?'pending':'saved');if(dirty)later(2400);
   }catch(e){
    if(['conflict','session'].includes(e.message))notify(e.message);
    else{notify('offline');later(Math.min(60000,4000*2**retry++))}
    throw e;
   }finally{flight=null}
  });
  return flight;
 }
 function install(r,settings,copyFace=false){
  if(solo)throw Error('unavailable');
  const {player,world,league:l,done}=r.data;
  const keys={[profile]:JSON.stringify({...player,lang:settings.lang,snd:settings.snd}),[career]:JSON.stringify(world)};
  if(l)keys[league]=JSON.stringify(l);
  if(done)keys[yard]='23';
  const next={id:r.id,keys,rev:r.rev,updated:r.updated,dirty:false,serial:0};
  write(next);frozen=true;
  if(copyFace&&settings.face3)try{localStorage.setItem(photo(r.id),JSON.stringify({face3:settings.face3,fmeta:settings.fmeta}))}catch{}
 }
 function exit(){
  frozen=true;clearTimeout(timer);localStorage.removeItem(slot);localStorage.removeItem(photo(id));
 }
 async function sync(){
  if(!id||frozen)return;
  if(status!=='conflict'&&status!=='session'){
   try{await flush()}catch(e){if(e.message!=='conflict')throw e}
  }
  const r=await request('me').catch(e=>{notify(e.message==='session'?'session':'offline');throw e});
  if(frozen)return;
  notify(r.rev!==record.rev?'conflict':record.dirty?'pending':'saved');
  return r;
 }
 async function preferDevice(r){
  if(r.id!==id||!active())throw Error('session');
  write({...record,rev:r.rev,dirty:true});notify('pending');await flush();
 }
 addEventListener('storage',e=>{
  if(e.key!==slot&&e.key!==null)return;
  if(!active()||id&&read()?.serial!==record.serial){frozen=true;location.reload()}
  else if(id)record=read();
 });
 if(id){
  status=record.dirty?'pending':'checking';
  const check=()=>sync().catch(()=>{});
  addEventListener('online',check);
  addEventListener('pagehide',()=>flush().catch(()=>{}));
  document.addEventListener('visibilitychange',()=>document.hidden?flush().catch(()=>{}):check());
  setTimeout(check,150);
 }
 return {getItem,setItem,removeItem,id,pack,solo,staticSite,install,request,exit,sync,preferDevice,
  get status(){return status},get rev(){return record?.rev},get dirty(){return record?.dirty}};
})();
