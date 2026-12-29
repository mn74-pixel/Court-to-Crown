// The time switch: today by default, remembered, hidden where a court has one look, hint shown once.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(require.resolve('../era.js'),'utf8');
function start(saved={},blocked=false,travels=true){
 const made=[],calls=[],el=()=>({hidden:false,innerHTML:'',attr:{},lastElementChild:{textContent:''},classes:new Set(),
  setAttribute(k,v){this.attr[k]=v},append(...a){made.push(...a)},addEventListener(){},blur(){},
  get classList(){return {add:c=>this.classes.add(c),remove:c=>this.classes.delete(c)}}});
 const stage=el(),window={};
 const store={getItem:k=>{if(blocked)throw Error('blocked');return saved[k]??null},setItem:(k,v)=>{if(blocked)throw Error('blocked');saved[k]=v}};
 const World={travels,era:on=>calls.push(on)};
 vm.runInNewContext(src,{window,document:{createElement:el},CourtStore:store,World});
 const ui=window.CourtEra({tr:en=>en,button:(k,v,c)=>'<button data-do="'+k+'" class="'+c+'">'+v+'</button>',stage,calm:()=>false});
 return {ui,calls,saved,stage,World,chip:made[0],hint:made[1]};
}
assert.deepEqual(start().calls,[false]);let g=start({'ghostcourt.era':'far'});
assert.deepEqual(g.calls,[true]);assert(g.chip.hidden&&g.hint.hidden);
g.ui.sync(true);assert(!g.chip.hidden&&!g.hint.hidden);assert.equal(g.chip.lastElementChild.textContent,2126);
g.hint.onclick({target:{closest:()=>true}});assert(g.hint.hidden);assert.equal(g.saved['ghostcourt.eraHint'],'seen');
g.chip.onclick({detail:0});assert.deepEqual(g.calls,[true,false]);assert.equal(g.saved['ghostcourt.era'],'now');assert.equal(g.chip.lastElementChild.textContent,'Today');
assert.match(g.ui.row(),/aria-pressed="true" data-do="era-now" class="on"/);
g.ui.sync(false);assert(g.chip.hidden);
g=start(g.saved);assert.deepEqual(g.calls,[false]);g.ui.sync(true);assert(g.hint.hidden,'hint comes only once');
g=start({},false,false);g.ui.sync(true);assert(g.chip.hidden&&g.hint.hidden,'no switch on practice courts');
g=start({},true);g.ui.choose(true);assert.deepEqual(g.calls,[false,true],'works when storage is blocked');
// Everything the page loads is there, once, and the renderer comes after its parts.
const page=fs.readFileSync(require.resolve('../index.html'),'utf8'),order=['ball','arena','lens','scenery','body','world','matchui','season'].map(n=>page.indexOf('src="'+n+'.js?v='));
assert(order.every((n,i)=>n>0&&(!i||n>order[i-1])));assert(!page.includes('src="future.js'));
console.log('Time switch OK');
