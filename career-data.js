// The same allowlist on both sides. Never serialize the profile or sensor objects wholesale.
(function(host){
 'use strict';
 function pack(s,w,l,done){
  const vector=(v,max)=>Array.isArray(v)&&v.length===max.length&&max.every((m,i)=>Number.isInteger(v[i])&&v[i]>=0&&v[i]<=m);
  if(!s||typeof s.name!=='string'||!/^[A-Za-z0-9]{1,10}$/.test(s.name)||!vector(s.av,[5,5,4,5,1,99])||!vector(s.ex,[3,3,3]))throw Error('profile');
  const player={name:s.name,av:s.av,ex:s.ex,coach:s.coach===true,day:typeof s.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(s.day)?s.day:''};
  for(const k of ['made','best','wins','vibe'])player[k]=Number.isSafeInteger(s[k])&&s[k]>=0?s[k]:0;
  const world=host.Tour.load(w,Number.isInteger(w?.day)&&w.day>0&&w.day<=1e8?w.day:host.Tour.dateId());
  const league=l?host.League.restore(l):null;
  if(league){
   league.days=league.days.map(({day,v})=>({day:String(day),v}));
   league.history=league.history.map(({stage,name,for:f,against,z})=>({stage,name,for:f,against,z:{
    m:z.m,a:z.a,t:z.t,u:z.u,pts:z.pts,bonus:z.bonus,out:z.out,sw:z.sw,run:z.run}}));
   if(league.last)league.last=host.League.parse(host.League.playerCode(league.last));
  }
  return {player,world,league,done:done===true};
 }
 host.CareerData={pack};
})(globalThis);
