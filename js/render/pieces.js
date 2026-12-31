module.exports=function createPieces({C,world,art,theme,motion,cache,feedback}){
  const {label,fieldY,box,dot}=art;
  const {colors:T,oval,shadow,line,poly}=theme;
  const {swingPhase,swingArc,swingWind}=motion;
  function base(c,key,side){
    const guard=key==="guard", archer=key==="archer", runner=key==="soldier";
    const cloth=side?T.uniform:T.shirt, trim=side?T.brick:T.navy;
    const w=guard?37:archer?21:runner?19:26;
    // 局部 -Y 是朝向；先画背部，再覆盖脸和发顶。
    for(const a of [-1,1]){
      oval(c,a*12,23,10,12,T.ink);
      oval(c,a*12,23,7,8,trim);
    }
    box(c,-w,0,w*2,29,trim,9,3);
    box(c,-w-3,-10,w*2+6,33,cloth,11,4);
    box(c,-w-4,13,w*2+8,7,trim,2);
    for(const a of [-1,1]){
      const x=a*(w+1);
      oval(c,x,4,12,16,T.ink);
      oval(c,x,3,10,14,cloth);
      box(c,x-10,0,21,8,trim);
      if(side)box(c,x-8,3,17,2,T.sun);
      dot(c,x,-9,8,T.skin,2.5);
    }
    if(guard){
      box(c,-30,-3,60,25,trim,6,3);
      for(const a of [-1,1])line(c,T.chalk,6,24*a,-7,13*a,17);
      dot(c,21,13,10,T.ink);dot(c,21,13,7,T.bell);
      line(c,T.red,3,20,7,20,13,25,13);
    } else {
      line(c,side?T.tan:T.navy,6,-w+3,1,w-6,23);
    }
    const r=guard?29:runner?23:25;
    if(archer) {
      poly(c,T.ink,-5,-4,-24,37,-10,27,1,40,10,17,9,-2);
      line(c,T.shine,4,3,0,-9,26);
      dot(c,0,5,10,trim,3);
    }
    oval(c,2,-10,r+4,27,T.ink);
    oval(c,1,-15,r,21,T.skin);
    for(const a of [-1,1]){
      dot(c,a*(r-1),-14,6,T.skin,2);
      dot(c,a*10,-27,3.5,T.ink);
    }
    oval(c,0,-7,r+2,23,T.hair);
    oval(c,-6,-12,r*.68,14,T.shine);
    if(runner){
      oval(c,0,-13,26,23,T.ink);
      oval(c,0,-13,23,20,trim);
      poly(c,T.ink,-20,-26,-11,-41,14,-41,23,-26,2,-22);
      poly(c,T.chalk,-18,-27,-10,-38,12,-38,20,-27,0,-25);
      line(c,T.chalk,3,-19,-27,0,-12,20,-26);
      dot(c,0,-12,4,T.bell);
    }else if(guard){
      for(let i=-2;i<=2;i++)poly(c,T.hair,i*10-7,1,i*10+6,1,i*10+3,20+i%2*4);
      box(c,-29,-23,58,10,T.chalk,3);
      box(c,-9,-23,19,10,trim);
    }else if(archer){
      box(c,-23,-27,46,6,T.mint,2);
      for(const a of [-1,1]){
        dot(c,a*12,-29,11,T.glass,3);
        line(c,T.chalk,4,a*12-5,-27,a*12+3,-34);
      }
      line(c,T.ink,3,-3,-30,3,-30);
    }else {
      poly(c,T.hair,-23,-14,-21,-34,-12,-27,-6,-39,1,-25,19,-32,24,-9);
      line(c,T.ink,4,-8,-28,1,-11,6,9);
      line(c,T.tan,2,-12,-20,-4,-12,-1,1);
    }
    if (side) {
      // 隔壁班双条肩章；己方为白衫蓝领。
      box(c,-13,12,26,7,T.brick);
      box(c,-13,21,26,3,T.brick);
    } else poly(c,T.navy,-14,12,0,23,14,12,0,17);
  }
  function prop(c,key,a,t,down){
    if(key==="guard"){
      for(const k of [-1,1]){
        box(c,k*(37+9*a)-9,-18-10*a,18,29,T.ink,7);
        box(c,k*(37+9*a)-7,-15-10*a,14,22,T.rose,6);
        box(c,k*(37+9*a)-8,-1-10*a,16,6,T.shirt,1);
      }
    }else if(key==="archer"){
      const y=-39-a*6;
      c.beginPath();c.moveTo(-43,y+8);c.quadraticCurveTo(0,y-22-a*13,43,y+8);
      c.lineWidth=9;c.strokeStyle=T.ink;c.stroke();c.lineWidth=5;c.strokeStyle=T.bell;c.stroke();
      line(c,T.chalk,2.5,-43,y+8,0,y+8+a*14,43,y+8);
      line(c,T.ink,5,0,y-19+15*a,0,y+16+15*a);
      line(c,T.sun,3,0,y-18+15*a,0,y+15+15*a);
    }else if(key==="soldier"){
      c.translate(-22+5*t+18*a,14-22*a);c.rotate(.34+.18*t);
      box(c,-13,-11,26,25,T.tan,5,3);
      box(c,-12,-10,24,11,T.wood,2);
      box(c,-3,-3,6,8,T.chalk);
    }else{
      c.translate(-31+37*a,-4-35*a);c.rotate(-.26+1.53*a);
      box(c,-13,-18,26,37,T.board,2,3);
      box(c,-8,-13,16,25,T.chalk);
      box(c,-6,-21,12,7,T.steel,1,2);
      line(c,T.red,4,8,-14,8,9);
    }
  }
  // 14 个造型共享一张纹理，按钮预览、战斗、图鉴使用相同的静态部件。
  const tiles=new Map();
  let sheet;
  function sprite(c,key,side){
    if (!C.visual.v17Fx) return base(c,key,side);
    if(sheet===undefined) sheet=cache.surface(7*128,2*128);
    if(!sheet) return base(c,key,side);
    const id=key+side;
    let source=tiles.get(id);
    if(!source){
      const x=Object.keys(C.roles).indexOf(key)*128,y=side*128;
      const layer=sheet.getContext("2d");
      layer.save();layer.translate(x+64,y+64);
      base(layer,key,side);
      layer.restore();
      source={x,y};
      tiles.set(id,source);
    }
    c.drawImage(sheet,source.x,source.y,128,128,-64,-64,128,128);
  }
  // 同一显示带只做少量相互避让。特效和血条共用偏移，技能计算仍用原坐标。
  const slots=new WeakMap();
  const offsets=[0,32,-32,59,-59];
  function layout(s){
    for(let i=0;i<s.units.length;i++){
      const u=s.units[i];
      let dx=0;
      if(C.visual.v17Fx && u.hp>0){
        let best=-1;
        for(const offset of offsets){
          const x=u.x+offset;
          if (x<72 || x>C.width-72)continue;
          let gap=80;
          for(let j=i-1;j>=0;j--){
            const other=s.units[j];
            if(other.hp<=0 || Math.abs(other.y-u.y)>94)continue;
            gap=Math.min(gap,Math.abs(x-other.x-(slots.get(other)||0)));
          }
          if(gap>best){best=gap;dx=offset}
          if(gap>=78) break;
        }
      }
      slots.set(u,dx);
    }
  }
  function offsetX(u){return slots.get(u)||0}
  function student(c,u,look,color,step){
    const side=u.side||0,key=u.key;
    const down=u.hp<=0;
    const time=world.state.time;
    const pose=swingPhase(u);
    const arc=swingArc(pose), wind=swingWind(pose);
    const drawBow=u.arrow?Math.max(0,1-(time-u.arrow.time)/.18):0;
    const charge=u.impact?Math.max(0,1-(time-u.impact.time)/.22):0;
    const tilt=step/10;
    const gone=down?Math.min(1,Math.max(0,1-u.death*4)):0;
    c.save();
    if(down)c.globalAlpha*=1-gone;
    shadow(c,4,11,key==="guard"?46:33,17);
    const dir=u.dir || (side?1:-1);
    if (dir>0)c.rotate(Math.PI);
    if(down)c.rotate(gone*1.52);
    c.translate(0,-11*charge-5*arc+3*wind+Math.abs(step)*.22);
    c.rotate(tilt*.11+(u.flash || 0)*1.3);
    sprite(c,key,side);
    c.save();
    if(down){
      c.translate(80*gone,23*gone-57*4*gone*(1-gone));
      c.rotate(4*gone);
    }
    prop(c,key,key==="archer"?drawBow:Math.max(charge,arc),tilt,down);
    c.restore();
    c.restore();
  }
  function drawUnits(c){
    const s=world.state;
    layout(s);
    for(const u of s.units){
      const beat=(s.time*3.8+u.x*.01)%1;
      const gait=u.moving?(beat<.32?7:beat<.48?2:beat<.8?-7:-2):0;
      const y=fieldY(u.y)+u.slide;
      const x=u.x+offsetX(u);
      c.save();c.translate(x,y);
      student(c,u,null,null,gait);
      c.restore();
      if(u.hp<=0)continue;
      const trim=u.side?T.brick:T.navy;
      poly(c,trim,x-12,y+43*u.dir,x+12,y+43*u.dir,x,y+58*u.dir);
      if(Math.max(u.slowUntil,u.skillSlowUntil)>s.time)box(c,x-21,y+37,42,6,T.ice);
    }
    for(const u of s.units){
      if (u.hp<=0 || u.hp>=u.maxHP) continue;
      const x=u.x+offsetX(u)-31,y=fieldY(u.y)+u.slide-71;
      box(c,x-2,y-2,66,13,T.paper);
      box(c,x,y,62*Math.max(0,u.hp/u.maxHP),9,u.side?T.alarm:T.navy);
      c.fillStyle=T.paper;
      for(let j=1;j<4;j++)c.fillRect(x+15.5*j,y,2,9);
    }
  }
  function drawTexts(c){
    for(const f of world.state.texts){
      c.save();
      const t=1-f.life/.6;
      c.translate(f.x,f.y-50*t);c.rotate((f.x%3-1)*.08);
      c.globalAlpha=Math.min(1,2*f.life/.6);
      const size=f.heavy?52:38;
      label(c,f.text,2,3,size,T.ink);
      label(c,f.text,0,0,size,f.text[0]==="+"?T.mint:T.chalk);
      c.restore();
    }
  }
  return {drawUnits,drawTexts,student,offsetX};
};
