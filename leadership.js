// Earned from career records, never from purchases or a calendar streak.
(function(host){
 'use strict';
 function name(value){
  if(typeof value!=='string')return '';
  const text=value.normalize('NFC').trim().replace(/ +/g,' ');
  return /^[\p{L}\d][\p{L}\d -]{1,14}[\p{L}\d]$/u.test(text)&&/\p{L}/u.test(text)?text:'';
 }
 function progress(p){
  const [handle,pass,shoot,guard]=p.practice;
  const marks=[handle+shoot+(p.driveway?5:0),pass,guard].map(n=>Math.min(10,n));
  const points=marks.reduce((a,b)=>a+b,0);
  const win=p.wins>0||p.round>0||p.cups>0;
  return {marks,points,win,earned:win&&points===30};
 }
 function series(p,i){
  const line=[0,1,0,2][i],remaining=10-progress(p).marks[line];
  return remaining>0?{band:true,i,target:Math.min(5,remaining),limit:10,ended:false}:null;
 }
 function claim(p){
  const {marks,win}=progress(p);
  return {marks,win,club:p.club};
 }
 // Private friendlies only. Local saves are not authenticated competition results.
 function read(data){
  const earned=data?.win===true&&Array.isArray(data.marks)&&data.marks.length===3&&data.marks.every(x=>x===10);
  return {earned,club:earned?name(data.club):''};
 }
 host.Leadership={name,progress,series,claim,read};
})(globalThis);
