// Practice only. No career state, coins or sensor access.
(function(root){
class HandleGoal{
 constructor(mode){this.mode=mode;this.left=this.right=this.value=0;this.target=[0,10,6,6][mode];this.last=-Infinity;this.prev=null}
 get done(){return this.target>0&&this.value===this.target}
 step(t,data){
  if(this.done||!Number.isFinite(t)||t<=this.last)return;
  if(this.mode===3&&(data.cue==='signal'||t-this.last>3000)){this.value=0;this.prev=null}
  const side=data.side;
  if(!data.tracked||data.count!==1||!['left','right'].includes(side)||t-this.last<210)return;
  this.last=t;this[side]++;
  if(this.mode===1)this.value++;
  if(this.mode===2)this.value=Math.min(3,this.left)+Math.min(3,this.right);
  if(this.mode===3)this.value=this.prev===side?1:this.value+1;
  this.prev=side;
 }
}
root.HandleGoal=HandleGoal;
})(globalThis);
