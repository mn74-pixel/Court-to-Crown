/* The player's own playlist: six built-in tracks, played by beat.js, and songs from this device.
   Songs live in IndexedDB on this device only; they are never uploaded. */
window.Playlist=o=>{
'use strict';
const {p,S,tr,esc,save,again}=o;
const TRACKS=[['Concrete','Trap',150],['Barrio Nights','Reggaeton',150],['Fadeaway','Funk',150],['Rooftop 2 AM','Lo-fi',176],['Fast Break','House',120],['Full Court','Drill',106]];
const MAX=8,BYTES=2e7,BARS=16*16;
let own=[],opened=false,preview=-1,timer=0,at=0,step=0,sound=null,turn=0,note='',live=false;
const list=()=>TRACKS.map((_,i)=>i).filter(i=>p.legend.list>>i&1);
/* ---- songs from the device ---- */
const base=()=>new Promise((ok,no)=>{const r=indexedDB.open('ghostcourt.songs',1);r.onupgradeneeded=()=>r.result.createObjectStore('songs',{keyPath:'id',autoIncrement:true});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const ask=async(mode,run)=>{const d=await base();try{return await new Promise((ok,no)=>{const t=d.transaction('songs',mode),r=run(t.objectStore('songs'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})}finally{d.close()}};
async function read(){try{own=(await ask('readonly',s=>s.getAll())).map(r=>({id:r.id,name:r.name,on:r.on!==false,file:r.file}))}catch{own=[]}opened=true}
const mine=()=>own.filter(s=>s.on);
/* ---- during a match ---- */
function hush(){if(sound){sound.pause();URL.revokeObjectURL(sound.src);sound=null}}
function song(){
 const a=mine();if(!a.length||!live||!Beat.music)return false;if(sound)return true;
 const s=a[turn++%a.length],el=new Audio(URL.createObjectURL(s.file));
 const next=()=>{if(sound!==el)return;hush();if(list().length&&turn%2===0)rest=step+BARS;else song()};
 el.onended=el.onerror=next;sound=el;Beat.song(el);el.play().catch(()=>{if(sound===el)hush();rest=Infinity});return true;
}
let rest=0,now=0;
/** which built-in track plays at step n; −1 while a song from the device is on */
function vibe(n){
 now=n;step=n;if(!live)return S.vibe;
 if(mine().length&&(n>=rest||!list().length)&&song())return -1;
 const a=list();return a.length?a[Math.floor(n/BARS)%a.length]:S.vibe;
}
const pace=()=>TRACKS[live?list()[Math.floor(now/BARS)%Math.max(1,list().length)]??S.vibe:S.vibe][2];
function run(on){live=on;stop();if(!on){hush();rest=0}else if(!opened)read()}
const pause=on=>{if(sound)on?sound.pause():sound.play().catch(()=>{})};
/* ---- the page ---- */
function stop(){clearInterval(timer);timer=0;preview=-1}
function listen(i){
 if(preview===i){stop();return}
 stop();Beat.wake();Beat.music=true;Beat.scene(0,false,true);preview=i;step=0;at=performance.now()+80;
 timer=setInterval(()=>{if(document.hidden||step>=96||!document.querySelector('[data-do="l51m-ear-'+i+'"]')){stop();if(document.querySelector('.songs51'))again();return}
  const n=performance.now();while(at<n+220){Beat.step(step++,(at-n)/1000,preview,[4,4,4,4,4],false);at+=TRACKS[preview][2]}},70);
}
const tick='M4 12l5 5L20 6',ear='M8 5v14l11-7Z',halt='M7 5h4v14H7ZM13 5h4v14h-4Z';
const svg=d=>'<svg viewBox="0 0 24 24" class="ic51" aria-hidden="true"><path d="'+d+'"/></svg>';
const line=(id,name,sub,on,extra)=>'<div class="song51'+(on?' on':'')+'">'+extra+'<button type="button" data-do="'+id+'" role="switch" aria-checked="'+on+'"><span><b>'+esc(name)+'</b><small>'+sub+'</small></span><i>'+(on?svg(tick):'')+'</i></button></div>';
function page(){
 if(!opened)read().then(()=>{if(document.querySelector('.songs51'))again()});
 return '<div class="songs51"><button type="button" data-do="l51m-music" class="line51" role="switch" aria-checked="'+Beat.music+'"><span>'+tr('Music in the game','Música en el juego')+'</span><b>'+(Beat.music?tr('On','Sí'):tr('Off','No'))+'</b></button>'+
  (S.snd?'':'<p class="tip51">'+tr('Sound is off. Tap the speaker at the top to hear it.','El sonido está apagado. Toca el altavoz de arriba.')+'</p>')+
  TRACKS.map(([n,k],i)=>line('l51m-pick-'+i,n,k,!!(p.legend.list>>i&1),'<button type="button" data-do="l51m-ear-'+i+'" class="ear51" aria-label="'+(preview===i?tr('Stop','Parar'):tr('Listen to ','Escuchar '))+n+'">'+svg(preview===i?halt:ear)+'</button>')).join('')+
  '<h3>'+tr('Your own songs','Tus canciones')+'<small>'+own.length+'/'+MAX+'</small></h3>'+
  own.map(s=>line('l51m-own-'+s.id,s.name,tr('On this device','En este dispositivo'),s.on,'<button type="button" data-do="l51m-out-'+s.id+'" class="ear51" aria-label="'+tr('Remove ','Quitar ')+esc(s.name)+'">'+svg('M6 6l12 12M18 6 6 18')+'</button>')).join('')+
  (own.length<MAX?'<label class="add51">'+svg('M12 5v14M5 12h14')+'<span>'+tr('Add a song','Añadir canción')+'<small>'+tr('MP3 or M4A up to 20 MB. It stays on this device.','MP3 o M4A de hasta 20 MB. Se queda en este dispositivo.')+'</small></span><input type="file" id="song51" accept="audio/*"></label>':'')+
  (note?'<p class="tip51" role="status">'+esc(note)+'</p>':'')+'</div>';
}
function act(a){
 if(!a.startsWith('l51m-'))return false;
 const [,k,x]=a.split('-'),i=+x;note='';
 if(k==='music'){Beat.wake();Beat.music=!Beat.music;if(!Beat.music)stop()}
 else if(k==='ear')listen(i);
 else if(k==='pick'){p.legend.list^=1<<i;save()}
 else if(k==='own'){const s=own.find(s=>s.id===i);if(s){s.on=!s.on;ask('readwrite',t=>t.put({id:s.id,name:s.name,on:s.on,file:s.file})).catch(()=>{})}}
 else if(k==='out'){own=own.filter(s=>s.id!==i);ask('readwrite',t=>t.delete(i)).catch(()=>{})}
 again('[data-do="'+a+'"]');return true;
}
async function change(e){
 if(e.target.id!=='song51')return;const f=e.target.files[0];if(!f)return;
 if(f.size>BYTES||!f.type.startsWith('audio/'))note=tr('Choose an audio file up to 20 MB.','Elige un archivo de audio de hasta 20 MB.');
 else try{const name=f.name.replace(/\.[^.]+$/,'').slice(0,40)||'Song';await ask('readwrite',s=>s.add({name,on:true,file:f}));await read();note='✓ '+name}
 catch{note=tr('This browser could not store the song.','El navegador no pudo guardar la canción.')}
 again();
}
return {page,act,change,vibe,run,pause,stop,get step(){return pace()},TRACKS};
};
