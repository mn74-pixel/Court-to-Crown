/* Who you play against: every club has a tactic, every player a character, and all of them remember how you play.
   Pure rules, no drawing. Used by street.js on the court and by the screens before a match. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/* The same club and the same player always come out of the same number. */
const seeded=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const tactics=[
 {id:'pnr',tag:['Pick and roll','Bloqueo y continuación'],tip:['A big man screens your defender, then runs to the rim. Go around the screen early.','Un pívot bloquea a tu defensor y corre al aro. Rodea pronto el bloqueo.'],pace:.1,gap:1.25,deep:.3,rim:.42,pass:.28},
 {id:'iso',tag:['One on one','Uno contra uno'],tip:['One star, a lot of dribbling. Stay low and do not jump at the first fake.','Una estrella y mucho bote. Aguanta y no saltes a la primera finta.'],pace:.45,gap:1.15,deep:.34,rim:.5,pass:.16},
 {id:'physical',tag:['Physical play','Juego físico'],tip:['They lean on you and own the boards. Shoot from outside or pull them away.','Contacto y rebote. Tira de fuera o aléjalos del aro.'],pace:.2,gap:.98,deep:.14,rim:.64,pass:.22},
 {id:'quick',tag:['Quick shots','Tiros rápidos'],tip:['The ball flies after one or two passes. Close out with your hands up.','El balón vuela tras uno o dos pases. Cierra con las manos arriba.'],pace:-.55,gap:1.45,deep:.58,rim:.18,pass:.24},
 {id:'switch',tag:['Switching defence','Cambios defensivos'],tip:['They swap defenders on every screen. Look for the slow one and attack.','Cambian en cada bloqueo. Busca al lento y ataca.'],pace:.05,gap:1.2,deep:.36,rim:.3,pass:.34}
];
/* Four traits, 0 to 1. The word is what a scout would write next to the name. */
const words={
 aggression:[['Calm','Tranquilo'],['Hungry','Agresivo']],iq:[['Hot-headed','Impulsivo'],['Reads the game','Lee el juego']],
 confidence:[['Full of doubt','Duda'],['Sure of the shot','Seguro']],nerve:[['Feels the pressure','Nota la presión'],['Ice cold','Sangre fría']]
};
const FIRST=['Dre','Malik','Tyson','Jalen','Kofi','Mateo','Luca','Andre','Zeke','Omar','Niko','Rafa','Deon','Sami','Hugo','Marko','Kenji','Ravi','Teo','Bruno','Eli','Caleb','Noah','Idris','Leon','Tomas','Yuri','Jonas','Milo','Axel','Dario','Felix','Tariq','Emre','Oskar','Viktor','Pavel','Goran','Aaron','Silas'];
const LAST=['Knox','Vale','Stone','Reyes','Okoye','Banks','Moss','Cruz','Frost','Hale','Novak','Silva','Kane','Boyd','Ito','Rossi','Weber','Petrov','Ward','Diaz','Lund','Marsh','Pike','Sato','Horn','Costa','Bell','Fox','Drago','Quinn','Mori','Lang','Bose','Roth','Vega','Holt','Adler','Crane','Shaw','Zane'];
const NICK=['The Wall','Zip','Glue','Hammer','Feather','Turbo','Ghostface','Smooth','Bricks','Professor','Rocket','Shade','Tower','Spark','Wolf','Magnet','Ice','Breeze','Anvil','Compass'];
const pick=(r,a)=>a[Math.floor(r()*a.length)%a.length];
function person(seed){const r=seeded(seed*7919+13);return {name:pick(r,FIRST)+' '+pick(r,LAST),nick:pick(r,NICK)}}
/** the three players a club puts on the court; level 0 to 1 */
function team(round,level,plus=0){
 const r=seeded(round*1013+77+plus*97),tactic=tactics[[3,1,0,2,4,0,3,2,1,4][(round+(round/10|0)*3)%10]],used=new Set;
 const lift={pnr:[1,0,2],iso:[2,-1,-1],physical:[0,1,2],quick:[1,1,0],switch:[1,1,1]}[tactic.id];
 const players=[0,1,2].map(i=>{
  let who;for(let n=0;n<20;n++){who=person(Math.floor(r()*1e6));if(!used.has(who.name))break}used.add(who.name);
  const base=clamp(.3+.52*level+lift[i]*.035,.2,.95),v=()=>clamp(base+(r()-.5)*.2,.15,.97),t=()=>clamp(.18+r()*.64+level*.12,.08,.95);
  const p={...who,shoot:v(),handle:v(),guard:v(),board:v(),speed:v(),aggression:t(),iq:clamp(t()*.7+level*.3,.08,.95),confidence:t(),nerve:t()};
  if(tactic.id==='physical'){p.aggression=clamp(p.aggression+.25,0,.97);p.board=clamp(p.board+.12,0,.97)}
  if(tactic.id==='quick')p.shoot=clamp(p.shoot+.07,0,.97);
  if(i===2)p.board=clamp(p.board+.1,0,.97);
  p.rate=Math.round(100*(.3*p.shoot+.2*p.handle+.2*p.guard+.15*p.board+.15*p.speed));
  return p;
 });
 return {tactic,players,iq:players.reduce((a,p)=>a+p.iq,0)/3};
}
/** the strongest side of a character, for a one-line scouting note */
function trait(p,lang=0){
 let best='iq',far=0;for(const k in words){const d=Math.abs(p[k]-.5);if(d>far){far=d;best=k}}
 return words[best][+(p[best]>=.5)][lang];
}
/* What they know about you: decisions counted over the career, old ones fade. */
const habits=['deep','mid','rim','pass','left','right','lob','move'];
function load(s){return habits.map((_,i)=>Number.isInteger(s?.[i])&&s[i]>=0?Math.min(999,s[i]):0)}
function note(m,kind){const i=habits.indexOf(kind);if(i>=0)m[i]=Math.min(999,m[i]+1)}
function fade(m){if(m[0]+m[1]+m[2]+m[3]>160)m.forEach((n,i)=>m[i]=Math.floor(n*.6))}
/** old: the career, now: tonight. Tonight counts double. sure grows with the number of decisions they have seen */
function read(old,now,iq=.5){
 const v=habits.map((_,i)=>old[i]*.35+now[i]*2),shots=v[0]+v[1]+v[2]+v[3],sure=clamp((shots-4)/22,0,1)*(.45+.55*iq);
 const part=i=>shots?v[i]/shots:0,sides=v[4]+v[5];
 return {sure,deep:part(0),mid:part(1),rim:part(2),pass:part(3),side:sides>5?clamp((v[5]-v[4])/sides,-1,1)*sure:0,
  /* extra pressure at the arc, bodies in the paint, hands in the passing lanes; each 0 to 1 */
  press:sure*clamp((part(0)-.34)/.36,0,1),pack:sure*clamp((part(2)-.36)/.34,0,1),deny:sure*clamp((part(3)-.42)/.3,0,1)};
}
const plans={
 press:['They know you shoot from deep. Expect a hand in your face.','Saben que tiras de lejos. Te taparán.'],
 pack:['They know you attack the rim. The paint will be crowded.','Saben que atacas el aro. La zona estará llena.'],
 deny:['They know you like to pass. They will jump the lanes.','Saben que te gusta pasar. Buscarán el robo.'],
 left:['They know you go left. Surprise them.','Saben que vas a la izquierda. Sorpréndelos.'],
 right:['They know you go right. Surprise them.','Saben que vas a la derecha. Sorpréndelos.'],
 none:['They have not worked you out yet.','Aún no te han descifrado.']
};
function plan(k){
 const a=[['press',k.press],['pack',k.pack],['deny',k.deny],[k.side<0?'left':'right',Math.abs(k.side)*.6]].sort((x,y)=>y[1]-x[1])[0];
 return a[1]>.16?a[0]:'none';
}
root.Rival={tactics,words,team,person,trait,habits,load,note,fade,read,plan,plans,seeded};
})(globalThis);
