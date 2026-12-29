'use strict';
const assert=require('node:assert/strict');
require('../rimschool.js');
let cases=0;
for(const ratio of [.395,.56,.67,1,1.85,3.8])for(const yaw of [-1.48,-1.13,-.6,0,.7,1.13,1.48])
 for(const pitch of [-.36,-.1,0,.36,1.12])for(const side of [-1,1])
 for(const [x,y,z,bx,by,bz] of [[2.15,0,3,2.25,.25,3],[.58,1.1,.55,.13,3.42,.25],[.8,0,.61,-.3,1.5,1.1],[.6,0,.54,1.3,3.8,1.1]]){
  const p={x:side*x,y,z},b={x:bx*side,y:by,z:bz};
  const {eye,aim,fov}=RimSchool.frame({pitch,yaw},p,b,ratio,1);
  const [dx,dy,dz]=eye.map((value,i)=>value-aim[i]);
  assert(eye[1]>.26&&eye[2]>-.25,JSON.stringify({eye,p,b,pitch,yaw}));
  const cos=Math.cos(yaw),sin=Math.sin(yaw);
  for(const [X,Y,Z] of [[p.x,p.y,p.z],[p.x,p.y+1.86,p.z],[0,3.05,0],[b.x,b.y,b.z]]){
   const x=X-eye[0],y=Y-eye[1],z=Z-eye[2];
   const dist=-(dx*x+dy*y+dz*z);assert(dist>.1);
   const v=dist*Math.tan(fov*Math.PI/360);
   assert(Math.abs(cos*x-sin*z)<v*ratio*.95);
   assert(Math.abs(y*Math.hypot(dx,dz)-dy*(x*sin+z*cos))<v*.96);
  }
  cases++;
 }
console.log('Replay framing verified in '+cases+' views');
