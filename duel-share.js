// A challenge is a replay, never a room invite. Only the shot code goes in the fragment.
(function(host){
 'use strict';
 function address(base,code){
  const u=new URL(base);
  if(!['http:','https:'].includes(u.protocol))return 'https://mn74-pixel.github.io/Court-to-Crown/#'+code;
  return u.origin+u.pathname+'#'+code;
 }
 function create({$,S}){
  const tr=(en,es)=>S.lang==='es'?es:en;
  let current=null,data;
  function fallback(){
   $('link').hidden=false;$('link').focus();$('link').select();
   $('shareStatus29').textContent=tr('Select and copy the link, then paste it in your chat.','Copia el enlace y pégalo en tu chat.');
  }
  $('copy29').onclick=async()=>{
   const snapshot=current;
   try{
    await navigator.clipboard.writeText(data.url);
    if(snapshot===current)$('shareStatus29').textContent=tr('Link copied. Paste it in a message to your friend.','Enlace copiado. Pégalo en un mensaje a tu amigo.');
   }catch{if(snapshot===current)fallback()}
  };
  $('send').onclick=async()=>{
   const snapshot=current;
   try{
    await navigator.share(data);
    if(snapshot===current)$('shareStatus29').textContent=tr('Share menu closed. You can reuse this link.','Menú cerrado. Puedes reutilizar este enlace.');
   }catch(e){
    if(snapshot===current)$('shareStatus29').textContent=e.name==='AbortError'?tr('Sharing cancelled.','Envío cancelado.'):tr('Use Copy link instead.','Usa Copiar enlace.');
   }
  };
  function result(f,code,reply){
   $('duelShare29').hidden=!!f.team;
   if(f.team)return;
   if(current!==f){
    current=f;$('link').hidden=true;$('shareStatus29').textContent='';
    $('link').value=address(location.href,code);
   }
   data={title:'Court to Crown',text:tr('My score in 10 shots: ','Mi puntuación en 10 tiros: ')+f.me.sum+tr('. Can you beat it?','. ¿Puedes superarme?'),url:$('link').value};
   $('challenge29').textContent=reply?tr('Send your score back','Devuelve tu resultado'):tr('Challenge a friend','Reta a un amigo');
   $('challengeHelp29').textContent=tr('Your friend opens the link and takes 10 shots against your replay. Nickname and avatar included. No photo.','Tu amigo abre el enlace y lanza 10 veces contra tu repetición. Incluye apodo y avatar, sin foto.');
   $('send').hidden=typeof navigator.share!=='function'||!!navigator.canShare&&!navigator.canShare(data);
   $('send').textContent=tr('Share link','Compartir');
   $('copy29').textContent=tr('Copy link','Copiar enlace');
  }
  function home(quick,real){
   $('duelEntry29').hidden=!quick;
   $('toCode').hidden=!quick||real;
   $('bots').hidden=!quick||real;
   $('exitDuel29').hidden=!quick||!real;
   if(!quick)return;
   $('play').textContent=real?tr('Accept · 10 shots','Aceptar · 10 tiros'):tr('Start · 10 shots','Empezar · 10 tiros');
   $('duelHint29').textContent=real?tr('Play against this replay now. Send back your score after the last shot.','Juega contra esta repetición. Devuelve tu resultado tras el último tiro.'):tr('Shoot first. Then share your score by link. Your friend can play later.','Lanza primero. Luego comparte el resultado por enlace. Tu amigo puede jugar después.');
   $('toCode').textContent=tr('Paste an invite','Pegar invitación');
   $('exitDuel29').textContent=tr('Choose a CPU opponent','Elegir rival CPU');
  }
  return {home,result};
 }
 host.DuelShare={address,create};
})(globalThis);
