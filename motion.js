// Poses in metres in the player's local frame. All motion is a function of
// game time or distance travelled, never the number of frames rendered.
(function(root){
 const limit=x=>Math.min(1,Math.max(0,x));
 // Blender bake: CMU 08_01, 09_01, 06_02 + Court controls
 const clips={"walk":[[0,80,-142,-40,20],[0,187,-135,-91,19],[0,287,-124,-136,17],[0,361,-110,-176,14],[0,393,-99,-206,11],[0,387,-93,-222,10],[0,350,-91,-235,7],[0,307,-100,-230,6],[0,256,-115,-209,7],[0,203,-129,-182,9],[0,150,-143,-146,12],[0,99,-155,-98,14],[0,62,-161,-58,15],[0,12,-162,3,16],[0,-37,-153,67,16],[0,-87,-135,130,17],[0,-135,-107,191,21],[0,-185,-78,240,24],[0,-233,-43,279,27],[0,-283,-11,306,29],[0,-327,12,317,32],[0,-363,22,313,30],[17,-396,25,299,28],[42,-399,15,274,27],[75,-381,-3,251,28],[104,-346,-30,224,27],[119,-296,-61,191,22],[117,-234,-91,148,18],[106,-183,-111,112,15],[81,-113,-129,60,11],[44,-27,-142,9,11],[8,53,-144,-49,5]],"run":[[216,-76,-37,-8,29],[163,-16,-33,-17,26],[128,31,-30,-26,22],[80,99,-28,-36,14],[43,176,-25,-34,13],[17,235,-25,-25,13],[5,254,-27,-14,16],[0,251,-29,4,17],[0,221,-30,27,17],[0,178,-28,46,18],[0,103,-19,81,21],[0,34,-8,124,28],[0,-39,8,161,31],[0,-89,18,178,33],[0,-159,36,196,37],[6,-224,54,205,41],[31,-278,68,205,39],[47,-308,77,203,38],[72,-352,87,195,35],[103,-395,92,188,32],[126,-423,91,181,31],[166,-463,88,171,28],[208,-488,77,160,24],[252,-492,64,149,23],[280,-483,54,141,20],[322,-455,36,126,14],[353,-408,15,110,12],[364,-369,1,103,13],[362,-298,-19,92,19],[350,-241,-34,70,18],[322,-188,-41,49,17],[296,-149,-44,43,20]],"finish":[[0,0,0,0,0],[5,10,3,-8,0],[17,33,10,-28,0],[33,62,21,-53,0],[46,89,33,-76,0],[54,104,46,-89,0],[53,99,58,-83,5],[42,74,68,-49,28],[28,38,75,0,63],[13,-1,81,54,105],[2,-33,84,99,146],[0,-49,85,127,180],[0,-57,82,143,204],[0,-61,76,153,218],[0,-64,66,158,226],[0,-65,54,160,229],[0,-65,40,160,230],[0,-59,24,154,223],[0,-42,7,139,204],[0,-19,-7,117,177],[0,8,-19,93,145],[0,36,-25,68,111],[3,62,-24,46,79],[17,83,-19,28,51],[36,100,-13,15,28],[55,112,-6,6,12],[69,119,-1,1,2],[71,119,0,0,0],[61,101,0,0,0],[43,71,0,0,0],[23,38,0,0,0],[7,11,0,0,0],[0,0,0,0,0]],"cut":[[0,0,0,0,0],[1,1,-3,-6,1],[4,3,-10,-20,2],[9,6,-21,-41,5],[15,11,-34,-65,7],[22,16,-48,-89,10],[29,22,-63,-110,13],[36,28,-78,-124,16],[42,35,-90,-130,18],[48,42,-100,-129,19],[52,48,-107,-127,20],[56,54,-113,-122,21],[59,59,-116,-115,21],[61,64,-118,-105,22],[63,67,-120,-92,24],[64,69,-120,-75,26],[64,70,-120,-55,30],[63,70,-113,-31,36],[60,70,-93,-4,43],[55,69,-66,24,51],[49,68,-35,50,60],[42,66,-4,74,67],[34,64,23,93,74],[27,60,43,105,78],[21,55,50,110,80],[16,48,48,105,77],[11,40,42,93,67],[7,31,34,75,55],[5,22,25,55,40],[2,13,16,35,25],[1,6,8,17,13],[0,2,2,5,3],[0,0,0,0,0]],"guard":[[0,0,0,0,0],[1,0,-1,2,1],[3,1,-4,9,2],[7,2,-9,18,5],[12,4,-15,30,8],[17,6,-21,43,12],[22,8,-28,56,16],[27,11,-34,69,21],[32,15,-40,80,25],[36,19,-45,89,29],[39,23,-48,96,33],[41,27,-51,102,36],[43,31,-53,105,39],[44,35,-54,108,42],[45,38,-55,109,43],[45,39,-55,110,45],[45,40,-55,110,45],[44,40,-54,109,44],[42,38,-52,105,43],[38,36,-49,100,40],[34,34,-44,93,37],[29,31,-39,84,33],[24,27,-34,75,29],[19,24,-28,65,24],[14,20,-23,55,20],[10,16,-18,45,16],[7,13,-14,35,12],[5,9,-10,26,9],[3,6,-6,17,6],[1,4,-4,10,3],[1,2,-2,5,2],[0,0,0,1,0],[0,0,0,0,0]],"shot":[[0,0,0,0,0],[0,-2,2,5,2],[0,-7,8,17,7],[0,-14,16,34,15],[0,-22,24,51,24],[0,-29,31,66,33],[0,-34,35,74,42],[0,-36,35,75,49],[0,-38,34,74,55],[0,-39,33,73,59],[0,-40,32,71,62],[0,-40,30,69,64],[0,-40,29,67,65],[0,-40,28,65,65],[0,-40,27,63,63],[0,-39,26,62,59],[0,-37,26,60,53],[0,-34,25,59,45],[0,-28,23,57,37],[0,-20,21,55,30],[1,-8,17,53,22],[7,7,13,50,16],[14,23,9,47,10],[22,38,5,43,5],[29,51,2,39,2],[33,59,0,33,0],[34,59,0,28,0],[30,53,0,21,0],[23,41,0,15,0],[15,27,0,9,0],[8,14,0,4,0],[2,4,0,1,0],[0,0,0,0,0]],"bounce":[[-83],[-83],[-82],[-81],[-76],[-71],[-66],[-57],[-50],[-42],[-37],[-31],[-26],[-21],[-14],[-7],[1],[5],[9],[10],[7],[-3],[-13],[-25],[-40],[-50],[-62],[-69],[-75],[-80],[-82],[-83]]};
 function sample(name,u,j,loop=false){
  const rows=clips[name],n=rows.length,x=loop?(u-Math.floor(u))*n:limit(u)*(n-1),i=Math.floor(x);
  const a=rows[i][j],b=rows[loop?(i+1)%n:Math.min(n-1,i+1)][j];
  return (a+(b-a)*(x-i))*.001;
 }
 function jump(seconds){
  const t=Math.max(0,seconds-.032);
  const height=Math.max(0,t*(2.57-4.905*t));
  const landing=limit((t-2*2.57/9.81)/.32);
  return {height,bend:.155*Math.sin(Math.PI*landing)**2};
 }
 function step(angle,speed,heading,side){
  const phase=angle+(side<0?Math.PI:0);
  const lift=Math.max(0,Math.cos(phase)),forward=speed*Math.sin(phase);
  const lateral=Math.sin(heading),longitudinal=Math.cos(heading);
  // Flatten velocity through the planted half of the stride.
  const stride=forward*(.315-.044*Math.cos(phase)**2);
  const recovery=1-.29*Math.sin(phase);
  // A short shuffle stays wide. The trailing foot lifts instead of crossing.
  return [side*(.205+.042*lateral*lateral)+stride*lateral*.44,
   speed*lift*lift*recovery*(.085+.083*Math.abs(longitudinal)),
   .064*side+stride*longitudinal];
 }
 function dribble(p){
  // Floor impact at phase 0. A slower rebound and a shorter push down,
  // with the hand transferring energy at the top of each cycle.
  const peak=1/1.76,q=p<peak?p/peak:(1-p)/(1-peak);
  return q*(2-q);
 }
 // Filter velocity in world space so a turn through pi never reverses the knees.
 function gait(state,o,t){
  const dt=t-state.time,pace=Math.hypot(o.vx,o.vz);
  if(!Number.isFinite(dt)||dt<0||dt>.2||Math.hypot(o.x-state.x,o.z-state.z)>1.65){
   Object.assign(state,{time:t,x:o.x,z:o.z,vx:o.vx,vz:o.vz,phase:o.i*2.4,pose:null,brake:0});
  }else if(dt>0){
   const distance=Math.hypot(o.x-state.x,o.z-state.z);
   const k=-Math.expm1(-dt*15),load=limit((Math.hypot(state.vx,state.vz)-pace)/2.4);
   state.brake+=(load-state.brake)*k;
   state.vx+=(o.vx-state.vx)*k;state.vz+=(o.vz-state.vz)*k;
   state.phase+=distance*(5.6-2.65*limit(pace/4.7))*(o.leap>.032&&o.leap<.556?.15:1);
   state.time=t;state.x=o.x;state.z=o.z;
  }
  const speed=Math.hypot(state.vx,state.vz);
  state.head=Math.atan2(state.vx,state.vz)-o.a;
  state.run=limit(speed/4.55);
  state.bank=limit(.5+((o.vx-state.vx)*Math.cos(o.a)-(o.vz-state.vz)*Math.sin(o.a))*.12)-.5;
  return state
 }
 function flow(state,pose,t,hand,active){
  const last=state.pose,dt=t-state.at;
  if(last&&dt>=0&&dt<.2){
   const blend=(a,b,k)=>a+(b-a)*k;
   const body=-Math.expm1(-dt*22),arm=-Math.expm1(-dt*27);
   for(const k of ['c','l','roll','tw','turn','nod'])pose[k]=blend(last[k]||0,pose[k]||0,body);
   for(const k of ['hL','hR','fL','fR']){
    const foot=k[0]==='f',weight=foot?-Math.expm1(-dt*41):active&&hand===k?-Math.expm1(-dt*60):arm;
    const a=last[k],b=pose[k];
    pose[k]=[blend(a[0],b[0],weight),foot?b[1]:blend(a[1],b[1],weight),blend(a[2],b[2],weight)];
   }
  }
  state.pose=pose;state.at=t;return pose
 }
 // Directional retargeting. The existing IK pass keeps the hands on the ball.
 function stride(p,track,guard){
  const {run,head,phase}=track,dir=Math.cos(head),side=Math.sin(head);
  const sprint=limit((run-.32)/.56),weight=limit(run*2.7),ahead=Math.max(0,dir);
  for(const sign of [1,-1]){
   const u=phase/(2*Math.PI)+(sign<0?.5:0);
   const get=j=>sample('walk',u,j,true)*(1-sprint)+sample('run',u,j,true)*sprint;
   const foot=sign>0?p.fL:p.fR,hand=sign>0?p.hL:p.hR;
   const travel=get(1)*(.46+.36*run)*weight;
   foot[2]+=(sign*.064+travel*dir-foot[2])*.78;
   foot[0]+=side*(travel*.39-.14*run*Math.sin(u*2*Math.PI))*.7;
   foot[1]+=(Math.max(0,get(0)-.014)*weight*.69-foot[1])*(.72*Math.abs(dir));
   if(!guard){
    hand[2]+=(.225+get(3)*.84-hand[2])*.83*weight*ahead;
    hand[1]+=(1.03+.16*sprint+get(2)*.79-hand[1])*.82*weight*ahead;
    hand[0]-=sign*.083*weight*ahead;
   }
   if(sign===1)p.tw+=(get(4)*3.1-p.tw)*.46*weight*ahead;
  }
 }
 function accent(p,name,u,sign=1,weight=1){
  const value=j=>weight*sample(name,u,j);
  p.c+=value(0);p.l+=value(1);
  p.roll=(p.roll||0)+sign*value(2);p.tw=(p.tw||0)+sign*value(3);
  const key=sign>0?'fR':'fL',f=p[key];
  p[key]=[f[0],f[1]+value(4),f[2]-value(4)*.68];
 }
 function bounce(ph){return (sample('bounce',ph,0,true)+.034)*1.3}
 root.CourtMotion={stride,accent,bounce,jump,step,dribble,gait,flow};
})(globalThis);
