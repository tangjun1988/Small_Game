module.exports = function createScholar({world,art,C,bins,bucket}) {
  const {ink,paper,box,dot,facet}=art;
  // 学委的画稿只创建一次。手脚、发梢、弦和书页用局部变换做动作。
  const scholarHair="#162943", lensIce="#e4f8ff", steel="#c7d6e8", eraser="#ef8fa0";
  const ponyTail=[-14,-60,-25,-83,-43,-90,-58,-81,-70,-56,-77,-52,-53,-54,-43,-68,-33,-70,-23,-53];
  const ponyShine=[-33,-81,-45,-83,-58,-68,-45,-76];
  const fringe=[-27,-56,-26,-36,-18,-48,-13,-51,-12,-45,-4,-55,10,-50,8,-56,21,-49,26,-38,27,-59];
  const skirt=[-17,11,17,11,27,28,-27,28];
  const pleats=[-12,14,-2,14,-6,25,-18,25];
  const collar=[-16,-22,16,-22,0,-7];
  const leadTip=[0,0,-13,-5,-13,5];
  const graphite=[0,0,-6,-2.5,-6,2.5];

  function pencil(c,x,y,angle,length) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    box(c,-length,-4,length-12,8,ink);
    box(c,-length,-2,length-12,4,"#efa83c");
    facet(c,paper,leadTip);
    facet(c,ink,graphite);
    box(c,-length-1,-4,6,8,steel);
    dot(c,-length-3,0,4,eraser,1);
    c.restore();
  }
  function rulerBow(c,x,y,angle,pull,glint,loaded) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    // 两个半弦段的交点随拉弦深度移动。
    const tilt=Math.atan2(pull,27);
    const span=Math.hypot(27,pull);
    for (let i=-1;i<=1;i+=2) {
      c.save();
      c.translate(i*27,0);
      c.rotate(i*tilt);
      box(c,i<0?0:-span,-1.5,span,3,"white");
      c.restore();
    }
    if (loaded) pencil(c,0,-pull-19,-Math.PI/2,39);
    box(c,-28,-4,56,8,"#d9e6f2",2,2);
    for (let i=-2;i<=2;i++) box(c,i*10-1,-3,2,i%2?4:6,glint?"white":ink);
    c.restore();
  }
  // 只预览抬手动作。使用最近一个战斗帧已有的分桶，不改变索敌或出手时间。
  function scholarAim(u) {
    if (!u.moving) return u.attackCd>0?Math.max(0,Math.min(1,(0.38-u.attackCd)/0.24)):0;
    if (u.attackCd>0 || u.hp<=0) return 0;
    const range=u.role.range, enemies=bins[1-u.side];
    let gap=Math.abs(u.y-C.towerY[1-u.side])-range;
    const end=Math.min(9,bucket(u.y+range+45));
    for (let i=Math.max(0,bucket(u.y-range-45));i<=end;i++) {
      const row=enemies[i];
      for (let j=0;j<row.length;j++) {
        const e=row[j];
        if (e.hp>0) gap=Math.min(gap,Math.abs(e.y-u.y)-range);
      }
    }
    return Math.max(0,Math.min(1,(45-gap)/35));
  }
  function drawScholar(c,u,look,color,step) {
    const now=world.state.time, down=u.hp<=0;
    const fired=u.arrow?now-u.arrow.time:Infinity;
    if (!down && fired<0.18) {
      const angle=Math.atan2(u.arrow.tx-u.arrow.x,Math.abs(u.arrow.ty-u.arrow.y));
      c.rotate(angle*0.24*(1-fired/0.18));
    }
    const siege=!down && u.towerShotUntil>now;
    const hitShift=u.flash?Math.min(1,u.flash/0.12):0;
    const sway=step/4, skin=u.flash?paper:"#ffdaaa";
    const accent=u.side?"#a64a15":"#1e4f8f";
    const aim=down?0:scholarAim(u);
    const loose=!down && fired<0.22?1-fired/0.22:0;
    const ready=Math.max(aim,loose);
    const cycle=(now+(u.x||0)*0.007)%2;
    const adjust=!u.moving && !down && !siege && !ready?Math.max(0,1-Math.abs(cycle-1.55)/0.18):0;
    const flip=!u.moving && !down && !ready && !siege?Math.max(0,1-Math.abs(cycle-0.64)/0.3):0;
    const drop=down?Math.min(1,(0.25-u.death)*10):0;
    const face=look.face-(siege?3:0)+drop*17;
    const shift=face-look.face;

    // 马尾、冷白发带和身侧的错题本。
    c.save();
    c.translate(-22,shift-62);
    c.rotate(sway*0.13);
    c.translate(22,62);
    facet(c,scholarHair,ponyTail);
    facet(c,"#355478",ponyShine);
    box(c,-29,-80,10,19,lensIce,4,2);
    c.restore();
    const book=-37+3*hitShift;
    if (!down) {
      box(c,book,-18,22,30,"#1e4f8f",3,3);
      box(c,book+2,-16,18,26,paper,2);
      box(c,book+1,-13,18,25,"#1e4f8f",2);
      box(c,book+4,-9,11,4,lensIce);
      if (flip>0) {
        c.save();
        c.translate(book+18,-14);
        c.rotate(flip*1.35);
        box(c,-17,0,17,23,paper,2,1);
        c.restore();
      }
    }

    // 保持与队友相同的落地基线，白袜、白鞋和窄肩校服。
    for (let sign=-1;sign<=1;sign+=2) {
      const x=sign*(down?17:10), floor=36+step*sign;
      box(c,x-7,16,14,floor-7,ink,5);
      box(c,x-5,22,10,10,paper,3);
      box(c,x-10,floor-6,21,12,paper,5,3);
    }
    box(c,-19,-25,38,46,color,8,4);
    box(c,-6,-20,12,37,paper,4);
    facet(c,paper,collar);
    dot(c,0,-10,3,ink);
    facet(c,ink,skirt);
    facet(c,accent,pleats);
    box(c,-18,12,36,4,steel);
    dot(c,-14,-3,6,paper,2);
    dot(c,-14,-3,3,color);
    pencil(c,13,-15,Math.PI/2+0.16,19);
    box(c,7,-3,12,11,color,2,2);
    if (!down && !siege) {
      box(c,-28,-14,12,23,color,5,3);
      box(c,-32,0,17,7,paper,3,2);
      dot(c,-29+3*hitShift,7,7,skin,3);
    }

    // 留出眼睛与刘海间距，射塔时抬头眯眼。
    dot(c,0,face,look.head,skin,4);
    c.save();
    c.translate(0,shift);
    box(c,-29,-74,58,23,scholarHair,11);
    c.translate(sway*2,0);
    facet(c,scholarHair,fringe);
    c.restore();
    c.save();
    c.translate(3*hitShift,face+4+drop*26);
    c.rotate(0.17*hitShift+drop*0.24);
    box(c,-6,-1,12,2,ink);
    for (let sign=-1;sign<=1;sign+=2) {
      const x=sign*11;
      dot(c,x,0,9,lensIce,2);
      if (!down) {
        if (siege) box(c,x-5,-1,10,3,ink,1);
        else dot(c,x,u.side?2:-1,3.6,ink);
      }
      dot(c,x-4,-4,siege || aim>0.5?3.6:2.1,"white");
    }
    c.restore();
    if (down) {
      box(c,-34,10,68,27,"#1e4f8f",5,3);
      box(c,-30,11,28,21,paper,3);
      box(c,2,11,28,21,paper,3);
      return;
    }
    if (siege) {
      box(c,-37,-11,74,17,color,7,4);
      rulerBow(c,0,-2,0,12,true,false);
      dot(c,-26,-1,7,skin,3);
      dot(c,26,-1,7,skin,3);
    } else {
      // 行进斜握、停下竖尺。松弦后右臂短促回收。
      const raise=u.moving?0:1;
      const x=13+raise*25+ready*6;
      const y=-7-raise*16+loose*6;
      const handX=x-aim*10;
      box(c,13,-12,Math.max(11,handX-11),13,color,5,3);
      rulerBow(c,x,y,-0.81-raise*0.76+ready*0.25,aim*10,aim>0.45 || loose>0,aim>0.25);
      box(c,handX-8,y+4,15,8,paper,3,2);
      dot(c,handX+(20-handX)*adjust,y+(-34-y)*adjust,7,skin,3);
    }
  }

  return {drawScholar,pencil};
};
