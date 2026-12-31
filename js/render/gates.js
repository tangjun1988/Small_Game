module.exports=function createGates({C,world,art,theme,cache,feedback}){
  const {box,dot,label,fieldY}=art;
  const {colors:T,poly,line,chalk}=theme;
  const R=(c,x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)};
  function porch(c,side){
    const trim=side?T.brick:T.navy;
    poly(c,T.shadow,-218,-109,211,-113,282,-42,282,52,-145,52);
    for(let i=0;i<3;i++){
      R(c,-208+i*6,12-i*17,416-i*12,19,T.stone);
      R(c,-208+i*6,12-i*17,416-i*12,4,T.milk);
      R(c,-208+i*6,25-i*17,416-i*12,5,T.tile);
    }
    R(c,-194,-144,388,143,T.oak);
    R(c,-189,-141,378,132,T.tan);
    R(c,-69,-128,138,121,T.deep);
    R(c,-63,-119,126,104,T.slate);
    for(const x of [-172,81]){
      R(c,x,-112,92,95,T.oak);
      R(c,x+5,-107,82,78,T.board);
      R(c,x+5,-107,82,6,T.deep);
      label(c,side?(x<0?"值日":"竞赛"):(x<0?"加油":"必胜"),x+46,-80,30,T.chalk,80);
      chalk(c,x+18,-57,54,3);chalk(c,x+18,-45,36,3);
    }
    // 侧开的教室门和门厅顶面。
    poly(c,T.ink,-64,-122,-27,-101,-27,14,-64,-5);
    poly(c,trim,-61,-114,-32,-97,-32,5,-61,-8);
    poly(c,T.sky,-57,-103,-37,-93,-37,-57,-57,-66);
    dot(c,-38,-26,4,T.bell);
    R(c,0,-120,56,107,T.wood);R(c,5,-112,46,51,T.glass);
    R(c,9,-104,36,34,T.sky);R(c,9,-46,24,4,T.ink);
    R(c,-216,-150,432,23,T.oak);
    poly(c,trim,-216,-150,-171,-194,167,-194,216,-150);
    for(let i=-4;i<=4;i++)line(c,T.faint,4,i*39,-192,i*47,-151);
    R(c,-216,-151,432,6,T.sun);
    for(const x of [-194,176]){
      R(c,x,-136,18,132,T.paper);R(c,x+13,-136,6,132,T.stone);
    }
    if (side){
      R(c,208,-92,93,105,T.wood);R(c,212,-88,85,95,T.chalk);
      label(c,"值日表",255,-68,24,T.brick);
      for(let j=0;j<4;j++)line(c,T.lines,2,218,-48+12*j,288,-48+12*j);
      line(c,T.lines,2,250,-48,250,1);
      dot(c,254,-86,5,T.alarm);
      for(let i=0;i<2;i++){
        R(c,-256+i*38,-45,34,67,T.wood);
        R(c,-256+i*38,-45,34,10,T.tan);
        R(c,-252+i*38,-30,24,8,T.stone);
      }
    } else {
      line(c,T.ink,7,-228,-107,-255,14);
      poly(c,T.oak,-269,2,-243,8,-238,39,-286,28);
      for(let i=0;i<6;i++)line(c,T.tan,4,-266+i*4,9,-281+i*7,30+i);
      R(c,193,-41,65,59,T.shadow);
      box(c,187,-61,60,68,T.navy,12,4);box(c,195,-33,45,29,T.blue,7);
      R(c,201,-23,28,7,T.bell);
      line(c,T.ink,5,204,-60,205,-74,227,-74,230,-60);
    }
  }
  const halls=[null,null];
  function hall(c,side){
    if (C.visual.v17Fx && halls[side]===null) {
      const sheet=cache.surface(654,338);
      halls[side]=sheet;
      if(sheet){
        const layer=sheet.getContext("2d");
        layer.translate(318,244);
        porch(layer,side);
      }
    }
    if(halls[side]) c.drawImage(halls[side],-318,-244);
    else porch(c,side);
  }
  function drawTower(c,side){
    const s=world.state,t=s.towers[side];
    const trim=side?T.brick:T.navy;
    c.save();c.translate(t.x,fieldY(t.y));
    if(t.flash)c.translate(Math.sin(t.flash*104)*5,2);
    if(t.hp<=0 && !feedback.frozen()){
      R(c,-185,-32,370,60,T.oak);
      for(let i=0;i<9;i++)R(c,-180+i*41,-38+i%3*12,33,37,T.stone);
      c.restore();return;
    }
    hall(c,side);
    c.save();
    c.translate(0,-104);
    if(t.hp<=world.state.limit/4)c.rotate(side?-.12:.1);
    box(c,-105,-39,210,74,T.oak,3,4);
    box(c,-99,-33,198,62,T.board);
    label(c,side?"初三(2)班":"初三(1)班",0,0,39,T.chalk,185);
    c.restore();
    const sign=side?-1:1;
    c.save();c.scale(sign,1);
    line(c,T.ink,7,205,-18,205,-238);
    line(c,T.chalk,2,203,-18,203,-238);
    dot(c,205,-238,8,T.bell,2);
    const flap=[0,4,8,6,1,0,-3,-5,-3,0][Math.floor(s.time*12)%10];
    poly(c,T.shadow,210,-222,344,-206+flap,328,-167,210,-155);
    poly(c,trim,205,-227,336,-216+flap,316,-191+flap,333,-163+flap,205,-153);
    line(c,T.chalk,3,213,-215,314,-207+flap);
    if(!side && world.sidebar.claimed){
      c.save();c.translate(260,-185);c.scale(sign,1);label(c,"★",0,0,56,T.bell);c.restore();
    }
    else {
      for(let i=0;i<=side;i++)R(c,249+i*20,-202,9,36,T.chalk);
    }
    // 另一侧的扩音喇叭朝向操场。
    R(c,-187,-202,8,57,T.ink);
    box(c,-199,-202,40,25,T.slate,6,3);
    poly(c,T.ink,-192,-201,-237,-228,-237,-161,-192,-178);
    poly(c,T.stone,-196,-198,-234,-222,-234,-166,-196,-181);
    if(s.phase==="playing" && (t.hp<=s.limit/4 || (!side && s.towerThreat))){
      for(let i=0;i<3;i++){
        const t0=(s.time*1.65+i/3)%1;
        c.globalAlpha=1-t0;
        c.beginPath();c.arc(-232,-194,18+76*t0,2.48,3.81);
        c.strokeStyle=T.alarm;c.lineWidth=8;c.stroke();
      }
    }
    c.restore();c.restore();
  }
  function drawTowerHealth(c,side){
    const s=world.state,t=s.towers[side],v=t.hp/s.limit;
    const x=t.x,y=fieldY(t.y)-219;
    const danger=v>0 && v<=0.25;
    c.save();c.translate(x,y);
    if(t.flash)c.rotate(.024*Math.sin(t.flash*140));
    box(c,-178,-40,356,80,T.oak,3);
    box(c,-172,-34,344,68,T.deep);
    label(c,side?"电脑":"我方",-112,-10,32,side?T.bell:T.sky);
    label(c,Number(t.hp.toFixed(2))+" / "+s.limit,48,-10,37,T.chalk,202);
    R(c,-155,14,310,11,T.slate);
    R(c,-155,14,310*v,11,danger?T.alarm:side?T.rose:T.mint);
    if(danger){
      line(c,T.chalk,2,-169,-33,-150,-23,-155,-10,-119,10);
      line(c,T.chalk,2,167,30,154,6,129,0,135,-12);
      for(let i=0;i<6;i++)dot(c,122+i*9,36+(s.time*64+i*16)%44,2,T.chalk);
    }
    c.restore();
    if(s.phase==="playing" && (danger || (!side && s.towerThreat))){
      box(c,x-322,y-32,131,64,danger?T.red:T.board,3);
      label(c,side?"可攻":danger?"告急":"回防",x-256,y,39,T.chalk);
    }
  }
  return {drawTower,drawTowerHealth};
};
