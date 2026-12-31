module.exports = function createArena({C,world,art,campus}) {
  const {enemyLife,ink,paper,box,dot,label,fieldY,facet}=art;
  function field(c) {
    if(C.visual.v17Scene) return campus.field(c);
    box(c,0,0,1080,1920,"#df7954");
    for (let i=0;i<3;i++) box(c,16+i*23,52+i*18,1048-i*46,1580-i*36,paper,240);
    box(c,76,96,928,1530,"#44ad83",202);
    for (let i=0;i<5;i++) box(c,78,353+i*230,924,115,"#4db68b");
    dot(c,540,875,162,"#cdeed6");
    dot(c,540,875,154,"#44ad83");
    box(c,78,871,924,8,"#cdeed6");
    dot(c,540,875,13,paper);
    for (const side of [0,1]) {
      const y=fieldY(C.towerY[side]);
      c.save();
      c.translate(540,y);
      if (!side) c.rotate(Math.PI);
      box(c,-294,-54,588,190,"#d2efd9",68);
      box(c,-286,-54,572,182,"#399d78",61);
      for (let i=-4;i<=4;i++) box(c,i*60-14,153,28,7,paper);
      c.restore();
    }
  }
  // 塔身以塔的逻辑坐标为原点，血条独立于受击抖动。
  const towerSkins=[
    {body:"#3565bd",shade:"#183979",edge:"#78cdff",gem:"#49deff",name:"我方"},
    {body:"#c45625",shade:"#822e21",edge:"#ffb636",gem:"#ffe66a",name:"电脑"}
  ];
  function drawTower(c,side) {
    const t=world.state.towers[side], skin=towerSkins[side];
    const trim="#ffe3a1", stone="#c4d0d1", wall="#fff0cf";
    c.save();
    c.translate(t.x+(t.flash?Math.sin(t.flash*112)*5:0),fieldY(t.y));
    c.save();
    c.translate(7,44);
    c.scale(1,.30);
    dot(c,0,0,149,"rgba(15,48,49,.29)");
    dot(c,0,0,125,ink);
    dot(c,0,0,115,stone);
    dot(c,0,0,98,skin.shade);
    c.restore();
    // 台阶和两侧的矮角楼。
    box(c,-100,14,200,42,"#75879b",8,5);
    box(c,-107,7,214,28,wall,6,5);
    if (t.hp<=0) {
      box(c,-67,-7,134,30,"#818da0",8,5);
      c.restore();
      return;
    }
    for (const sign of [-1,1]) {
      c.save();
      c.scale(sign,1);
      box(c,55,-38,50,76,stone,7,5);
      box(c,67,-33,17,58,wall);
      box(c,50,-47,62,18,trim,5,5);
      facet(c,ink,[43,-48,78,-94,120,-48]);
      facet(c,skin.body,[55,-54,78,-84,107,-54]);
      facet(c,skin.edge,[55,-54,78,-84,70,-54]);
      box(c,74,-20,13,32,skin.shade,6);
      c.restore();
    }
    box(c,-59,-95,118,135,wall,9,7);
    box(c,32,-90,22,119,"#d49c68");
    box(c,-53,-84,12,110,paper);
    box(c,-42,-20,84,65,ink,30);
    box(c,-33,-12,66,55,skin.body,24);
    box(c,-24,4,48,36,skin.shade,12);
    box(c,-2,5,4,35,trim);
    for (let i=0;i<3;i++) box(c,-46-i*9,39+i*10,92+i*18,11,i===1?stone:paper,4,3);
    // 飞檐、瓦脊与校钟。
    box(c,-76,-94,152,21,trim,7,6);
    facet(c,ink,[-102,-89,-65,-110,0,-170,65,-110,102,-89,69,-83,-69,-83]);
    facet(c,skin.body,[-85,-94,0,-160,85,-94]);
    facet(c,skin.shade,[0,-160,39,-100,85,-94]);
    facet(c,skin.edge,[-84,-94,0,-160,-42,-104]);
    facet(c,trim,[-8,-157,0,-170,8,-157,4,-100,-4,-100]);
    dot(c,0,-57,44,ink);
    dot(c,0,-57,38,trim);
    dot(c,0,-57,32,t.flash?"white":skin.shade);
    for (let i=0;i<12;i++) {
      const angle=i*Math.PI/6;
      dot(c,Math.sin(angle)*26,-57+Math.cos(angle)*26,2.3,paper);
    }
    facet(c,paper,[-3,-77,3,-77,3,-57,17,-49,14,-44,-3,-55]);
    dot(c,0,-57,5,skin.gem);
    box(c,85,-169,7,88,ink);
    dot(c,88,-171,7,trim,3);
    const wave=Math.sin(world.state.time*4+side)*6;
    facet(c,ink,[86,-167,168,-157+wave,152,-131+wave,164,-105+wave,86,-116]);
    facet(c,t.flash?"white":skin.body,[92,-161,159,-153+wave,144,-131+wave,155,-112+wave,92,-121]);
    label(c,side?"二":"一",119,-140+wave/2,32,paper);
    if (side===0 && world.sidebar.claimed) {
      dot(c,88,-171,23,ink);
      label(c,"★",88,-171,38,art.gold);
    }
    c.restore();
  }
  function drawTowerHealth(c,side) {
    const t=world.state.towers[side], skin=towerSkins[side];
    const ratio=Math.max(0,Math.min(1,t.hp/world.state.limit));
    const x=t.x, y=fieldY(t.y)-219;
    const danger=ratio>0 && ratio<=0.25;
    const incoming=side===0 && world.state.towerThreat;
    if ((danger || incoming) && world.state.phase==="playing") {
      const pulse=0.5+0.5*Math.sin(world.state.time*6);
      const glow=danger?"rgba(255,79,42,":"rgba(255,196,54,";
      box(c,x-180,y-48,360,95,glow+(0.42+0.55*pulse)+")",26);
      const warning=side?"可攻":danger?"告急":"回防";
      box(c,x-316,y-34,124,68,danger?"#ab3322":ink,18);
      label(c,warning,x-254,y,38,paper);
    }
    box(c,x-171,y-39,342,77,ink,20);
    label(c,skin.name,x-105,y-11,33,skin.edge);
    label(c,Number(t.hp.toFixed(2))+" / "+world.state.limit,x+51,y-11,37,paper,207);
    box(c,x-154,y+14,308,14,"#445264");
    box(c,x-154,y+14,308*ratio,14,side?enemyLife:ratio<=0.25?"#ff9135":skin.edge);
    for (let i=1;i<10;i++) box(c,x-155+i*30.8,y+14,2,14,ink);
  }

  return {field,drawTower,drawTowerHealth};
};
