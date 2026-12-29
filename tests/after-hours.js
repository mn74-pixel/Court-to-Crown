'use strict';
const assert=require('node:assert/strict');
require('../ball.js');require('../tour.js');require('../playbook.js');require('../studio-records.js');
const P=Playbook;
const person=i=>P.player('Star'+i,[2,0,0,i,1,i+5],[i,3,2,i%3]);
const tape=()=>({...P.blank(),team:[person(0)]});
function handoff(t,at){
 const game=new P.Possession(t).advance(at);
 assert(game.push('pass'));
 const out=P.decode(P.encode('p',t));
 assert(out);assert.equal(out.tape.team.length,t.team.length);
 const next=out.tape;next.team.push(person(next.team.length));return next;
}
const a=tape();
assert(new P.Possession(a).advance(25).push('L'));
const b=handoff(a,145),c=handoff(b,230);
const g=new P.Possession(c).advance(368);
assert.equal(g.shooter,2);assert(!g.push('pass'));assert(g.push('shot'));
assert.deepEqual(g.advance(980).score,[7,6]);
const url=P.encode('g',c);
assert.deepEqual(P.decode(url).tape,c);assert(P.defense(c,53,'L'));
assert(!P.defense(c,53,'R'));assert(P.defense(c,390,'block'));assert(!P.defense(c,409,'block'));
for(const step of [1,3,7,17,30,57,1000]){
 const copy=P.decode(url).tape,other=new P.Possession(copy);
 for(let i=0;i<1000;i+=step)other.advance(i);
 other.advance(1000);
 assert.equal(other.tick,g.tick);assert.equal(other.flight.path.through,g.flight.path.through);
 assert.deepEqual(other.score,g.score);
}
for(const bad of [{team:[]},{team:[person(0)]},{title:'<script>'},{court:[7,0,0,0]},{log:[[0,'pass'],[8,'pass'],[90,'shot']]},{log:[[0,'shot'],[4,'fake']]}]){
 assert.throws(()=>P.validate({...c,...bad}));
}
assert.equal(P.decode('#gc43-c-!'),null);
assert.equal(P.decode('#gc43-g-'+'e'.repeat(3000)),null);
const privatePlay={...c,photo:'secret',token:'secret'};
assert(!JSON.stringify(P.decode(P.encode('c',privatePlay))).includes('secret'));
const solo=tape(),cpu=new P.Possession(solo);
assert(cpu.push('pass'));P.addCPU(solo);
assert(cpu.advance(50).push('pass'));P.addCPU(solo);
assert(cpu.advance(188).push('shot'));assert(P.decode(P.encode('c',solo)));
assert.equal(cpu.advance(980).reason,'basket');
const lob=tape(),slam=new P.Possession(lob);
assert(!slam.push('lob'));assert(slam.push('pick'));assert(slam.advance(55).push('lob'));
assert.equal(slam.advance(980).reason,'basket');assert(slam.flight.path.dunk);assert(P.decode(P.encode('g',lob)));
const missed=tape(),shot=new P.Possession(missed);
assert(shot.push('shot'));assert.equal(shot.advance(900).reason,'miss');assert(!P.decode(P.encode('g',missed)));
assert.equal(new P.Possession(tape()).advance(700).reason,'clock');
for(let style=0;style<5;style++)for(const [x,z] of [[0,8.25],[-3.6,6.1],[1.35,3.25]]){
 const perfect=P.jumpShot(x,z,0,[2,2,style]);
 assert(perfect.through);assert(Number.isFinite(perfect.drop.x));assert.equal(P.jumpShot(x,z,-4,[2,2,style]).through,null);
}
global.CourtStore={id:null};
const items={};global.localStorage={getItem:k=>items[k],setItem:(k,v)=>items[k]=v};
const p=Tour.load(),s={name:'Guest',av:person(0).av};
const r=StudioRecords(s,p);r.learn('R');r.learn('R');assert.equal(r.king(),2);
const rival=new P.Possession({...tape(),king:r.king()});
rival.push('R');assert(rival.stuffed);
const match=new Tour.Game(p,'match',1);
match.phase='live';match.attack=0;
const input=r.before(match,'shoot');assert(match.act('shoot'));r.after(match,input);r.archive(match);
const saved=StudioRecords(s,p);
const cut=saved.cut(saved.data.history[0],0);
cut.launch();cut.advance(500);
assert.equal(cut.flight.ok,match.flight.ok);
assert.equal(saved.data.history[0].error?.k,'shoot');
console.log('After Hours: relay, defense, solo passing, IQ, King and TV verified');
