'use strict';
const assert=require('node:assert/strict');
require('../tour.js');
require('../ball.js');
require('../driveway.js');
const {eligible,shot,project}=Driveway,profile=Tour.load();
assert(eligible(profile,false,false));
for(const changed of [{played:1},{active:1},{practice:[0,0,1,0]},{round:4},{cups:1},{skills:[1,0,0,0]}]){
 const p={...profile,...changed};
 assert(!eligible(p,false,false));
 assert(eligible(p,false,true));
 assert(!eligible(p,true,true));
}
assert(!eligible(profile,true,false));
const p={set(x,y,z){Object.assign(this,{x,y,z})}};
let shots=0,hits=0;
for(const width of [.16,.18,.22]){
 for(let step=0;step<=100;step++){
  const path=shot(step/100,width),made=Math.abs(step-50)<=Math.round(100*width);
  assert(path.aim);
  assert.equal(path.through!==null,made);
  if(made){
   path.at(path.through,p);
   const [x,y,r]=project(p);
   assert(Math.abs(x-472)<40&&Math.abs(y-464)<30&&r>40&&r<50);
   hits++;
  }
  for(let u=.1;u<1.2;u+=.01){
   path.at(u,p);
   const [x,y,r]=project(p);
   assert(y-r>70&&x-r>0&&x+r<941);
  }
  assert(path.ev.some(e=>e.kind==='floor'&&e.u<2.2));
  shots++;
 }
}
console.log(shots,'driveway shots,',hits,'baskets. Entry, projection and collision checks passed.');
