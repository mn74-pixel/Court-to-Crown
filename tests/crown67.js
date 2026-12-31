const assert=require('node:assert/strict'),fs=require('fs');
require('../server/start.cjs');require('../shot-map');require('../review');require('../motion');
for(const f of ['arena','uniform','world','home','studio','season','hub','night-ui','spotlight-ui','spotlight']){
 const code=fs.readFileSync(f+'.js','utf8').replace(/ghostcourt\./g,'');
 assert(!/g\s*h\s*o\s*s\s*t[\s/]+c\s*o\s*u\s*r\s*t|\bG ?C\b/i.test(code),f);
}
for(let z=0;z<6;z++){
 const g=new Street.Session(Tour.load({}),0,'shoot',Rival.seeded(123));
 assert(g.focusZone(z));
 for(let n=0;n<5;n++){
  assert.equal(Street.zone(g.holder.x,g.holder.z),z);
  assert(g.act('hold'));g.meter.t=g.meter.span*Street.GREEN;assert(g.act('shoot'));g.scoreBall();g.scoreBall();g.endFlight();
 }
 assert.equal(g.good,5);assert.equal(g.reps,5);assert(MatchReview.check(g));
 assert.match(ShotMap.chart(g.tally.zones,a=>a),/100%/);
 g.holder.x=0;g.holder.z=z===4?4:7.3;g.sync();g.act('hold');g.meter.t=g.meter.span*Street.GREEN;g.act('shoot');g.scoreBall();assert.equal(g.good,5);assert.equal(g.reps,6)
}
for(const name of ['dish','receive','board'])for(let i=0;i<=32;i++){
 const p={c:0,l:0,fR:[0,0,0]};CourtMotion.accent(p,name,i/32);assert([p.c,p.l,p.roll,p.tw,...p.fR].every(Number.isFinite))
}
