/* The look editor: three short lists instead of one long one. Draws #opts and answers its buttons.
   Old avatar numbers stay in S.av / S.ex, everything newer lives in the career save as eight small numbers. */
window.LookUI=o=>{
'use strict';
const {S,words,colours,look}=o;
const tr=(a,b)=>S.lang==='es'?b:a;
let tab=0;
/* old and new hair styles in one list; the headband moved to the arm wear */
const row=(name,buttons)=>'<div class="row"><span class="lab">'+name+'</span>'+buttons.map(([id,on,label])=>'<button data-o="'+id+'" aria-pressed="'+on+'">'+label+'</button>').join('')+'</div>';
const hair=(styles,l,t)=>row(tr('Style','Peinado'),[...styles.map((n,i)=>['1,'+i,!l[4]&&S.av[1]===i,n]),...Looks.rows[4][2].slice(1).map((n,i)=>['l4,'+(i+1),l[4]===i+1,n[t]])]);
const arms=(l,t)=>{const now=l[6]||(S.av[4]?1:4);return row(Looks.rows[6][t],Looks.rows[6][2].map((n,i)=>['l6,'+i,now===i,n[t]]).slice(1))};
const val=n=>n<5?S.av[n]:S.ex[n-5];
const pick=(id,name,items,now,swatch)=>'<div class="row"><span class="lab">'+name+'</span>'+items.map((c,i)=>swatch?'<button class="sw" style="background:'+c+'" data-o="'+id+','+i+'" aria-label="'+name+' '+(i+1)+'" aria-pressed="'+(now===i)+'"></button>':'<button data-o="'+id+','+i+'" aria-pressed="'+(now===i)+'">'+c+'</button>').join('')+'</div>';
function html(hasFace){
 const L=words(),l=look.get(),t=S.lang==='es'?1:0;
 const old=(k,n,items,sw)=>pick(n,L[k],items,val(n),sw),more=i=>{const r=Looks.rows[i];return pick('l'+i,r[t],r[2].map(x=>x[t]),l[i])};
 const sheets=[
  hasFace?'<p class="sub">'+tr('Your photo decides the face and hair. Remove it to choose them here.','Tu foto decide la cara y el pelo. Quítala para elegirlos aquí.')+'</p>':old('skin',0,colours.skin,1)+old('eyes',5,L.ey)+old('mouth',6,L.mo)+more(0)+more(1)+more(3),
  hasFace?'':hair(L.hs,l,t)+old('hcol',2,colours.hcol,1)+more(5),
  old('jersey',3,colours.jersey,1)+more(7)+more(2)+arms(l,t)+(hasFace?'':old('extra',7,L.ex))
 ];
 if(hasFace&&tab===1)tab=2;
 return '<div class="subs51 sheets51" role="group">'+[tr('Face','Cara'),tr('Hair','Pelo'),tr('Body and kit','Cuerpo y ropa')].map((n,i)=>hasFace&&i===1?'':'<button type="button" data-sheet="'+i+'" class="'+(tab===i?'on':'')+'" aria-pressed="'+(tab===i)+'">'+n+'</button>').join('')+'</div>'+sheets[tab];
}
/** a tapped button → '' nothing, 'draw' lists only, 'dress' the player changed too */
function tap(b){
 if(b.dataset.sheet){tab=+b.dataset.sheet;return 'draw'}
 if(!b.dataset.o)return '';
 const [n,i]=b.dataset.o.split(',');
 if(n[0]==='l')look.set(+n.slice(1),+i);
 else if(+n<5){S.av[+n]=+i;if(+n===1)look.set(4,0);if(+n===4)look.set(6,0)}
 else S.ex[+n-5]=+i;
 return 'dress';
}
function surprise(){
 const p=Looks.of(Math.floor(Math.random()*1e9),Math.floor(Math.random()*6),S.av[5]);
 S.av=p.av;S.ex=p.ex;p.look.forEach((v,i)=>look.set(i,v));
}
return {html,tap,surprise,get tab(){return tab}};
};
