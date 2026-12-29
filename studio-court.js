// The same timeline renders outgoing passes, incoming passes, challenges and TV.
window.StudioCourt=({$,tr,esc,book,b,page,bind,note,resize,lost,S,complete,home})=>{
 const P=Playbook,d=book.data;
 let input;
 function run(tape,mode,entry,exporting=false,seriesScore){
  if(lost())return note(tr('Graphics unavailable','Gráficos no disponibles'));
  Beat.wake();
  const tv=mode==='tv',guard=mode==='guard',relay=mode==='relay',film=StudioFilm({$,tr});
  const header=tv?'CROWN TV':guard?'BREAK MY GHOST':relay?'PASS IT ON':mode==='king'?'KING':tape.title;
  const cuts=entry?.cuts;
  let beatTime=0,nextBeat=0;
  let clip=0,g=cuts?book.cut(entry,0):new P.Possession(tape);
  let split=0;
  if(relay&&tape.log.length){
   const start=tape.log.at(-1)[0],incoming=new P.Possession(tape).advance(start);
   split=start+Math.round(incoming.lastPass.duration*50);
  }
  let waiting=false,paused=false,hold=0,ended=false,defense=null,slow=false,fr=0,showTime=tv?.95:0;
  let opacity=0,lastText='',vw=0,vh=0,armed=0;
  const commands=guard?['L','block','R']:['L','fake','R','pick','pass','shot','lob'];
  const labels={L:'←',R:'→',fake:tr('Fake','Finta'),pick:tr('Screen','Bloqueo'),pass:relay?tr('Pass it on','Pásala'):tr('Pass','Pase'),shot:tr('Shoot','Tirar'),lob:'Alley-oop',block:tr('Block','Tapón')};
  const command=k=>b('move'+k,labels[k],['shot','block'].includes(k)?'gold':k==='pass'?'mint':'');
  page(header,'<div id="view43"><canvas id="pic43" width="540" height="738"></canvas>'+
   '<button data-lab="pause" id="pause43" '+(tv?'hidden':'')+'>Ⅱ</button><div id="freeze43" hidden></div></div>'+
   (tv?'<small>'+tr(exporting?'Recording · keep this screen open':'Slow motion replay',exporting?'Grabando · mantén esta pantalla abierta':'Repetición a cámara lenta')+'</small>':
   '<div class="s43read"><strong id="feedback43"></strong><small id="score43"></small></div>'+
   (guard?'':'<div id="bar43"><i></i><b></b></div>')+
   '<div id="pad43">'+commands.map(command).join('')+'</div>'),true);
  const cv=$('pic43'),c=cv.getContext('2d',{alpha:false}),hint=$('feedback43'),bar=$('bar43'),panel=$('freeze43');
  const flash=(text,action,label)=>{
   panel.hidden=!text;
   panel.innerHTML=text?'<strong>'+esc(text)+'</strong>'+b(action,label,'mint'):'';
  };
  function setup(){
   g.defending=guard;
   if(seriesScore){
    g.score=seriesScore.slice();if(guard)g.score.reverse();
    if(!guard)g.players[3].av=[3,1,1,0,1,23];
    else g.players[3].av=S.av.slice(0,6);
   }
   const design=g.tape.court;
   const stage=[0,0,0,0,1,Math.min(3,2+g.tape.gear[1]),4][design[0]];
   World.venue(stage,S.lang,g.tape.title,false,-1,[...design,...g.tape.gear]);
   Beat.scene(stage,false);
   // The first passer sets the team kit. Keep all six jersey numbers and
   // faces, but never put the ball handler and marker in the same colors.
   const kit=g.players[0].av[3],other=[1,0,1,1,2,3][kit];
   g.players.forEach(({av},i)=>{const a=av.slice();a[3]=i<3?kit:other;g.players[i].av=a});
   World.lineup(S.av,0,g);
   const gl=$('gl');vw=540;vh=738;
   if(gl.width!==vw||gl.height!==vh)World.size(vw,vh,1);
   if(guard)g.mine=g.shooter+3;
  }
  setup();
  if(exporting&&!film.start()){
   exporting=false;note(tr('Video unsupported. Playing the replay.','Vídeo no compatible. Mostrando repetición.'));
  }
  function clean(){
   input=null;film.stop();World.bench();resize();
  }
  const pause=()=>{
   if(waiting||tv||ended||defense)return;
   paused=!paused;
   flash(paused?tr('Time out','Pausa'):'','pause',tr('Resume','Seguir'));
  };
  const submit=k=>{
   if(k==='pause')return pause();
   if(k==='catch43'&&waiting){waiting=false;split=0;flash('');return}
   if(paused||ended||waiting||tv||defense||split||g.done||relay&&k==='lob')return;
   if(guard){
    const win=P.defense(tape,g.tick,k);
    defense={tick:g.tick,k,win};
    if(k==='block')g.jump=g.posTime;
    else g.cover=k==='L'?-1:1;
    hold=win?.38:.62;
    hint.textContent=win?tr('Stopped!','¡Defendido!'):tr('Beaten','Superado');
   }else if(g.push(k)){
    if(k==='pass'&&!relay)P.addCPU(tape);
    if(!['pass','lob'].includes(k))book.learn(k);
    if(k==='pass'&&relay)armed=g.tick+Math.round(g.lastPass.duration*50);
    controls();
   }
  };
  input=submit;
  function controls(){
   if(tv)return;
   const read=guard?(g.phase==='drive'?labels[g.drive===1?'R':'L']:g.phase==='air'||g.lastPass?.lob?labels.block:g.phase==='fake'?labels.fake:tr('Read the move','Lee el gesto')):
    split?tr('Incoming…','Recibiendo…'):g.phase==='pass'?labels.pass:g.phase==='air'?(g.flight.scored?'+'+g.flight.points:'…'):
    g.stuffed&&g.phase==='drive'?tr('King closed the lane','King cierra el paso'):g.phase==='drive'?tr('Drive','Entrada'):g.phase==='fake'?labels.fake:g.phase==='pick'?labels.pick:
    tr('Shoot on gold','Tira en dorado');
   $('score43').textContent=(guard&&seriesScore?g.score.slice().reverse():g.score).join(' : ')+'   /   '+g.sc.toFixed(1)+' s';
   if(!defense&&lastText!==read){hint.textContent=read;lastText=read}
   if(bar){
    bar.style.setProperty('--shot',g.needle*100+'%');bar.style.setProperty('--width',g.window*200+'%');
    bar.style.opacity=g.phase==='live'?1:.27;
   }
   for(const node of $('pad43').children){
    const k=node.dataset.lab.slice(4);
    node.disabled=!!(relay&&k==='lob'||paused||waiting||split||defense||g.done||!guard&&!g.legal(k));
    if(k==='lob'||k==='pick')node.hidden=k==='lob'?!g.picked||relay:g.picked&&!relay;
    if(k==='pass'&&g.shooter===2)node.textContent=tr('Last pass','Último pase');
    if(k==='shot')node.textContent=g.drive&&g.open?tr('Finish','Finaliza'):labels.shot;
   }
  }
  function done(){
   if(ended)return;
   ended=true;
   if(exporting){
    film.stop(blob=>complete({mode,tape,entry,blob,exporting:true}));return;
   }
   complete({mode,g,tape,entry,defense:guard?(defense||{win:false,tick:g.tick,k:'wait'}):null,pass:!!armed});
  }
  function frame(dt){
   if(ended||lost())return;
   if(paused||waiting)return;
   if(g.done||defense){
    hold-=dt;
    if(hold<=0){
     if(cuts&&clip+1<cuts.length){g=book.cut(entry,++clip);fr=0;setup()}
     else return done();
    }
   }
   if(showTime>0)showTime-=dt;
   else if(!g.done){
    slow=tv&&g.phase==='air'&&g.time>.24&&g.time<1.46;
    fr+=dt*(slow?50:100);
    let time=Math.floor(fr);
    if(cuts&&!g.flight&&time>=78){g.advance(78);g.launch()}
    if(split)time=Math.min(time,split);
    if(armed)time=Math.min(time,armed);
    g.advance(time);
    if(guard)g.mine=g.shooter+3;
    if(g.done&&!defense)hold=tv?.9:.2;
    if(g.flight?.scored&&!g.cheered){g.cheered=true;Beat.hit('swish',g.flight.clean);Beat.crowd(4,true)}
    if(split&&g.tick===split){
     fr=split;waiting=true;
     flash(tr('Your ball','Tu balón'),'catch43',tr('Catch','Recibir'));
    }
   }
   const gl=$('gl');
   if(gl.width!==vw||gl.height!==vh)World.size(vw,vh,1);
   beatTime+=dt*1000;
   while(nextBeat*Beat.STEP<beatTime+60){
    Beat.step(nextBeat,nextBeat*Beat.STEP/1000-beatTime/1000,g.tape.gear[2],[2,2,1,1,0],false);nextBeat++;
   }
   World.halfCourt(g,dt*(slow?.5:1),g.phase==='air',null);
   const title=entry?'GAME '+(entry.round+1):tape.title;
   const by=entry?'#'+entry.who.av[5]+'   '+entry.who.n:tape.team.map(s=>s.n+' #'+s.av[5]).join('   /   ');
   if(tv){
    if(cv.height!==960)cv.height=960;
    const final=g.done&&(!cuts||clip===cuts.length-1);
    const picture=film.draw(g,title,by,(final&&entry?entry.score:g.score).join(' : '),slow,final);
    c.drawImage(picture,0,0);
   }else{
    c.drawImage(gl,0,0,540,738);
    if(armed||split){
     const u=g.time/g.lastPass?.duration;
     opacity=Number.isFinite(u)?Math.max(0,1-Math.abs(.5-u)*6):0;
     if(opacity>0&&g.phase==='pass'){
      c.fillStyle='rgba(37,225,199,'+(.35*opacity)+')';c.fillRect(0,0,540,738);
     }
    }
    const label=guard?tr('DEFENSE','DEFENSA'):g.tape.team[g.shooter]?.n||tr('Team','Equipo');
    c.fillStyle='#081221df';c.fillRect(15,16,254,54);
    c.fillStyle='#76ffe1';c.font='400 31px Anton,sans-serif';c.fillText(label.toUpperCase(),31,55,222);
    controls();
   }
   if(armed&&g.tick>=armed)return done();
  }
  controls();bind(clean,frame);
 }
 return {run,move:k=>input?.(k)};
};
