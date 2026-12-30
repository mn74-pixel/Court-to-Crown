'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
require('../tour.js');require('../league.js');require('../career-data.js');
const src=fs.readFileSync(require.resolve('../vault.js'),'utf8');
const profile={name:'Alfa',av:[1,2,3,4,0,9],ex:[0,0,0],face3:'private',fmeta:'private'};
const map=new Map([['ghostcourt',JSON.stringify(profile)]]);
const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
let network=true,remote={id:'a',rev:1,data:CareerData.pack(profile,Tour.load(),null,false)};
const copy=()=>JSON.parse(JSON.stringify(remote));
async function fetch(url,options){
 if(!network)throw Error('offline');
 const m=JSON.parse(options.body);assert(!options.body.includes('private'));
 if(m.op==='save'){
  if(m.rev!==remote.rev)return {ok:false,json:async()=>({error:'conflict'})};
  remote.rev++;remote.data=m.data;
 }
 return {ok:true,json:async()=>copy()};
}
function start(pathname='/'){
 const window={dispatchEvent(){}};
 vm.runInNewContext(src,{location:{hostname:'localhost',pathname},addEventListener(){},window,Event,document:{addEventListener(){}},
  localStorage:storage,fetch,AbortSignal,setTimeout:()=>1,clearTimeout(){},CareerData,Tour});
 return window.CourtStore;
}
(async()=>{
 const guest=start();assert(!JSON.stringify(guest.pack(profile)).includes('private'));
 guest.install(copy(),profile,true);
 const solo=start('/solo');
 assert(solo.solo&&solo.staticSite&&!solo.id);
 assert.equal(solo.getItem('ghostcourt'),null);
 solo.setItem('ghostcourt','solo player');
 assert.equal(start('/solo').getItem('ghostcourt'),'solo player');
 await assert.rejects(solo.request('me'),/unavailable/);
 solo.removeItem('ghostcourt');
 assert.equal(map.get('ghostcourt'),JSON.stringify(profile));
 let store=start();
 assert.equal(JSON.parse(store.getItem('ghostcourt')).face3,'private');
 const world=Tour.load();world.coins=38;world.reps[2]=6;
 network=false;store.setItem('ghostcourt.world1',JSON.stringify(world));await assert.rejects(store.sync);
 assert(store.dirty);store=start();assert(store.dirty);
 network=true;await store.sync();assert.equal(remote.data.world.reps[2],6);assert(!store.dirty);
 remote.rev++;remote.data.world.coins=90;
 world.coins=50;store.setItem('ghostcourt.world1',JSON.stringify(world));
 const conflict=await store.sync();assert.equal(store.status,'conflict');assert.equal(conflict.data.world.coins,90);
 assert.equal(JSON.parse(store.getItem('ghostcourt.world1')).coins,50);
 await store.preferDevice(conflict);assert.equal(remote.data.world.coins,50);
 store.exit();assert.equal(start().id,undefined);
 assert.equal(storage.getItem('ghostcourt'),JSON.stringify(profile));assert.equal(map.size,1);
 console.log('Offline restart, retry, conflict choice, guest isolation and private image checks OK');
})().catch(e=>{console.error(e);process.exitCode=1});
