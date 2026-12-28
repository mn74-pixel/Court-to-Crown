'use strict';
const assert=require('node:assert/strict');
global.window=global;
global.document={querySelector:()=>({})};
require('../competition.js');
async function check(es){
 let html='',requests=0,joined=false,opened=false;
 const club={id:'abcd',title:'Storm',roster:[1,2,3]};
 const fixture={id:'match',home:'bbba',away:club.id};
 const board={current:'2026-12',season:'2026-12',size:3,owner:true,
  fixtures:[fixture],recent:[],clubs:[{...club,members:3,games:3,wins:3,diff:7},
   {id:fixture.home,title:'Foxes',members:3,games:1,wins:0,diff:-7}],
  players:[{name:'Lee',num:6,pts:22,games:3,wins:1},{name:'Fox',num:9,pts:15,games:3,wins:3,mine:true}]};
 const desk=CompetitionDesk({
  tr:(a,b)=>es?b:a,esc:String,remote:()=>({club}),act:(key,label)=>'<button id="'+key+'">'+label+'</button>',
  page:(title,body)=>{html=title+body},open:()=>{opened=true},message:()=>{},enterRoom:()=>{joined=true},
  api:async(op,args)=>{
   requests++;
   assert.equal(args.club,club.id);
   if(op==='acceptGame')fixture.accepted=true;
   if(op==='market')return {moves:[],candidates:[],outgoing:[],incoming:[{id:'move',club:'bbba',title:'Foxes',members:3,expires:Date.now()}]};
   if(op==='sign'){assert.equal(args.from,club.id);assert.equal(args.target,'move');return {signed:true}}
   return board;
  }
 });
 const go=desk.handle;
 await go('league');assert(html.includes('9 PTS'));assert(html.includes('#1'));
 await go('tab:players');assert(html.includes('15 PTS'));assert(html.includes('#2'));
 await go('tab:games');assert(html.includes('desk:acceptGame:match'));
 await go('acceptGame:match');assert(html.includes('desk:lineup:match'));
 await go('lineup:match');assert(!joined);assert(html.includes('desk:do:lineup:match'));
 await go('do:lineup:match');assert(joined);
 await go('market');assert(html.includes(es?'Revisar':'Review'));
 const before=requests;
 await go('sign:move');assert.equal(requests,before);assert(html.includes('Storm → Foxes'));
 await go('do:sign:move');assert(opened);
}
check(false).then(()=>check(true)).then(()=>console.log('Club standings, individual rank, schedule and transfer confirmation in English and Spanish OK'));
