// 独立于对局的绘制时钟。击破停顿只冻结表现层，不扣掉任何模拟步长。
module.exports=function createFeedback({C,world,art,theme}){
  const {fieldY}=art;
  const {colors:T,random}=theme;
  const rng=random(710);
  const pool=Array.from({length:120},()=>({life:0}));
  const previous=[0,0];
  let round=null, cursor=0, shake=0, stoppedAt=null, displayTime=0, frame=-1;
  function emit(x,y,kind,n){
    for(let i=0;i<n;i++){
      const p=pool[cursor];
      cursor=(cursor+1)%pool.length;
      const a=rng()*Math.PI*2, speed=kind==="ring"?0:45+rng()*155;
      p.x=x;p.y=y;p.dx=Math.cos(a)*speed;p.dy=Math.sin(a)*speed-52;
      p.kind=kind;p.life=kind==="dust"?.3:.43;
      p.start=displayTime;
      p.color=kind==="dust"?T.dust:i%3===0?T.bell:i%3===1?T.chalk:T.rose;
    }
  }
  const dead=new WeakSet();
  function observe(){
    if (!C.visual.v17Fx) return;
    const s=world.state;
    if (s!==round){
      round=s;frame=-1;stoppedAt=null;shake=0;
      for(const p of pool)p.life=0;
      for(let i=0;i<2;i++)previous[i]=s.limit;
    }
    displayTime=s.time;
    for(let side=0;side<2;side++){
      const tower=s.towers[side];
      if(tower.hp<previous[side]){
        shake=s.time+.15;
        emit(tower.x,fieldY(tower.y)-56,"paper",tower.hp?9:40);
        emit(tower.x,fieldY(tower.y)-90,"ring",1);
        if(tower.hp<=0) stoppedAt=Date.now();
      }
      previous[side]=tower.hp;
    }
    const stamp=Math.floor(s.time*12);
    if(stamp===frame)return;
    frame=stamp;
    for(let i=0;i<s.units.length;i++){
      const u=s.units[i];
      if(u.hp>0 && u.moving && (i+stamp)%6===0)emit(u.x,fieldY(u.y)+u.slide+21,"dust",1);
      if (u.hp>0) dead.delete(u);
      else if (!dead.has(u)) {
        dead.add(u);
        emit(u.x,fieldY(u.y),"dust",4);
      }
    }
  }
  function begin(c){
    if(!C.visual.v17Fx)return;
    if(stoppedAt!==null) displayTime=round.time+Math.max(0,(Date.now()-stoppedAt-40)/1000);
    const power=Math.max(0,(shake-displayTime)/.15)*5;
    c.save();
    if(power>0){
      c.translate(540+power*Math.sin(displayTime*144),960+power*Math.cos(displayTime*110));
      c.scale(1.012,1.012);
      c.translate(-540,-960);
    }
  }
  function finish(c){
    if(!C.visual.v17Fx)return;
    for(const p of pool){
      if(!p.life)continue;
      const t=displayTime-p.start;
      if(t>=p.life){p.life=0;continue}
      c.globalAlpha=(1-t/p.life)*.8;
      if(p.kind==="ring"){
        c.beginPath();c.arc(p.x,p.y,27+t*324,0,Math.PI*2);
        c.lineWidth=7;c.strokeStyle=T.bell;c.stroke();
      }else{
        const x=p.x+t*p.dx,y=p.y+t*p.dy+230*t*t;
        c.fillStyle=p.color;
        c.fillRect(x,y,p.kind==="dust"?8:16,6);
      }
    }
    c.restore();
  }
  function frozen(){return C.visual.v17Fx && stoppedAt!==null && Date.now()-stoppedAt<40}
  return {observe,begin,finish,frozen};
};
