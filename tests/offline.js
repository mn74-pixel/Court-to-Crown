// The worker prefers a live page and falls back to the saved solo game on errors of the host.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(require.resolve('../offline.js'),'utf8');
const page=fs.readFileSync(require.resolve('../index.html'),'utf8');
// A release that forgets this check never installs its offline copy.
const bundle=src.match(/m\[1\]==='([^']+)'/)[1];
assert(page.includes('<script src="'+bundle+'">'),'offline.js expects '+bundle);
const home='https://court.example/game/';
async function visit(answer,saved,url=home,storage){
 const on={};let result;
 const cache={match:async()=>saved&&new Response('saved')};
 const open=storage||(async()=>cache);
 vm.runInNewContext(src,{self:{registration:{scope:home},addEventListener:(k,f)=>{on[k]=f}},URL,Response,caches:{open},fetch:async()=>answer()});
 on.fetch({request:{url,mode:'navigate',method:'GET'},respondWith:r=>{result=r}});
 return result&&await result;
}
const status=n=>()=>new Response('live',{status:n}),down=()=>{throw Error('offline')};
(async()=>{
 assert.equal(await (await visit(status(200),true)).text(),'live');
 assert.equal((await visit(status(404),true)).status,404);
 assert.equal(await (await visit(down,true)).text(),'saved');
 assert.equal(await (await visit(status(503),true)).text(),'saved');
 assert.equal((await visit(status(502),false)).status,502);
 assert.equal((await visit(down,false)).type,'error');
 // Private windows and full disks can refuse access to the saved copy.
 for(const storage of [async()=>{throw Error('blocked')},()=>{throw Error('blocked')},async()=>({match:async()=>{throw Error('blocked')}}),
  async()=>({match:async()=>({arrayBuffer:async()=>{throw Error('unreadable')}})})]){
  assert.equal((await visit(status(503),true,home,storage)).status,503);
  assert.equal((await visit(down,true,home,storage)).type,'error');
  assert.equal(await (await visit(status(200),true,home,storage)).text(),'live');
 }
 assert.equal(await visit(status(200),true,home+'three.min.js'),undefined);
 console.log('Offline bundle name and host error fallback OK');
})().catch(e=>{console.error(e);process.exitCode=1});
