module.exports = function createGuardian({world,art,motion}) {
  const {ink,paper,box,dot,facet}=art;
  const {aimAngle,swingPhase,swingWind,swingArc}=motion;
  // 体委：运动背心与计时器。顶点只在加载时创建，动作从原有战斗时钟读取。
  const steel="#c7d6e8";
  const guardRed="#c44a32", watchHand="#dd3544";
  const guardFringe=[-33,-48,-33,-61,-22,-59,-25,-67,-12,-63,-6,-70,3,-65,18,-68,17,-63,30,-64,33,-49,32,-29,23,-42,14,-38,9,-44,2,-40,-7,-45,-17,-40,-24,-45,-32,-30];
  const guardCord=[-14,-7,21,8,27,-9,23,-8,20,4,-12,-7];

  // 从肩到护腕画袖子，每次仅改变手和肘的位置。
  function guardArm(c,side,color,skin,open,sink,step,down) {
    const sx=side*(36+open*4),sy=1+sink;
    const hx=side*(32+open*48+down*11);
    const hy=15+sink+3*side*step-23*open+16*down;
    const elbow=side*(53+open*9),ey=16+sink-6*open+8*down;
    c.save();
    c.translate(sx,sy);
    c.rotate(Math.atan2(ey-sy,elbow-sx));
    box(c,-8,-13,Math.hypot(ey-sy,elbow-sx)+17,26,color,10,4);
    c.restore();
    c.save();
    c.translate(elbow,ey);
    c.rotate(Math.atan2(hy-ey,hx-elbow));
    const length=Math.hypot(hy-ey,hx-elbow);
    box(c,-8,-9,length+9,18,skin,8,4);
    box(c,length-13,-11,10,22,paper,3,3);
    c.restore();
    dot(c,hx,hy,10,skin,4);
  }
  function guardWatch(c,x,y,angle) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    box(c,-3,-11,6,6,steel,2,2);
    dot(c,0,0,8,steel,2);
    dot(c,0,0,5,paper);
    box(c,-1,-4,2,6,watchHand);
    c.restore();
  }
  function drawGuardian(c,u,look,color,step) {
    const now=world.state.time, down=u.hp<=0;
    const skin=u.flash?paper:"#ffdaaa", trim=u.side?"#bc481f":"#133f9d";
    const dir=u.dir || 1;
    const impactAge=u.impact?now-u.impact.time:Infinity;
    const lunge=!down && impactAge<0.22?1-impactAge/0.22:0;
    const spent=!down && u.chargeDone && impactAge>=0.22;
    const pose=swingPhase(u);
    const wind=swingWind(pose);
    const arc=swingArc(pose);
    const body=(arc-0.35*wind)*(u.moving?0.6:1);
    const aim=arc?aimAngle(u):0;
    const hit=u.flash?Math.min(1,u.flash/0.12):0;
    const press=arc;
    const phase=(now+(u.x||0)*0.006)%2.6;
    const idle=!down && !u.moving && !lunge && !pose && !hit;
    const stretch=idle?Math.max(0,1-Math.abs(phase-2.1)/0.29):0;
    const gaze=idle?Math.sin(phase*2.42)*3:0;
    const fall=down?Math.max(0,1-u.death*4):0;
    const knee=Math.min(1,fall*4), fold=Math.max(0,(fall-0.25)/0.75);
    const stride=hit || down || lunge?0:step;
    const sway=stride/10;
    const sink=3*wind+(spent?3:0)+hit*2+lunge*4-stretch*3;
    // 脚跟先压住跑道，受击时保持双脚在原位。
    for (let sign=-1;sign<=1;sign+=2) {
      const foot=17*sign, floor=36+stride*sign;
      if (down && sign<0) {
        box(c,-36,18,31,20,ink,8);
        box(c,-39,27,17,12,paper,5,3);
      } else {
        box(c,foot-9,12,18,floor-5,ink,6);
        if (stride*sign>=0) {
          box(c,foot-14,floor-8,28,14,paper,6,4);
          box(c,foot-11,floor+1,22,4,trim);
        }
      }
    }
    c.save();
    c.translate(7*arc*Math.cos(aim),6*knee+fold*15-dir*4*lunge+7*body*Math.sin(aim));
    c.rotate(-dir*(0.07*press+0.55*fold));
    const open=down?0:Math.max(0,1-Math.abs(impactAge-0.1)/0.12);
    // 撞击瞬间先收肘，再横向拨开；常规出拳不重复这次动作。
    const spread=open-0.24*wind+0.32*4*arc*(1-arc)-0.18*arc-0.35*Math.max(0,1-impactAge/0.055);
    for (let sign=-1;sign<=1;sign+=2) guardArm(c,sign,color,skin,spread,sink,sway,knee);
    box(c,-look.half,-17,look.half*2,49,guardRed,10,5);
    for (let sign=-1;sign<=1;sign+=2) {
      box(c,sign*34-2,-11,4,38,paper,2);
      box(c,sign*40-8,sink-11,16,23,color,5,3);
      box(c,sign*40-7,sink-8,14,5,paper,2);
    }
    // 左臂体育袖标，一道白边区别于班长的两道金杠。
    box(c,-50,sink-6,20,17,guardRed,4,2);
    box(c,-48,sink+5,16,4,paper,1);

    // 加厚护胸垫与织带。号码留在垫子下沿，不被挂表盖住。
    c.save();
    c.translate(hit*3*dir,sink-press*3+Math.sin((pose-4)*Math.PI*2)*(pose>=4?5-pose:0));
    box(c,-35,1,70,6,ink,2);
    box(c,-27,-13,54,33,steel,7,3);
    box(c,-23,-5,46,17,"#829ab3",4);
    box(c,-20,2,36,26,guardRed,4,2);
    box(c,-16,5,15,20,"white",5);
    box(c,-11,9,5,12,guardRed,2);
    box(c,7,5,5,20,"white",2);
    box(c,3,7,6,5,"white",2);
    c.restore();

    // 头部低于血条；头带随低头动作移动，前顶时收下巴。
    const face=look.face+hit*3+lunge*5+fold*16;
    c.save();
    c.translate(0,face-look.face);
    dot(c,0,look.face,look.head,skin,5);
    box(c,-33,look.face-30,66,18,ink,6);
    facet(c,ink,guardFringe);
    box(c,-37,look.face-20,74,12,paper,4,3);
    box(c,-10,look.face-17,20,5,trim,2);
    for (let sign=-1;sign<=1;sign+=2) {
      if (lunge>0.12 || down) box(c,sign*11-6,look.face+4,12,4,ink,2);
      else dot(c,sign*11+gaze,look.face+5,4,ink);
    }
    c.restore();
    if (down) {
      box(c,-34,14,60,13,guardRed,4,3);
      box(c,-26,13,44,10,steel,4,2);
      guardWatch(c,20+27*fold,25+5*fold,2.7*fold);
    } else {
      c.save();
      c.translate(sway*2+hit*2,sink);
      facet(c,ink,guardCord);
      c.restore();
      const wx=22+sway*2+hit*2, wy=5+sink;
      if (idle) {
        box(c,14,5+sink,31,15,color,7,4);
        box(c,23,4+sink,9,17,paper,3,2);
        dot(c,wx+9,wy+5,8,skin,3);
      }
      guardWatch(c,wx,wy,sway*0.25+hit*0.3);
    }
    c.restore();
    if (!down && stride!==0) {
      // 抬起的鞋尖从裤脚前露出，落地的一脚保留完整宽鞋底。
      const lifted=stride>0?-1:1;
      const top=36-Math.abs(stride);
      box(c,lifted*17-14,top-7,28,13,paper,6,4);
      box(c,lifted*17-10,top+1,20,4,trim,2);
    }
  }
  // 普通同学：手脚、背带和帽檐都按局部坐标画，静态轮廓只创建一次。

  return drawGuardian;
};
