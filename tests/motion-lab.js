'use strict';
const assert=require('node:assert/strict');
require('../motion-lab.js');
function pose(a,b,move=0){
 const pts=Array(33);
 for(let i=0;i<2;i++)for(const [n,y] of [[11,.32],[23,.59],[15,i?b:a],[27,.9]])
  pts[n+i]={x:.41+.18*i+move,y,visibility:1};
 return pts;
}
let t=0,reps=0,last;
function send(counter,p,n){
 while(n--){const r=counter.frame(t+=83,p,480,640);if(r.count){reps+=r.count;last=r.value}}
}
const low=pose(.52,.56),high=pose(.13,.12),shoot=new MotionLab.Signature('release');
send(shoot,low,5);send(shoot,high,6);assert.equal(reps,1);
send(shoot,low,5);send(shoot,null,1);send(shoot,high,6);assert.equal(reps,1);
send(shoot,low,4);assert(!shoot.stale(t+290));assert(!shoot.stale(t+=510).tracked);
send(shoot,high,6);assert.equal(reps,1);
const part=pose(.52,.56);part[15].visibility=.1;
send(shoot,part,5);send(shoot,high,5);assert.equal(reps,1);
const slide=new MotionLab.Signature('feet');
send(slide,low,9);send(slide,pose(.54,.55,-.17),6);send(slide,low,6);send(slide,pose(.54,.55,.17),6);
assert.equal(reps,3);
const rhythm=new MotionLab.Signature('rhythm');
for(let j=0;j<3;j++){send(rhythm,pose(.38,.57),5);send(rhythm,pose(.57,.38),5)}
assert.equal(reps,8);assert(last>=0&&last<=4);
const hold=new MotionLab.Signature('pose');
send(hold,high,6);send(hold,null,3);send(hold,high,5);assert.equal(reps,8);
send(hold,high,12);assert.equal(reps,9);assert.equal(last,1);
function ball(y){
 const px=new Uint8ClampedArray(84*84*4);
 for(let j=y;j<y+9;j++)for(let i=37;i<46;i++)px.set([218,99,36,255],(j*84+i)*4);
 return px;
}
const rim=new MotionLab.Rim();
function run(gap){rim.reset();rim.sample(1,ball(0),84,84);assert(!rim.sample(86,ball(20),84,84));return rim.sample(86+gap,ball(51),84,84)}
assert(run(90));assert(!run(612));
console.log('Tracking: hand changes, slides, shot, celebration, moving ball and lost signal verified');
const interrupted=new MotionLab.Signature('release'),initial=reps;
send(interrupted,low,5);interrupted.frame(t,null,480,640);
send(interrupted,high,6);assert.equal(reps,initial);
