/* The commentator: a short line for what just happened, never two at once. Text always, speech only when asked for.
   CourtVoice({lang,say}) → {event,line,stop,get speech,set speech}. {me}, {foe}, {mate}, {n} are filled in by the caller. */
window.CourtVoice=({lang,show})=>{
const KEY='ghostcourt.speech';
/* weight: a bigger moment may interrupt a smaller one */
const book={
 start:[1,['Ball is in. {me} against {foe}.','Empieza. {me} contra {foe}.'],['Good evening from {place}. Loud already.','Buenas desde {place}. Ya hay ruido.']],
 make:[1,['Good basket.','Buena canasta.'],['Clean look, clean finish.','Tiro limpio, dentro.'],['{who} makes it.','{who} anota.']],
 green:[2,['Perfect release!','¡Mecánica perfecta!'],['Nothing but net.','Solo red.'],['Textbook from {me}.','De manual, {me}.']],
 two:[2,['From deep! Two more.','¡De lejos! Dos más.'],['{who} from another postcode!','¡{who} desde otro barrio!'],['Way outside. No problem.','Lejísimos. Sin problema.']],
 dunk:[3,['{who} brings the house down!','¡{who} hunde el aro!'],['Oh, that rim felt it!','¡Ese aro lo ha notado!'],['Straight over the top!','¡Por encima de todos!']],
 oop:[4,['Alley-oop! They drew that one up in the driveway!','¡Alley-oop! ¡Eso lo ensayan en casa!'],['Up high, and down it goes!','¡Arriba y para dentro!']],
 ankle:[4,['Down on the floor! {me}, that is not nice!','¡Al suelo! ¡{me}, eso no se hace!'],['Somebody call a shoemaker!','¡Que llamen a un zapatero!'],['Lost the feet completely!','¡Se queda sin pies!']],
 block:[3,['Not today! Blocked!','¡Hoy no! ¡Tapón!'],['Get that out of here!','¡Fuera de aquí!'],['{who} says no.','{who} dice que no.']],
 steal:[2,['Pocket picked!','¡Le limpia el balón!'],['Quick hands, {me}.','Manos rápidas, {me}.']],
 blocked:[2,['{foe} with the block.','Tapón de {foe}.'],['Saw that one coming.','Se veía venir.']],
 stolen:[2,['Taken away. Careful there.','Se la quitan. Cuidado.'],['{foe} read that one.','{foe} lo ha leído.']],
 against:[1,['{foe} answer.','{foe} responde.'],['Too much room, and punished for it.','Demasiado espacio, y lo aprovecha.'],['That one hurts.','Esa duele.']],
 stop:[1,['Good defence.','Buena defensa.'],['Nothing easy tonight.','Hoy nada es fácil.']],
 power:[4,['Takeover! {me} has the keys now!','¡Modo fuego! ¡{me} toma el mando!']],
 'foe-power':[3,['{foe} are heating up!','¡{foe} entra en calor!']],
 clutch:[4,['This is it. Next baskets decide.','Ahora sí. Las próximas canastas deciden.'],['Everybody is standing.','Todo el mundo de pie.']],
 overtime:[4,['Level! We go to overtime!','¡Empate! ¡Prórroga!']],
 run:[3,['{n} in a row for {me}! {foe} need air.','¡{n} seguidas de {me}! {foe} pide aire.']],
 shaken:[2,['Rattled. You can see it.','Le ha afectado. Se le nota.']],
 backfire:[2,['Oh, that only woke them up. Watch out.','Uy, no le ha gustado. Ojo ahora.']],
 comeback:[3,['Do not switch off! {me} is back in it!','¡No cambien! ¡{me} vuelve al partido!']],
 win:[5,['That is the game! {me} wins!','¡Final! ¡Gana {me}!'],['What a finish! Take a bow, {me}!','¡Qué final! ¡Un aplauso, {me}!']],
 loss:[5,['That is the game. {foe} take it.','Final. Se lo lleva {foe}.'],['Heads up, {me}. There is a next one.','Arriba, {me}. Habrá otro.']]
};
let weight=0,until=0,last='',speech=false;try{speech=localStorage.getItem(KEY)==='on'}catch{}
const voice=()=>{const l=lang()?'es':'en',all=window.speechSynthesis?.getVoices()||[];return all.find(v=>v.lang.startsWith(l)&&v.localService)||all.find(v=>v.lang.startsWith(l))};
function event(kind,fill={},now=performance.now()){
 const row=book[kind];if(!row||now<until&&row[0]<=weight)return null;
 if(row[0]===1&&Math.random()<.45)return null;
 const lines=row.slice(1).map(l=>l[lang()?1:0]).filter(l=>l!==last),raw=lines[Math.floor(Math.random()*lines.length)]??row[1][lang()?1:0];last=raw;
 const text=raw.replace(/\{(\w+)\}/g,(_,k)=>fill[k]??'');weight=row[0];until=now+1900+text.length*32;
 show(text,kind);
 if(speech&&window.speechSynthesis&&row[0]>1){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=lang()?'es-ES':'en-US';const v=voice();if(v)u.voice=v;u.rate=1.13+.03*weight;u.pitch=1+.03*weight;u.volume=.9;speechSynthesis.speak(u)}catch{}}
 return text;
}
return {event,get busy(){return performance.now()<until},stop(){until=0;weight=0;try{window.speechSynthesis?.cancel()}catch{}},
 get can(){return 'speechSynthesis' in window},get speech(){return speech},set speech(v){speech=!!v;if(!speech)this.stop();try{localStorage.setItem(KEY,speech?'on':'off')}catch{}}};
};
