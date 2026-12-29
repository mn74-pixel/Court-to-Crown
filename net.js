// Fixed-time cord solver, local to the basket. Twelve anchors stay pinned.
// Cache one second per active shot so slow motion and seeks sample the same net.
(function(root){
 const N=12,rows=6,rate=100,total=115;
 function weave(){
  const nodes=[],edges=[];
  for(let k=0;k<=rows;k++)for(let i=0;i<N;i++){
   const angle=(i+(k%2)/2)*Math.PI*2/N,depth=k/rows;
   const r=.233-.103*Math.sin(1.91*depth);
   nodes.push(Math.cos(angle)*r,-depth*BallSim.NET,Math.sin(angle)*r);
   const j=N*k+i;
   if(k<rows)for(const step of [0,k%2?1:-1])edges.push([j,N*(k+1)+(i+step+N)%N]);
   else edges.push([j,N*k+(i+1)%N]);
  }
  const rest=Float32Array.from(nodes),size=rest.length,cache=new WeakMap();
  const lengths=edges.map(([a,b])=>Math.hypot(...[0,1,2].map(k=>rest[3*b+k]-rest[3*a+k])));
  function create(){
   const data=new Float32Array((total+1)*size);data.set(rest);
   return {data,frame:0};
  }
  const ball={set(x,y,z){this.x=x;this.y=y-BallSim.RIM_Y;this.z=z;return this}};
  function advance(path,state,end){
   const {data}=state,rad=BallSim.BALL+.01;
   while(state.frame<end){
    const t=++state.frame,start=t*size;
    const prev=start-size,old=Math.max(0,prev-size);
    const sec=t/rate-.06;
    const u=path.through+sec/path.seconds;
    path.at(u,ball);
    // Transform the centre into the moving hoop's frame before solving cord contact.
    const a=root.Finish?.hinge(u,[path])||0;
    if(a){
     const c=Math.cos(a),s=Math.sin(a),z=ball.z+BallSim.RING;
     ball.z=c*z-s*ball.y-BallSim.RING;ball.y=c*ball.y+s*z;
    }
    for(let i=0;i<3*N;i++)data[start+i]=rest[i];
    for(let i=3*N;i<size;i++){
     const x=data[prev+i],v=x-data[old+i];
     data[start+i]=x+v*.897+(rest[i]-x)*.021;
    }
    for(let step=0;step<3;step++){
     for(let j=0;j<edges.length;j++){
      const a=edges[j][0]*3+start,b=edges[j][1]*3+start;
      const x=data[b]-data[a],y=data[b+1]-data[a+1],z=data[b+2]-data[a+2];
      const len=Math.sqrt(x*x+y*y+z*z);
      if(len<=lengths[j])continue;
      const pinned=a<start+3*N;
      const k=(1-lengths[j]/len)*(pinned?.81:.405);
      if(!pinned){data[a]+=x*k;data[a+1]+=y*k;data[a+2]+=z*k}
      data[b]-=x*k;data[b+1]-=y*k;data[b+2]-=z*k;
     }
     if(ball.y<-.7||ball.y>.14)continue;
     for(let i=3*N;i<size;i+=3){
      const a=start+i,x=data[a]-ball.x,y=data[a+1]-ball.y,z=data[a+2]-ball.z;
      const d=Math.sqrt(x*x+y*y+z*z);
      if(d<rad+.026){
       // The leather pulls the cords on its way down.
       const grip=Math.min(1,(rad+.026-d)/.026);
       if(step===0)data[a+1]-=.0032*grip;
       const k=Math.max(0,rad/Math.max(.0001,d)-1);
       data[a]+=x*k;data[a+1]+=y*k;data[a+2]+=z*k;
      }
     }
    }
   }
  }
  function deform(path,u,out){
   if(path.through==null)return;
   const q=((u-path.through)*path.seconds+.06)*rate;
   if(q<0||q>=total)return;
   let state=cache.get(path);
   if(!state){state=create();cache.set(path,state)}
   const frame=Math.floor(q),blend=q-frame;
   advance(path,state,frame+1);
   const w=Math.min(1,(total-q)/20);
   for(let i=3*N;i<size;i++){
    const a=frame*size+i,d=state.data;
    out[i]+=(d[a]+(d[a+size]-d[a])*blend-rest[i])*w;
   }
  }
  return {rest,edges,deform};
 }
 root.CourtNet={weave};
})(globalThis);
