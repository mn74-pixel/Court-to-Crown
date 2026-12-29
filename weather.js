/* Weather over the open courts. One number in, one sky out: the same match always has the same weather,
   the next one has its own. Indoors it is always dry. Rules here, the picture is in skyfall.js. */
(function(root){
'use strict';
const kinds={
 clear:{name:['Clear','Despejado'],tip:['',''],slip:0,far:0,run:1},
 rain:{name:['Rain','Lluvia'],tip:['Wet floor: moves work better, the ball slips more easily.','Pista mojada: los regates funcionan mejor y el balón se escapa más.'],slip:.05,far:.05,run:.97},
 fog:{name:['Fog','Niebla'],tip:['Thick fog: the far shots are harder to read.','Niebla: los tiros lejanos cuestan más.'],slip:0,far:.09,run:1},
 snow:{name:['Snow','Nieve'],tip:['Snow: everyone is a step slower.','Nieve: todos van un paso más lentos.'],slip:.03,far:.04,run:.94},
 wind:{name:['Windy','Viento'],tip:['Gusts: drive to the rim, the wind moves long shots.','Rachas: ataca el aro, el viento mueve los tiros largos.'],slip:0,far:.12,run:1}
};
/* rounds played under the sky, besides the first chapter */
const open=[0,1,2,8,11,15,19,22],outdoor=i=>open.includes(i);
const mix=n=>{let t=Math.imul(n^0x5bd1e995,0x6D2B79F5);t=Math.imul(t^t>>>15,1|t);return ((t^t>>>14)>>>0)/4294967296};
/** round, and how many matches were played before: the sky changes after every match */
function at(round,played=0){
 if(!outdoor(round)||played<1)return 'clear';
 const v=mix(round*131+played*17);
 return v<.44?'clear':v<.7?'rain':v<.8?'fog':v<.9?'wind':'snow';
}
root.Weather={kinds,outdoor,at,open};
})(globalThis);
