// Fictional tour. Geographic labels identify the setting, never an actual
// event, arena or partner. Tour stops are independent of opponent and save.
(function(root){
 const countries={
  PL:['Poland','Polonia'],PT:['Portugal'],FR:['France','Francia'],LV:['Latvia','Letonia'],
  IT:['Italy','Italia'],DE:['Germany','Alemania'],RS:['Serbia'],JP:['Japan','Japón'],
  US:['United States','Estados Unidos'],AE:['United Arab Emirates','Emiratos Árabes Unidos'],
  PH:['Philippines','Filipinas'],AU:['Australia'],KR:['South Korea','Corea del Sur'],
  BE:['Belgium','Bélgica'],NL:['Netherlands','Países Bajos'],AT:['Austria']
 };
 const stops=[
  ['PL','Warsaw','Varsovia'],['PL','Gdańsk'],['PL','Katowice'],['PL','Gdynia'],
  ['PL','Wrocław'],['PL','Kraków','Cracovia'],['PT','Lisbon','Lisboa'],
  ['FR','Paris','París'],['LV','Riga'],['IT','Milan','Milán'],['DE','Berlin','Berlín'],
  ['RS','Belgrade','Belgrado'],['JP','Tokyo','Tokio'],['US','New York','Nueva York'],
  ['AE','Dubai','Dubái'],['PH','Manila'],['AU','Sydney','Sídney'],['KR','Seoul','Seúl'],
  ['BE','Antwerp','Amberes'],['NL','Amsterdam','Ámsterdam'],['AT','Vienna','Viena']
 ];
 const route=[0,0,0,0,0,0,1,2,3,4,5,6,7,8,9,10,11,12,12,13,13,14,14,15,15,16,17,18,19,20];
 function at(round,lang){
  const id=route[round];
  if(id==null)return null;
  const [code,en,es]=stops[id],country=countries[code];
  const city=lang==='es'&&es||en,nation=lang==='es'&&country[1]||country[0];
  return {city,nation,code,id,label:city+' · '+nation};
 }
 // An imaginary skyline keyed by stop. No photographic or map data.
 function horizon(c,width,height,id,color,light){
  let seed=(id+1)*731;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  c.save();c.scale(width/540,height/200);
  c.fillStyle=light;c.beginPath();c.arc(373,103,78,0,Math.PI*2);c.fill();
  const towers=[0,2,4,9,10,12,13,14,15,17].includes(id);
  for(let layer=0;layer<3;layer++){
   c.globalAlpha=[.47,.74,1][layer];
   for(let x=0;x<540;){
    const w=12+rand()*27,y=145-rand()*(towers?117:75)+layer*24;
    c.fillStyle=color;c.fillRect(x,y,w,201-y);
    if(towers){
     c.fillRect(x+w*.16,y-9,w*.65,10);
     if(rand()<.4)c.fillRect(x+w*.69,y-27,2,22);
    }else{
     c.beginPath();c.moveTo(x,y);c.lineTo(x+w*.5,y-w*.62);c.lineTo(x+w,y);c.fill();
    }
    c.fillStyle=light;
    for(let i=4;i<w-3;i+=7)for(let j=y+6;j<193;j+=11)if(rand()<.27)c.fillRect(x+i,j,3,5);
    x+=w+1;
   }
  }
  c.restore();
 }
 function ticket(round,lang,court){
  const place=at(round,lang),[name,accent,base]=court;
  const art=document.createElement('canvas');art.width=540;art.height=200;
  horizon(art.getContext('2d'),540,200,place.id,base,accent);
  return '<div class="ticket33" style="--city:'+accent+';--sky:'+base+'"><img alt="" src="'+art.toDataURL()+'"><div><small>'+
   (lang==='es'?'SEDE':'HOST CITY')+' &nbsp; / &nbsp; '+place.nation+'</small><strong>'+place.city+'</strong><span>'+name+' &nbsp; · &nbsp; 3×3</span></div></div>';
 }
 root.Destinations={at,ticket,horizon};
})(globalThis);
