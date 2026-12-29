// Coach Reed after the buzzer. Every line follows from the game that was just played.
// It never changes the result, and it leaves the drill advice to the match review.
(function(root){
'use strict';
function facts(g){
 const tape=root.GameNight.read(g.tape46||[]),[a,b]=g.score,me=g.stats[0];
 let low=0;for(const s of tape.shots)low=Math.min(low,s.margin);
 return {win:a>b,margin:Math.abs(a-b),us:a,them:b,ot:!!g.ot,low:-low,run:tape.peak[0],theirs:tape.peak[1],
  changes:tape.changes,turn:tape.turn,shots:tape.shots,dunks:g.dunks||0,two:me.two,fg:me.fg,made:me.made,
  ast:me.ast,reb:me.reb,to:me.to,rate:me.fg?me.made/me.fg:0,clock:Math.ceil(g.clock)};
}
const last=f=>f.shots[f.shots.length-1];
// id, weight, condition, English lines, Spanish lines. {x} is filled from the facts.
const rules=[
 ['ot',9,f=>f.ot&&f.win,['Overtime. My knee aged ten years, and it was already the old one.','You could have won that in regulation. The crowd says thanks for not doing it.'],['Prórroga. Mi rodilla envejeció diez años, y ya era la mala.','Pudiste ganarlo antes. La grada te agradece que no lo hicieras.']],
 ['otl',9,f=>f.ot&&!f.win,['Overtime takes one basket from you and keeps it. Go and get it back.'],['La prórroga te quita una canasta y se la queda. Ve a recuperarla.']],
 ['back',8,f=>f.win&&f.low>=5,['Down {low} and you still won. I had already folded my chair.','You were {low} behind. Somebody in the stands left early. Shame about them.'],['Perdías por {low} y ganaste. Yo ya había plegado la silla.','Ibas {low} abajo. Alguien se fue antes de la grada. Peor para él.']],
 ['last',8,f=>f.win&&f.margin<=2&&last(f)?.side===0&&last(f)?.made,['Last shot, last word. Both yours.','You waited until the last ball. My coffee did not survive it.'],['Último tiro, última palabra. Las dos tuyas.','Esperaste al último balón. Mi café no sobrevivió.']],
 ['blow',6,f=>f.win&&f.margin>=9,['{us} to {them}. Shake their hands before they find the exit.','Won by {margin}. I stopped writing notes and enjoyed the evening.'],['{us} a {them}. Dales la mano antes de que encuentren la salida.','Ganaste por {margin}. Dejé los apuntes y disfruté de la noche.']],
 ['clean',7,f=>f.to===0&&f.fg>=6,['Not one turnover. You treat that ball better than I treat my car.'],['Ni una pérdida. Cuidas ese balón mejor que yo mi coche.']],
 ['dunk',6,f=>f.dunks>=2,['{dunks} dunks. The rim has asked for a day off.'],['{dunks} mates. El aro ha pedido un día libre.']],
 ['deep',6,f=>f.two>=4,['{two} from behind the arc. They will guard you at the bus stop now.'],['{two} desde fuera del arco. Ahora te defenderán hasta en la parada del bus.']],
 ['hot',6,f=>f.fg>=8&&f.rate>=.65,['{made} of {fg}. Some people buy lottery tickets. You practise.'],['{made} de {fg}. Hay quien compra lotería. Tú entrenas.']],
 ['pass',5,f=>f.ast>=5,['{ast} assists. Jay and Malik want you on every team they ever join.'],['{ast} asistencias. Jay y Malik te quieren en todos sus equipos.']],
 ['run',5,f=>f.run>=7,['{run} points without an answer. That was the game, right there.'],['{run} puntos sin respuesta. Ahí se decidió el partido.']],
 ['swing',5,f=>f.changes>=5,['The lead changed hands {changes} times. The scorekeeper needs a new pencil.'],['El liderato cambió {changes} veces. El de la mesa necesita otro lápiz.']],
 ['glass',4,f=>f.reb>=8,['{reb} rebounds. The ball came down, and it kept coming down to you.'],['{reb} rebotes. El balón bajaba, y siempre bajaba hacia ti.']],
 ['close',7,f=>!f.win&&f.margin<=2,['{margin} short. That is not a gap, that is one shot you will hit tomorrow.','Lost by {margin}. I have lost by {margin}. You get a rematch, I only got a story.'],['Te faltó {margin}. Eso no es distancia, es un tiro que mañana entra.','Perdiste por {margin}. Yo también, una vez. Tú tienes revancha, yo solo la anécdota.']],
 ['loose',6,f=>!f.win&&f.to>=5,['{to} turnovers. Generous. Next time give them flowers instead.'],['{to} pérdidas. Qué generosidad. La próxima vez regala flores.']],
 ['cold',6,f=>!f.win&&f.fg>=8&&f.rate<=.35,['{made} of {fg}. The rim was closed tonight. It opens again in the morning.'],['{made} de {fg}. Hoy el aro estaba cerrado. Mañana vuelve a abrir.']],
 ['their',5,f=>!f.win&&f.theirs>=7,['They scored {theirs} in a row. One stop in the middle and we are talking about a different night.'],['Metieron {theirs} seguidos. Con una sola defensa en medio, hablamos de otra noche.']],
 ['won',1,f=>f.win,['A win is a win. Drink some water, then tell everybody.','Good. Now act like you have done it before.'],['Ganar es ganar. Bebe agua y luego cuéntaselo a todos.','Bien. Ahora haz como si fuera lo normal.']],
 ['lost',1,f=>!f.win,['I have lost to better teams and to worse ones. The next game never asks which.','Tie your shoes. We go again.'],['He perdido contra mejores y contra peores. El siguiente partido no pregunta.','Átate las zapatillas. Vamos otra vez.']]
];
let previous='',spoken='';
function pick(g,lang='en',rng=Math.random){
 if(g.training||g.network||g.studio||g.exhibition||!g.done)return '';
 if(g.reed49)return fill(g.reed49,lang);
 const f=facts(g);
 let list=rules.filter(r=>r[2](f));
 // A remark about this game always beats the generic one.
 const own=list.filter(r=>r[1]>1);if(own.length)list=own;
 const fresh=list.filter(r=>r[0]!==previous);if(fresh.length)list=fresh;
 let t=rng()*list.reduce((s,r)=>s+r[1],0),rule=list[list.length-1];
 for(const r of list){t-=r[1];if(t<0){rule=r;break}}
 let k=Math.min(rule[3].length-1,Math.floor(rng()*rule[3].length));
 if(rule[0]+k===spoken&&rule[3].length>1)k=(k+1)%rule[3].length;
 previous=rule[0];spoken=rule[0]+k;
 g.reed49={rule,k,f};return fill(g.reed49,lang);
}
const fill=({rule,k,f},lang)=>rule[lang==='es'?4:3][k].replace(/\{(\w+)\}/g,(_,key)=>f[key]);
root.ReedSays={pick,rules,facts};
})(globalThis);
