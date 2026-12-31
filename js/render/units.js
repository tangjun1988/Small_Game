module.exports = function createUnits({world,art,drawRunner,drawGuardian,drawScholar,drawCommander}) {
  const {enemyLife,ink,paper,blue,gold,box,dot,fieldY,label,facet}=art;
  // 以落点为原点；只负责外观，血条与战斗数值独立于造型。
  const uniform={half:24,head:29,face:-26,top:-60};
  const looks={
    allrounder:{half:28,head:31,face:-31,top:-82},
    archer:{half:19,head:27,face:-44,top:-91},
    guard:{half:39,head:33,face:-30,top:-73},
    soldier:{half:20,head:26,face:-14,top:-49}
  };
  function drawStudent(c,u,look,color,step) {
    if(C.visual.v17Units) return pieces.student(c,u,look,color,step);
    if (u.key==="archer") return drawScholar(c,u,look,color,step);
    if (u.key==="allrounder") return drawCommander(c,u,look,color,step);
    if (u.key==="guard") return drawGuardian(c,u,look,color,step);
    if (u.key==="soldier") return drawRunner(c,u,look,color,step);
    const w=look.half,y=look.face,r=look.head;
    const skin=u.flash?paper:"#ffdaaa";
    const trim=u.side?"#bc481f":"#133f9d";

    for (const side of [-1,1]) {
      const foot=side*w*.52;
      const floor=36+step*side;
      box(c,foot-8,12,16,floor-5,ink,7);
      box(c,foot-12,floor-8,24,13,paper,6,4);
      dot(c,side*(w+4),8-step*side,10,skin,4);
    }
    box(c,-w,y+14,w*2,14-y,color,10,5);
    box(c,-w+4,15,2*w-8,7,trim,3);
    dot(c,0,y,r,skin,5);
    box(c,-r-2,y-r-2,r*2+4,24,ink,12);
    facet(c,ink,[-r,y-15,-r+9,y,0,y-18,13,y-10,18,y-18,r,y-6,r,y-21]);
    dot(c,-11,y+5,4,ink);
    dot(c,11,y+5,4,ink);
  }
  function drawUnits(c) {
    if(C.visual.v17Units) return pieces.drawUnits(c);
    for (const u of world.state.units) {
      const look=looks[u.key] || uniform;
      const archer=u.key==="archer";
      const leader=u.key==="allrounder";
      const guard=u.key==="guard";
      const runner=u.key==="soldier";
      const step=u.moving?Math.sin(world.state.time*(leader?14:archer?20:guard?12:runner?22:16)+u.x)*(leader?6:archer?4:guard?10:runner?9:8):0;
      const color=u.flash?paper:u.side?gold:blue;
      c.save();
      c.translate(u.x,fieldY(u.y)+u.slide);
      if (u.impact && world.state.time-u.impact.time<0.16) c.rotate(-u.dir*0.32);
      if (u.hp<=0) {
        c.globalAlpha=u.death*4;
        c.scale(u.death*4,u.death*4);
      }
      if (u.flash) c.rotate(-u.dir*u.flash*2);
      // 足下的队色不受受击闪白影响，保持落点和范围技能一致。
      c.save();
      c.translate(0,38);
      c.scale(1,0.25);
      dot(c,0,0,look.half+12,ink);
      dot(c,0,0,look.half+7,u.side?enemyLife:blue);
      c.restore();
      drawStudent(c,u,look,color,step);
      if (Math.max(u.slowUntil,u.skillSlowUntil)>world.state.time) box(c,-24,48,48,6,"#afeaff");
      c.restore();
    }
    // 满血时隐藏血条，降低重叠。
    for (const u of world.state.units) {
      if (u.hp<=0 || u.hp>=u.maxHP) continue;
      const ratio=Math.max(0,Math.min(1,u.hp/u.maxHP));
      const x=u.x-34,y=fieldY(u.y)+u.slide+(looks[u.key] || uniform).top-21;
      box(c,x-3,y-3,74,16,ink,7);
      box(c,x,y,68*ratio,10,u.side?enemyLife:ratio<0.3?"#ff9135":ratio<0.6?gold:"#80fa73");
    }
  }
  function drawTexts(c) {
    if(C.visual.v17Units) return pieces.drawTexts(c);
    for (const f of world.state.texts) {
      c.globalAlpha=f.life/0.6;
      label(c,f.text,f.x,f.y-40*(1-c.globalAlpha),f.heavy?62:48,f.text[0]==="+"?"#095239":"#952231");
    }
    c.globalAlpha=1;
  }

  return {drawUnits,drawTexts,drawStudent,looks};
};
