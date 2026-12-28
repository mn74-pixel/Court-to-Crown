'use strict';
// League rules for lost connections. Times are in milliseconds.
const rules={
 grace:4000,   // A break up to this long is free. A longer one counts from its first moment.
 single:20000, // One absence of a side, also when its players drop out by turns. Costs the game if the rival was there for more than `grace` of it.
 shared:40000, // The longest wait when the rival was hardly there either. Then nobody wins.
 total:45000   // All breaks of one player in a game, without the time when the rival side was missing too.
};
// Each side is a list of {last, breaks}: the last reply and the finished breaks longer than `grace`.
// Walks through the game and stops at the first moment when a rule was broken. Only the time when the state of every
// player is certain is judged. So the result does not depend on when the server looks or whose reply comes first.
// `closing` means that the game ends right now, by the score, time or an exit. Later replies cannot change anything then,
// so everything up to this moment is certain. A silence of up to `grace` stays free.
// Returns null, {loser:0|1} or {void:true}.
function judge(sides,now,started,closing=false){
 const seats=sides.flatMap((side,t)=>side.map(s=>{
  const gone=now-s.last>rules.grace;
  return {t,sure:gone||closing?now:s.last,list:gone?[...s.breaks,[s.last,now]]:s.breaks,at:0,sum:0,down:false};
 }));
 if(!seats.some(s=>s.list.length))return null;
 const end=Math.min(...seats.map(s=>s.sure));
 const times=[...new Set([started,end,...seats.flatMap(s=>s.list.flat())])].filter(x=>x>=started&&x<=end).sort((a,b)=>a-b);
 const since=[0,0],alone=[0,0],down=[false,false];
 for(let i=0;i+1<times.length;i++){
  const from=times[i],to=times[i+1];
  // An absence goes on only while somebody's break spans this moment. A single reply ends it, because the game resumes.
  const spans=[0,1].map(t=>seats.some(s=>s.t===t&&s.down&&s.list[s.at][1]>from));
  for(const s of seats){
   while(s.at<s.list.length&&s.list[s.at][1]<=from)s.at++;
   s.down=s.at<s.list.length&&s.list[s.at][0]<=from;
  }
  for(const t of [0,1]){
   down[t]=seats.some(s=>s.t===t&&s.down);
   if(!spans[t]){since[t]=from;alone[t]=0}
  }
  // The moment in this stretch when each side loses, and when the game becomes void.
  const lost=[0,1].map(t=>{
   if(!down[t])return Infinity;
   const rival=!down[1-t];
   const enough=alone[t]>rules.grace?from:rival?from+rules.grace-alone[t]:Infinity;
   const sums=rival?seats.filter(s=>s.t===t&&s.down).map(s=>from+rules.total-s.sum):[];
   return Math.max(from,Math.min(Math.max(since[t]+rules.single,enough),...sums));
  });
  const off=Math.min(...[0,1].map(t=>down[t]?since[t]+rules.shared:Infinity),down[0]&&down[1]?Math.max(...since)+rules.single:Infinity);
  const first=Math.min(...lost,off);
  if(first<to)return lost[0]===lost[1]||off<Math.min(...lost)?{void:true}:{loser:lost[0]<lost[1]?0:1};
  for(const t of [0,1])if(down[t]&&!down[1-t]){
   alone[t]+=to-from;
   for(const s of seats)if(s.t===t&&s.down)s.sum+=to-from;
  }
 }
 return null;
}
module.exports={judge,rules};
