module.exports = function createMotion({C,world,findTarget,art,pencil}) {
  const {fieldY,box}=art;
  const T=art.theme.colors;
  const shift=u=>C.visual.v17Units?world.offsetX(u):0;
  // 负时间为命中前，冷却重置即命中。整数部分 1 至 4 表示蓄力、挥击、停顿、收势。
  const swings={
    allrounder:{wind:0.14,strike:0.08,hold:0.04,recover:0.18},
    guard:{wind:0.18,strike:0.07,hold:0.05,recover:0.22},
    soldier:{wind:0.07,strike:0.06,hold:0.02,recover:0.12}
  };
  function swingPhase(u) {
    const timing=swings[u.key];
    if (!timing || u.hp<=0 || !(u.attackCd>0) || !u.attackInterval) return 0;
    if (u.key==="guard" && (!u.chargeDone || (u.impact && world.state.time-u.impact.time<0.22))) return 0;
    const {wind,strike,hold,recover}=timing;
    const cd=u.attackCd, age=u.attackInterval-cd;
    if (age>=0 && age<hold) return 3+age/hold;
    if (age>=hold && age<hold+recover) return 4+1-((hold+recover-age)/recover)**2;
    if (cd>strike+wind || (u.moving && !findTarget(u))) return 0;
    if (cd<=strike) return 2+1-(cd/strike)**3;
    return 1+((strike+wind-cd)/wind)**2;
  }
  // 首次接敌立即命中，沿用实际命中时间，让受击闪白时也能看到这一击。
  function drawSwingTrail(c,u) {
    const point=u.strikePoint;
    if (!point) return;
    const leader=u.key==="allrounder", guard=u.key==="guard";
    const age=world.state.time-point.time;
    const duration=leader?0.17:guard?0.14:0.11;
    if (age<0 || age>=duration) return;
    if (guard && u.impact && u.impact.time===point.time) return;
    const t=age/duration;
    const preview=C.visual.v17Units;
    const dx=point.x-u.x-shift(u), dy=point.y-fieldY(u.y)-u.slide+(preview?0:18);
    const distance=Math.hypot(dx,dy);
    c.save();
    c.translate(point.x,point.y+(preview?18:0));
    c.rotate(Math.atan2(dy,dx));
    c.globalAlpha*=(1-t)**2;
    c.lineCap="round";
    const color=preview?(leader?T.milk:guard?T.chalk:T.sun):(leader?"#fff4ca":guard?"#fff":"#ffdbad");
    const reach=Math.max(0,distance-32)*(1-t);
    c.beginPath();
    c.moveTo(-8-reach,0);
    c.quadraticCurveTo(-8-reach*0.5,leader?-19:guard?0:10,-8,0);
    c.strokeStyle=color;
    c.lineWidth=guard?10:leader?6:4;
    c.stroke();
    const radius=(leader?23:guard?20:15)*(1+0.6*t);
    for (let i=0;i<5;i++) {
      c.rotate(2*Math.PI/5);
      c.beginPath();
      c.moveTo(6,0);
      c.lineTo(radius,0);
      c.stroke();
    }
    c.restore();
  }
  function aimAngle(u) {
    const point=u.strikePoint;
    if (!point) return 0;
    const dx=point.x-u.x-shift(u), dy=point.y-fieldY(u.y)-u.slide+(C.visual.v17Units?0:18);
    return Math.atan2(dy,dx);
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
          const ox=C.visual.v17Units?a.x-(heavy?0:33)+shift(u):a.x;
          const oy=C.visual.v17Units?a.y+(heavy?2:19)+u.dir*37:a.y;
          const x=a.tx-ox,y=a.ty-oy;
          const length=Math.hypot(x,y);
          const tip=length*Math.min(1,age/(duration*0.55)+0.22);
          const tail=Math.min(tip,Math.max(heavy?22:0,tip-(heavy?330:255)));
          c.save();
          c.globalAlpha*=1-age/duration;
          c.translate(ox,oy);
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
        c.strokeStyle=C.visual.v17Units?T.chalk:"white";
        c.lineWidth=12*(1-t*0.5);
        c.stroke();
        c.restore();
      }
    }
  }

  return {aimAngle,swingPhase,swingWind,swingArc,drawRoleEffects};
};
