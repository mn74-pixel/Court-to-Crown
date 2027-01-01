const assert=require('node:assert/strict');require('../dribble.js');
const p=[];for(const [id,y] of [[11,40],[15,135],[23,140],[27,280]])for(let i=0;i<2;i++)p[id+i]={x:(160-80*i)/240,y:y/320,visibility:1};
function run(path){const c=new Dribble(),hits=[];let t=0;
 for(const [x,y,dt=100] of path){const data=new Uint8ClampedArray(240*320*4);
 if(x)for(let j=-18;j<=18;j++)for(let i=-18;i<=18;i++)if(i*i+j*j<=324)data.set([215,99,29,255],4*((y+j)*240+x+i));
 const r=c.frame(t+=dt,p,240,320,{drawImage(){},getImageData(){return {data}}});if(r.count)hits.push(r.side)}return hits}
for(const x of [80,160]){
 const s=[x,150],b=[x,260],u=[x,210],side=x===160?'left':'right';
 assert.deepEqual(run([s,u,b,u,s,u,b,u,s]),[side,side]);
 assert.deepEqual(run([s,u,b,[240-x,150]]),[side]);
 for(const path of [[s,b,[0],s],[s,u,s],[s,b,[x,150,500]],[s,s,s,s],[s,u,b,[120,150]]])assert.deepEqual(run(path),[]);
}
for(const x of [80,160]){
 const s=[x,150],mid=[x,190],bottom=[x,260];
 assert.deepEqual(run([s,[0],bottom,mid,s]),[x===80?'right':'left']);
 assert.deepEqual(run([s,mid,[0],mid,s]),[]);
 assert.deepEqual(run([s,[0],[0],bottom,mid,s]),[]);
}
