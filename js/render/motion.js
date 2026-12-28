module.exports = function createMotion({world,findTarget,art,pencil}) {
  const {fieldY,box}=art;
  // 负时间为命中前，冷却重置即命中。整数部分 1 至 4 表示蓄力、挥击、停顿、收势。
  const swings={
    allrounder:{wind:0.14,strike:0.08,hold:0.04,recover:0.18},
    guard:{wind:0.18,strike:0.07,hold:0.05,recover:0.22},
    soldier:{wind:0.07,strike:0.06,hold:0.02,recover:0.12}
  };
  function swingPhase(u) {
    const timing=swings[u.key];
    if (!timing || u.hp<=0 || u.flash || !(u.attackCd>0) || !u.attackInterval) return 0;
    if (u.key==="guard" && (!u.chargeDone || (u.impact && world.state.time-u.impact.time<0.22))) return 0;
    const {wind,strike,hold,recover}=timing;
    const cd=u.attackCd, age=u.attackInterval-cd;
    if (age>=0 && age<hold) return 3+age/hold;
    if (age>=hold && age<hold+recover) return 4+1-((hold+recover-age)/recover)**2;
    if (cd>strike+wind || (u.moving && !findTarget(u))) return 0;
    if (cd<=strike) return 2+1-(cd/strike)**3;
    return 1+((strike+wind-cd)/wind)**2;
  }
  function drawSwingTrail(c,u) {
    const pose=swingPhase(u);
    if (pose<2 || pose>=4) return;
    const leader=u.key==="allrounder", guard=u.key==="guard";
    const strength=pose<3?pose-2:Math.max(0,1-(u.attackInterval-u.attackCd)/0.04);
    if (strength<(leader?0.55:guard?0.4:0.3) && pose<3) return;
    c.save();
    c.translate(u.x,fieldY(u.y)+u.slide);
    c.globalAlpha*=0.55*strength;
    c.lineCap="round";
    c.strokeStyle=leader?"#fff7df":guard?"#ffffff":"#ffdfbc";
    c.lineWidth=leader?3:guard?5:2;
    c.beginPath();
    if (guard) {
      c.moveTo(0,38*u.dir);
      c.lineTo(0,63*u.dir);
    } else if (leader) {
      c.arc(-19,-38,66,0.36,0.36+strength*55*Math.PI/180);
    } else {
      c.arc(8,-31,48,1.22-strength*40*Math.PI/180,1.22);
    }
    c.stroke();
    c.restore();
  }
  function swingWind(pose) {
    return pose<1?0:pose<2?pose-1:pose<3?3-pose:0;
  }
  function swingArc(pose) {
    return pose<2?0:pose<3?pose-2:pose<4?1:5-pose;
  }
  function drawRoleEffects(c) {
    for (const u of world.state.units) {
      if (swings[u.key]) drawSwingTrail(c,u);
      if (u.arrow) {
        const a=u.arrow, age=world.state.time-a.time;
        const heavy=u.towerShotUntil>world.state.time;
        const duration=heavy?0.24:0.18;
        if (age<duration) {
          const x=a.tx-a.x,y=a.ty-a.y;
          const length=Math.hypot(x,y);
          const tip=length*Math.min(1,age/(duration*0.55)+0.22);
          const tail=Math.min(tip,Math.max(heavy?22:0,tip-(heavy?330:255)));
          c.save();
          c.globalAlpha*=1-age/duration;
          c.translate(a.x,a.y);
          c.rotate(Math.atan2(y,x));
          box(c,tail,heavy?-3:-2,tip-tail,heavy?6:4,"white");
          pencil(c,tip,0,0,heavy?59:45);
          c.restore();
        }
      }
      if (u.impact && world.state.time-u.impact.time<0.22) {
        const a=u.impact, t=(world.state.time-a.time)/0.22;
        c.save();
        c.globalAlpha=1-t;
        c.beginPath();
        c.arc(a.x,a.y,34+82*t,u.dir>0?0:Math.PI,u.dir>0?Math.PI:Math.PI*2);
        c.strokeStyle="white";
        c.lineWidth=12*(1-t*0.5);
        c.stroke();
        c.restore();
      }
    }
  }

  return {swingPhase,swingWind,swingArc,drawRoleEffects};
};
