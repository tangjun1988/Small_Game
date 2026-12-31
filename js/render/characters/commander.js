module.exports = function createCommander({world,art,motion}) {
  const {ink,paper,box,dot,facet,gold}=art;
  const {aimAngle,swingPhase,swingWind,swingArc}=motion;
  // 班长的碎发、领口与挂绳共用静态顶点。动作不写回单位，避免影响出手时刻。
  const captainFringe=[-31,-47,-27,-62,-17,-63,-9,-74,-6,-66,10,-72,23,-66,31,-52,30,-27,22,-39,15,-48,19,-36,7,-42,2,-51,-7,-43,-16,-40,-12,-48,-25,-36,-29,-24];
  const captainPart=[-20,-57,-8,-60,0,-57,-11,-55,-23,-51];
  const captainCollar=[-19,-10,0,8,19,-10,7,1,0,13,-7,1];
  const silver="#c7d6e8", clipboardBrown="#8b4a2b", redPen="#dd3544";
  function whistleBeat(u) {
    const cycle=(world.state.time+(u.x||0)*0.007)%2.4;
    return u.hp<=0 || u.moving?0:Math.max(0,1-Math.abs(cycle-1.2)/0.28);
  }
  function drawWhistle(c,x,y,angle) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    box(c,-9,-5,15,9,silver,3,2);
    dot(c,5,0,7,silver,2);
    dot(c,5,0,2.5,ink);
    box(c,-6,-4,6,2,paper);
    c.restore();
  }
  function drawClipboard(c,mark,loose,tap=0) {
    box(c,-15,-20,30,40,clipboardBrown,4,3);
    box(c,-11,-16,22,31,paper,2);
    box(c,-7,-21+2*tap,14,7,silver,2,2);
    box(c,-8,-8,16,2,ink);
    box(c,-8,-2,11,2,ink);
    box(c,-8,5,14,2,silver);
    if (loose) return;
    c.save();
    c.translate(12-3*mark,-12+3*mark-2*tap);
    c.rotate(mark*0.55);
    box(c,-2,-7,4,20,redPen,2);
    box(c,-2,-6,4,4,paper);
    c.restore();
  }
  function drawCommander(c,u,look,color,step) {
    const down=u.hp<=0, skin=u.flash?paper:"#ffdaaa";
    const trim=u.side?"#bc481f":"#133f9d";
    const dir=u.dir || 1;
    const sink=down?Math.max(0,Math.min(1,(0.25-u.death)*12)):0;
    const hit=u.flash?Math.min(1,u.flash/0.12):0;
    const phase=(world.state.time+(u.x||0)*0.007)%2.4;
    const pose=swingPhase(u);
    const wind=swingWind(pose);
    const arc=swingArc(pose);
    const body=(arc-0.35*wind)*(u.moving?0.6:1);
    const aim=arc?aimAngle(u):0;
    const slap=arc;
    const beat=whistleBeat(u)*(1-slap-wind)*(1-hit);
    const mark=down || u.moving || hit || pose?0:Math.max(0,1-Math.abs(phase-0.48)/0.32);
    const sweep=u.moving?Math.sin(world.state.time*1.9+u.x)*3:0;
    const leg=down?0:step;

    // 白运动鞋先落脚。摔倒时收起一条腿，膝盖留在地面。
    for (let sign=-1;sign<=1;sign+=2) {
      const x=sign*15, floor=36+leg*sign-(sign<0?5*wind:0);
      if (down && sign<0) {
        box(c,-31,23,29,17,ink,8);
        box(c,-34,30,17,11,paper,5,3);
      } else {
        box(c,x-8,13,16,floor-5,ink,6);
        box(c,x-12,floor-8,24,13,paper,6,4);
        box(c,x-7,floor-5,11,3,trim);
      }
    }
    c.save();
    c.translate(body*dir*3+6*arc*Math.cos(aim),6*sink+2*hit+2*wind+7*arc*Math.sin(aim));
    c.rotate(dir*(0.12*arc-0.14*wind));
    box(c,-28,-17,56,49,color,10,5);
    box(c,-6,-12,12,34,paper,4);
    facet(c,paper,captainCollar);
    box(c,-24,23,48,6,trim,3);
    dot(c,14,6,6,gold,2);
    dot(c,14,6,2.8,redPen);
    box(c,22,-10,15,23,color,6,3);
    box(c,-39,-11,19,26,trim,5,3);
    box(c,-38,-6,17,4,gold,1);
    box(c,-38,2,17,4,gold,1);

    // 斜分短发和扫视的眼神，双手动作始终在发顶以下。
    const y=look.face;
    dot(c,0,y,look.head,skin,5);
    box(c,-32,-66,64,26,ink,13);
    facet(c,ink,captainFringe);
    facet(c,"#365074",captainPart);
    if (beat>0.72 || slap>0.56) {
      box(c,-16,y+4,10,4,ink,2);
      box(c,6,y+4,10,4,ink,2);
    } else {
      dot(c,-11+sweep,y+5,4,ink);
      dot(c,11+sweep,y+5,4,ink);
    }
    if (beat>0.7) dot(c,11,y+14,3,"#f49c7c");
    if (slap>0.56) dot(c,0,y+17,4,ink);

    if (down) {
      c.restore();
      const roll=1-u.death*4;
      box(c,-34,14,60,15,clipboardBrown,4,3);
      box(c,-30,16,52,9,paper,2);
      box(c,-9,14,5,14,silver);
      drawWhistle(c,6+18*roll,12+18*roll,roll*0.9);
      box(c,-45-10*roll,30,18,5,redPen,2,2);
      return;
    }
    // 身侧夹紧、受击横挡、接敌横拍；红笔随点名动作在纸上划动。
    c.save();
    c.translate(-53+hit*4+29*wind+(53+44*Math.cos(aim))*arc,
                3-beat*4-37*wind+(43*Math.sin(aim)-21)*arc);
    c.rotate(-0.08-0.96*wind+(aim+1.65)*arc+hit*0.98);
    drawClipboard(c,mark,false,pose>=3 && pose<4?1:0);
    dot(c,13,12,7,skin,3);
    c.restore();

    // 袖口和握哨的手分别沿弧线抬起。绳子的两端仍在领口。
    const wx=2+4*body+6*beat+step*0.45+hit*2;
    const wy=14-(14-y-8)*beat;
    const handX=33-13*beat, handY=13-step-32*beat;
    for (let sign=-1;sign<=1;sign+=2) {
      const dx=wx-sign*15;
      c.save();
      c.translate(sign*15,-5);
      c.rotate(Math.atan2(wy+5,dx));
      box(c,0,-1.5,Math.hypot(dx,wy+5),3,ink);
      c.restore();
    }
    c.save();
    c.translate(28,0);
    c.rotate(Math.atan2(handY,handX-28));
    box(c,-5,-7,Math.hypot(handX-28,handY)+6,14,color,6,3);
    c.restore();
    dot(c,handX,handY,7,skin,3);
    drawWhistle(c,wx,wy,step*0.06+hit*0.32);
    if (beat>0.73) {
      box(c,32,wy-6,20,4,paper,2);
      box(c,34,wy+3,12,4,paper,2);
    }
    c.restore();
  }

  return drawCommander;
};
