// Local practice economy. No camera, microphone, DOM or network dependencies.
(function(host){
'use strict';
// One payout per drill per local day. Keep the high-water day separate
// from the career calendar so winding the clock back cannot pay twice.
// Stable slot IDs. Append new exercises, never reorder old slots.
const sets=[
 {id:'dribble',goal:20,credits:6,batch:3,seconds:1.35},
 {id:'squat',goal:10,credits:5},
 {id:'pushup',goal:10,credits:10},
 {id:'jack',goal:20,credits:8},
 {id:'plank',goal:30,credits:10,seconds:1}
];
const physical=sets.map(s=>[s.goal,s.credits]);
function loadProgress(saved,day){
 const reps=sets.map(({goal},i)=>{
  const n=saved.reps?.[i];
  return Number.isSafeInteger(n)&&n>=0?Math.min(n,goal):0;
 });
 const repDay=Number.isSafeInteger(saved.repDay)&&saved.repDay>0&&saved.repDay<=1e8?saved.repDay:day;
 const closet=Array.isArray(saved.closet)?shoes.map((_,i)=>!i||saved.closet[i]===true):shoes.map((_,i)=>!i);
 const kicks=Number.isInteger(saved.kicks)&&closet[saved.kicks]?saved.kicks:0;
 return {repDay,reps,closet,kicks};
}
function refresh(p,day){
 if(day>p.repDay){p.repDay=day;p.reps.fill(0)}
}
const shoes=[{color:null,price:0},{color:'#00ffd2',price:12},{color:'#ffbb18',price:24},{color:'#91cbff',price:32},{color:'#fd86c4',price:36},{color:'#b9ff53',price:40}];
function wear(p,i){
 if(!Number.isInteger(i)||!shoes[i])return false;
 if(!p.closet[i]){
  if(p.coins<shoes[i].price)return false;
  p.coins-=shoes[i].price;p.closet[i]=true;
 }
 p.kicks=i;if(p.district){p.district.gear[0]=i;p.district.owned[i]=true}return true;
}
function physicalRep(p,i,n,seconds,add){
 if(!Number.isInteger(i)||!physical[i]||!Number.isInteger(n)||n<1||n>(sets[i].batch||1)||p.day!==p.repDay)return null;
 const [target,reward]=physical[i],before=p.reps[i];
 if(before>=target)return null;
 p.reps[i]=Math.min(target,before+n);
 const cash=p.reps[i]===target?reward:0;
 p.coins+=cash;
 const bonus=add(p,p.day,Math.min(seconds,(sets[i].seconds||5)*n))?20:0;
 return {value:p.reps[i],cash,bonus};
}
/** Only a completed camera set can issue a stamp. Days need not be consecutive. */
function cameraDay(p,i,result){
 const l=p.legend;
 if(!result?.cash||!l||i<1||i>4||p.day!==p.repDay||p.day<=l.cameraDate||p.reps[i]!==sets[i].goal)return;
 l.cameraDate=p.day;
 l.cameraDays++;
 result.stamp=l.cameraDays%3===0?2:1;
}
host.RealRules={cameraDay,sets,physical,shoes,wear,loadProgress,refresh,physicalRep};
})(globalThis);
