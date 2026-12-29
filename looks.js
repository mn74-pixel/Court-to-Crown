/* How a person looks beyond the six old avatar numbers: face, nose, build, brows, more hair, beard, arm wear, kit colour.
   Eight small numbers, 0 always means "as before". Pure data; body.js turns it into a body. */
(function(root){
'use strict';
const rows=[
 ['Face shape','Forma de la cara',[['Auto','Auto'],['Square','Cuadrada'],['Oval','Ovalada'],['Round','Redonda'],['Strong jaw','Mandíbula fuerte'],['Slim','Fina']]],
 ['Nose and mouth','Nariz y boca',[['Auto','Auto'],['Soft','Suave'],['Wide nose','Nariz ancha'],['Curved nose','Nariz curva'],['Full lips','Labios gruesos'],['Fine','Fina']]],
 ['Build','Complexión',[['Auto','Auto'],['Light','Ligera'],['Lean','Delgada'],['Athletic','Atlética'],['Strong','Fuerte'],['Powerful','Potente']]],
 ['Brows','Cejas',[['Auto','Auto'],['Natural','Naturales'],['Full','Pobladas']]],
 ['More hair styles','Más peinados',[['As above','El de arriba'],['Bob','Media melena'],['Braids','Trenzas'],['Textured','Texturizado'],['Shaved','Rapado']]],
 ['Beard','Barba',[['None','Sin barba'],['Stubble','De tres días'],['Goatee','Perilla'],['Full beard','Barba completa']]],
 ['Arms and head','Brazos y cabeza',[['As above','Como arriba'],['Headband','Cinta'],['Arm sleeve','Manga'],['Both','Las dos'],['Nothing','Nada']]],
 ['Details','Detalles',[['Kit colour','Del equipo'],['White','Blanco'],['Black','Negro'],['Gold','Dorado'],['Mint','Menta'],['Coral','Coral'],['Violet','Violeta']]]
];
const colours=[null,'#f4f1ea','#17161a','#f0b429','#5cf5d3','#ff6a4d','#8f7bff'];
const clean=l=>rows.map((r,i)=>Number.isInteger(l?.[i])&&l[i]>=0&&l[i]<r[2].length?l[i]:0);
const mix=(n,k)=>{let t=Math.imul(n^k*0x9E3779B1,0x6D2B79F5);t=Math.imul(t^t>>>15,1|t);return ((t^t>>>14)>>>0)/4294967296};
/** a whole person out of one number: avatar, extras and look; kit 0 to 5 and number come from the team */
function of(seed,kit=0,number=null){
 const r=k=>mix(seed+1,k),n=(k,max)=>Math.floor(r(k)*max);
 const skin=n(1,6),style=n(2,6),hair=r(3)<.8?n(4,3):3+n(4,2),long=[2,3,4].includes(style),more=r(5)<.36?1+n(6,4):0,open=!long&&more!==1&&more!==2;
 return {av:[skin,style,skin>3&&hair===3?0:hair,kit,0,number??n(7,99)],ex:[n(8,4),n(9,4),r(10)<.13?1:r(10)>.9?2:r(11)<.1&&skin<2?3:0],
  look:[1+n(12,5),1+n(13,5),1+n(14,5),1+n(15,2),more,open?[0,0,1,2,3][n(16,5)]:0,[4,4,1,2,3,4][n(17,6)],n(18,7)]};
}
root.Looks={rows,colours,clean,of};
})(globalThis);
