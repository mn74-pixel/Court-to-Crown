'use strict';
const assert=require('node:assert/strict');
const {refine}=require('../face/matte.js');
const w=120,n=w*w;
const d=new Uint8ClampedArray(n*4),prior=new Float32Array(n),hard=new Float32Array(n);
for(let y=0;y<w;y++)for(let x=0;x<w;x++){
 const i=y*w+x;
 const inside=x>=26&&x<=94&&y>=24&&y<=96;
 d.set(inside?[56,38,25,255]:[190,204,218,255],4*i);
 hard[i]=+(x>=23&&x<=97&&y>=21&&y<=99);
 prior[i]=inside?1:.1;
}
const old=hard.slice();
const alpha=refine(d,hard,prior,w);
assert.deepEqual(old,hard);
assert(alpha.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
assert.equal(alpha[60*w+60],1);assert.equal(alpha[0],0);
assert(alpha[60*w+24]<.4);
assert(alpha[60*w+28]>.9);
assert(refine(d,hard,null,w).every(x=>Number.isFinite(x)));
const blank=new Float32Array(n);
assert.deepEqual(refine(d,blank,null,w),blank);
console.log('Edge refinement, foreground preservation and manual fallback OK');
