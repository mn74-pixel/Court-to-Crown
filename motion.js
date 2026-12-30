// Poses in metres in the player's local frame. All motion is a function of
// game time or distance travelled, never the number of frames rendered.
(function(root){
 const limit=x=>Math.min(1,Math.max(0,x));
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
 root.CourtMotion={jump,step,dribble};
})(globalThis);
