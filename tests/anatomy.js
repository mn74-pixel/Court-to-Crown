'use strict';
const assert=require('node:assert/strict');
global.window=global;global.THREE=require('../three.min.js');
require('../athlete.js');require('../anatomy.js');require('../terrace.js');
const T=THREE;
const checked=g=>{
 for(const k of ['position','normal','color']){
  const a=g.attributes[k];assert(a.array.every(Number.isFinite));
  assert.equal(a.count,g.attributes.position.count);
 }
 assert(Math.max(...g.index.array)<g.attributes.position.count);
};
const arm=Anatomy.arm();
for(let i=0;i<180;i++){
 const a=i/180*Math.PI;
 Anatomy.flex(arm,new T.Vector3(0,1.35,0),new T.Vector3(0,1.05,0),new T.Vector3(0,1.05-.28*Math.cos(a),.28*Math.sin(a)));
 checked(arm);
}
checked(Anatomy.hand);
for(const [geo,short] of [[Athlete.torso(),false],[Athlete.part('shorts'),true]]){
 const shirt=Anatomy.garment(geo,short);
 const a=new T.Mesh(shirt),b=new T.Mesh(shirt);
 Anatomy.fold(a,-2);Anatomy.fold(b,.7);
 assert.deepEqual(a.morphTargetInfluences,[1,0]);
 assert.deepEqual(b.morphTargetInfluences,[0,.7]);
 for(const attr of shirt.morphAttributes.position)assert(attr.array.every(Number.isFinite));
}
const scene=new T.Scene();
const step=Terrace.build(scene,4,'#ffc450','#18324a',false,()=>.32);
const moving=scene.children.filter(m=>m.instanceMatrix?.usage===T.DynamicDrawUsage);
assert.equal(moving.length,2);
const before=moving[0].instanceMatrix.array.slice();
step(2,.5);assert.notDeepEqual(before,moving[0].instanceMatrix.array);
for(const m of moving)assert(m.instanceMatrix.array.every(Number.isFinite));
console.log('Arm geometry at 180 angles, hands, isolated jersey and shorts folds, animated stands OK');
