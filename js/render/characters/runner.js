module.exports = function createRunner({world,art,motion}) {
  const {ink,paper,box,dot,facet}=art;
  const {aimAngle,swingPhase,swingWind,swingArc}=motion;
  const canvasBag="#ff9a62", capSky="#bfe0ff";
  const runnerSideHair=[-27,-26,-31,-8,-36,4,-27,1,-30,9,-20,3,-21,-9,-17,-22];
  const runnerFringe=[-25,-28,-25,-10,-17,-21,-13,-16,-9,-24,3,-19,1,-25,16,-20,23,-12,26,-28];
  const runnerNeck=[-14,0,0,17,14,0,5,4,0,9,-6,4];
  const runnerBill=[19,-8,41,-10,46,-6,41,-1,19,1];
  const runnerBillFill=[21,-5,40,-7,42,-5,39,-4,21,-2];
  function drawRunner(c,u,look,color,step) {
    const now=world.state.time,down=u.hp<=0, moving=u.moving && !down;
    const skin=u.flash?paper:"#ffdaaa", trim=u.side?"#bc481f":"#133f9d";
    const swing=down?0:step/9;
    const pose=swingPhase(u);
    const wind=swingWind(pose);
    const arc=swingArc(pose);
    const body=(arc-0.35*wind)*(u.moving?0.6:1);
    const aim=arc?aimAngle(u):0;
    const cycle=(now+(u.x||0)*0.009)%2.2;
    const idle=!moving && !down && !pose && !u.flash;
    const tug=idle?Math.max(0,1-Math.abs(cycle-1.45)/0.22):0;
    const glance=idle?Math.sin(cycle*2.86)*3:0;
    const hit=!down && u.flash?Math.min(1,u.flash/0.12):0;
    const fall=down?Math.min(1,Math.max(0,1-u.death*4)):0;
    const sit=Math.min(1,fall*4);
    const cover=Math.max(0,Math.min(1,(fall-0.1)*3));
    const lean=moving?1:0;
    const bounce=moving?Math.abs(swing)*2:idle?1-Math.cos(cycle*5.71):0;
    const push=arc*(1-hit);

    // 脚尖先落，白袜随裤腿交替上提。倒下后小腿向前伸出。
    for (let sign=-1;sign<=1;sign+=2) {
      const x=sign*(15+sit*8)+swing*sign*4;
      const floor=36+(down?0:step*sign)+(sign>0?3*body*(u.dir||1):0)+hit*sign*3+sit*5;
      const foot=floor-8;
      box(c,x-7,13,14,foot-4,ink,6);
      box(c,x-5,foot-6,10,10,paper,3);
      c.save();
      c.translate(x,foot+6);
      c.rotate(-sign*(0.09+0.3*sit)+swing*0.21);
      box(c,-12,-6,24,13,paper,6,4);
      box(c,-6,-4,10,4,canvasBag,2);
      c.restore();
    }
    c.save();
    c.translate(-5*lean+7*body*Math.cos(aim),6*sit+hit*2-bounce+6*body*Math.sin(aim));
    c.rotate(-0.16*lean-0.13*push);
    box(c,-20,-16,40,44,color,9,4);
    box(c,-5,-11,10,32,paper,3);
    facet(c,paper,runnerNeck);
    box(c,-17,20,34,5,trim,2);

    // 从右肩斜挎到左胯。攻击时包绕过胸前，受击时先向脸侧收。
    const bagX=-26-5*wind+35*push-5*hit+50*sit;
    const bagY=12+2.7*swing-3*tug+5*wind-24*push-26*hit+9*sit;
    if (!down) {
      c.save();
      c.translate(16,-12-2*tug);
      const dx=bagX-16,dy=bagY+12+2*tug;
      c.rotate(Math.atan2(dy,dx));
      const span=Math.hypot(dx,dy);
      box(c,0,-4,span,8,ink);
      box(c,0,-1,span,2,canvasBag);
      c.restore();
    }
    // 袖口卷起，双臂反相摆动。短推时右掌向外，护头时两手上收。
    for (let sign=-1;sign<=1;sign+=2) {
      const left=sign<0, arm=swing*sign;
      const handX=sign*(29+Math.abs(arm)*10)+(left?26*push-5*wind-2*tug:17*push)-sign*8*hit;
      const handY=13-arm*13-24*hit+(left?-14*tug-19*push+5*wind:-19*push)+sit*18;
      c.save();
      c.translate(sign*19,1-hit*4);
      const dx=handX-sign*19,dy=handY-1+hit*4;
      c.rotate(Math.atan2(dy,dx));
      const length=Math.hypot(dx,dy);
      box(c,-6,-6,length+7,12,skin,5,3);
      box(c,-8,-8,16,16,color,5,3);
      box(c,3,-8,6,16,paper,2,2);
      c.restore();
      if (!left || down) dot(c,handX,handY,7,skin,3);
    }

    // 齐耳发尾和额前碎发；帽檐固定朝画面右后侧。
    const face=look.face+2*tug+3*hit+3*sit;
    c.save();
    c.translate(0,face);
    box(c,-28,-24,56,29,ink,12);
    for (let sign=-1;sign<=1;sign+=2) {
      c.save();c.scale(sign,1);facet(c,ink,runnerSideHair);c.restore();
    }
    dot(c,0,0,look.head,skin,4);
    facet(c,ink,runnerFringe);
    if (hit || down) {
      box(c,-15,4,10,3,ink,1);
      box(c,5,4,10,3,ink,1);
    } else {
      dot(c,-10+glance,5+3*tug,4,ink);
      dot(c,10+glance,5+3*tug,4,ink);
    }
    c.save();
    c.translate(0,-13+25*cover-7*Math.sin(Math.PI*cover));
    c.rotate(-0.55*Math.sin(Math.PI*cover)+swing*0.04);
    c.save();
    c.translate(20,-4);
    c.rotate(-1.15*cover);
    c.translate(-20,4);
    facet(c,ink,runnerBill);
    facet(c,color,runnerBillFill);
    c.restore();
    box(c,-26,-17,52,22,capSky,10,4);
    box(c,-26,-4,52,9,color,4,3);
    box(c,-10,-7,20,9,ink,4);
    box(c,-7,-4,14,4,paper,2);
    dot(c,0,-17,3.5,color,1.5);
    c.restore();
    c.restore();

    c.save();
    c.translate(bagX,bagY);
    c.rotate(-0.14+0.13*swing+0.7*push-0.15*wind+0.5*hit+sit*0.47);
    box(c,-14,-16,28,32,canvasBag,7,3);
    box(c,-14,-16,28,12,"#ffb17d",5,2);
    box(c,-12,-7,24,4,paper,2);
    box(c,-4,-6,8,9,"#b9613a",2,2);
    box(c,-9,10,18,3,paper,1);
    c.restore();
    if (!down) {
      dot(c,bagX-9+21*tug,bagY+7-12*tug,7,skin,3);
      if (push>0) dot(c,bagX+14,bagY+4,6,skin,2);
    }
    c.restore();
  }

  return drawRunner;
};
