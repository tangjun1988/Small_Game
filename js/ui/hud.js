module.exports = function createHud({C,world,art,desk,keys,levels,zone,input,validAim,drawStudent,looks}) {
  const {ink,paper,blue,gold,box,dot,label,fieldY,facet}=art;
  const modern=C.visual.v17Hud;
  const T=art.theme.colors;
  const buttons=keys.map((key,i)=>({
    key, x:i<4?20+i*263:20+(i-4)*351, y:i<4?1600:1740, w:i<4?251:339, h:128
  }));
  const menu=[];
  levels.forEach((id,i)=>menu.push({x:112+i*218,y:818,w:202,h:122,id,type:"level"}));
  C.towerOptions.forEach((id,i)=>menu.push({x:112+i*290,y:1080,w:274,h:114,id,type:"hp"}));
  menu.push({x:176,y:1326,w:728,h:146,type:"start"});
  const settingsButton={x:28,y:30,w:216,h:82,text:"设置",action:"pause"};
  const pauseButtons=[
    {x:220,y:894,w:640,h:130,text:"继续战斗",action:"resume"},
    {x:220,y:1210,w:640,h:130,text:"人物简介",action:"profiles"},
    {x:220,y:1052,w:640,h:130,text:"回到主界面",action:"menu"}
  ];
  const results=[
    {x:94,y:1260,w:236,h:122,text:"退出",action:"exit"},
    {x:352,y:1260,w:254,h:122,text:"选择模式",action:"menu"},
    {x:628,y:1260,w:358,h:122,text:"继续",action:"next"}
  ];
  const battleControls=[settingsButton,...buttons];
  function area(c,x,y,skill) {
    c.save();
    c.globalAlpha*=0.23;
    dot(c,x,y,skill.radius,skill.color);
    c.restore();
    c.beginPath();
    if (typeof c.setLineDash==="function") c.setLineDash([25,14]);
    c.arc(x,y,skill.radius,0,Math.PI*2);
    c.strokeStyle=skill.color;
    c.lineWidth=7;
    c.stroke();
    if (typeof c.setLineDash==="function") c.setLineDash([]);
    dot(c,x,y,11,skill.color,3);
  }
  // 抛物线从我方钟楼的旗杆顶端出发，旗杆朝速度方向旋转。
  function flagPath(c,x,y,t,preview) {
    const dx=x-628, dy=y-(fieldY(world.state.towers[0].y)-171);
    const height=Math.min(280,Math.hypot(dx,dy)*0.38,y*0.65);
    const px=k=>x-dx*(1-k);
    const py=k=>y-dy*(1-k)-4*height*k*(1-k);
    for (let i=0;i<=30;i++) {
      const k=i/30;
      if (preview || (k<t && k>t-0.45)) dot(c,px(k),py(k),preview?5:9*(1-(t-k)/0.45),paper);
    }
    if (preview) return;
    c.save();
    c.translate(px(t),py(t));
    c.rotate(Math.atan2(dy-4*height*(1-2*t),dx));
    box(c,-117,-5,114,10,gold,4,3);
    facet(c,ink,[14,0,-16,-16,-11,0,-16,16]);
    facet(c,paper,[7,0,-10,-9,-6,0,-10,9]);
    facet(c,ink,[-24,4,-24,61,-126,45,-100,22,-120,4]);
    facet(c,blue,[-31,7,-31,53,-112,42,-92,22,-106,7]);
    label(c,"一",-65,29,35,paper);
    c.restore();
  }
  function drawEffects(c) {
    for (const e of world.state.effects) {
      const skill=C.skills[e.key];
      c.save();
      if (e.age<e.flight) {
        area(c,e.x,e.y,skill);
        flagPath(c,e.x,e.y,e.age/e.flight,false);
      } else {
        const t=(e.age-e.flight)/0.65;
        c.globalAlpha=1-t;
        area(c,e.x,e.y,skill);
        for (let i=0;i<8;i++) {
          const angle=i*Math.PI/4;
          const x=e.x+Math.cos(angle)*skill.radius*t;
          const y=e.y+Math.sin(angle)*skill.radius*t;
          label(c,e.key==="heal"?"+":e.key==="frost"?"↓":"✦",x,y,52,skill.color);
        }
      }
      c.restore();
    }
  }
  function drawDeployment(c) {
    const drag=input.drag;
    if (!drag || world.state.phase!=="playing") return;
    const skill=C.skills[drag.key];
    const valid=validAim(drag.key,drag.x,drag.y);
    const x=Math.max(85,Math.min(995,drag.x)), y=Math.max(100,Math.min(1550,drag.y));
    if (skill) {
      if (valid) {
        if (drag.key==="flag") flagPath(c,x,y,0,true);
        area(c,x,y,skill);
      }
      const top=y<850?1300:420;
      box(c,320,top,440,63,ink,18);
      label(c,valid?"松手释放 · "+skill.name:"拖至操场选择范围",540,top+32,38,paper);
      return;
    }

    box(c,zone.left,zone.top,zone.right-zone.left,zone.bottom-zone.top,"rgba(21,63,77,.36)",28,5);
    if (!valid) {
      box(c,319,zone.top-72,442,60,ink,18);
      label(c,"拖到亮区内出发",540,zone.top-42,37,paper);
    }
    if (valid) {
      c.save();
      c.translate(x,y);
      drawStudent(c,{key:drag.key,side:0},looks[drag.key],blue,0);
      c.restore();
    } else {
      dot(c,x,y,39,ink,4);
      label(c,"×",x,y,52,"#ffada0");
    }
  }
  const gift={x:176,y:1556,w:728,h:112,action:"gift"};
  const giftMenu=menu.concat(gift);
  const dialog=[
    {x:198,y:1030,w:684,h:124,action:"visit"},
    {x:300,y:1170,w:480,h:104,action:"dismiss"}
  ];
  function menuOptions() {
    const s=world.sidebar;
    if (!s.available) return menu;
    return s.open ? dialog : giftMenu;
  }
  function drawGift(c) {
    const s=world.sidebar;
    if (!s.available) return;
    if (modern) desk.action(c,gift,"",input.pressed===gift,false,true);
    else box(c,gift.x,gift.y,gift.w,gift.h,ink,28);
    label(c,s.claimed?"★  金星队旗已装备":s.returned?"★  领取金星队旗":"★  侧边栏礼包",540,1612,46,gold);
    if (!s.open) return;
    box(c,0,0,1080,1920,"rgba(15,33,54,0.65)");
    if (modern) desk.notebook(c,112,606,856,714);
    else box(c,112,606,856,714,paper,42,9);
    label(c,"侧边栏礼包",540,700,68);
    label(c,"★  金星队旗  ★",540,803,52,"#a55810");
    label(c,s.claimed?"今日已领取，明天可再来":s.returned?"已从侧边栏返回，点击领取":s.error?"跳转失败，请重试或手动打开侧边栏":"从抖音首页侧边栏打开《下课决胜局》",540,891,39,ink,790);
    label(c,"当天在本机生效 · 仅改变我方旗帜外观",540,960,34,blue);
    const button=dialog[0];
    if (modern) desk.action(c,button,"",false,true,false);
    else box(c,button.x,button.y,button.w,button.h,gold,24,5);
    label(c,s.claimed?"已装备，返回":s.returned?"领取奖励":"去首页侧边栏",540,1092,52);
    label(c,"关闭",540,1222,42);
  }
  function drawMenu(c) {
    if (modern) {
      desk.menuBoard(c,menu,input.pressed);
      return drawGift(c);
    }
    box(c,57,372,966,1176,ink,62);
    box(c,57,350,966,1176,paper,62,10);
    label(c,"下课决胜局",540,516,116);
    label(c,"你在下方 · 90 秒内推倒对方塔，超时比塔血",540,650,41);
    label(c,"对手难度",540,762,46);
    label(c,"双方初始塔血",540,1020,46);
    for (const b of menu) {
      const start=b.type==="start";
      const selected=start || b.id===world.state.level || b.id===world.state.limit;
      const title=start?"开始对战  ▶":b.type==="level"?C.difficulty[b.id].name:b.id;
      box(c,b.x,b.y,b.w,b.h,selected?gold:"#dce9ee",24,6);
      label(c,title,b.x+b.w/2,b.y+b.h/2,start?66:50);
    }
    label(c,"上排拖到己方半场派人 · 下排拖到操场放技能",540,1260,38);
    drawGift(c);
  }
  function drawControls(c) {
    if (modern) desk.shelf(c);
    else box(c,0,1586,1080,334,ink,24);

    for (let i=0;i<buttons.length;i++) {
      const b=buttons[i];
      const skill=C.skills[b.key], r=skill || C.roles[b.key];
      const local=world.state.cds[b.key] || 0;
      const wait=Math.max(skill?0:world.state.global,local);
      const duration=local>=wait?r.cd:C.globalCd;
      const full=!skill && world.state.live>=C.MAX_UNITS;
      const cooling=wait>1e-8 && !full;
      const pressed=input.pressed===b;
      const fill=skill?skill.color:paper;
      if (modern) desk.slot(c,b,i,skill?[T.mint,T.ice,T.bell][i-4]:paper,pressed,cooling || full);
      else {
        box(c,b.x,b.y,b.w,b.h,cooling?"#cedbe4":fill,18);
        if (pressed) box(c,b.x+6,b.y+6,b.w-12,b.h-12,fill,15,6);
      }
      if (modern) {
        const mid=b.x+b.w/2;
        label(c,r.name,mid+(skill?0:10),b.y+(skill?43:56),skill?46:51,ink,b.w-(skill?36:55));
        if (skill) label(c,cooling?(Math.ceil(wait*10)/10).toFixed(1)+" 秒":skill.title,mid,b.y+94,34,T.navy,b.w-38);
        if (cooling) desk.cooldown(c,b,Math.min(1,wait/duration));
        continue;
      }
      const x=b.x+b.w/2;
      // 人物卡只保留名字。冷却时角落画环，详细参数留给暂停页。
      const nameX=!skill && cooling?x-23:x;
      label(c,r.name,nameX,b.y+(skill?36:b.h/2),skill?46:48,ink,b.w-(!skill && cooling?66:12));
      if (cooling) {
        const cx=skill?x-67:b.x+b.w-35, cy=b.y+(skill?93:b.h/2);
        dot(c,cx,cy,24,ink);
        c.beginPath();
        c.arc(cx,cy,18,-Math.PI/2,Math.PI*2*Math.min(1,wait/duration)-Math.PI/2);
        c.strokeStyle=gold;
        c.lineWidth=7;
        c.stroke();
        if (skill) label(c,(Math.ceil(wait*10)/10).toFixed(1)+"秒",x+32,cy,35,ink,130);
      } else if (skill) {
        label(c,skill.title,x,b.y+93,34,"#235697",b.w-16);
      }
    }
    if (world.state.live>=C.MAX_UNITS) label(c,"场上已满",540,1550,45,gold);
  }
  function drawResult(c) {
    if (modern) desk.report(c);
    else {
      box(c,56,498,968,940,paper,48,10);
      label(c,world.state.winner,540,616,86);
    }
    label(c,modern?"一班 · 我方":"我方",575,747,modern?40:49,blue);
    label(c,modern?"二班 · 电脑":"电脑",865,747,modern?40:49,T.brick);
    const rows=["剩余塔血","派出人数","总伤害","最高输出"];
    rows.forEach((title,i)=>label(c,title,251,842+i*91,45));
    world.state.stats.forEach((stats,side)=>{
      let top=null;
      for (const k in stats.byRole) if (!top || stats.byRole[k]>stats.byRole[top]) top=k;
      const values=[Number(world.state.towers[side].hp.toFixed(2)),stats.count,Number(stats.damage.toFixed(2)),top?(C.roles[top] || C.skills[top]).name:"—"];
      values.forEach((v,i)=>label(c,v,575+side*290,842+i*91,48,ink,267));
    });
    const s=world.state;
    const [ours,theirs]=s.firstTowerHit;
    const first=Math.min(ours===null?Infinity:ours,theirs===null?Infinity:theirs);
    const second=Math.min(C.roundDuration,Math.ceil(first));
    const own=s.towers[0].hp, enemy=s.towers[1].hp;
    let recap;
    if (ours===null && theirs===null) recap="双方都没碰到塔 · 下局试试投旗打散后排";
    else if (own>0 && own<=s.limit/4 && own>enemy) recap="险胜 · 我方塔仅剩 "+Number(own.toFixed(2))+" 点血";
    else if (ours!==null && (theirs===null || ours<theirs))
      recap="第 "+second+" 秒我方塔先失血"+(own>enemy?"，最终反超":" · 下局留人补防");
    else if (ours===theirs) recap="第 "+second+" 秒双方同时打到塔";
    else recap="第 "+second+" 秒首次攻到对方塔"+(own<enemy?"，随后被反超":"");
    if (modern) desk.note(c,108,1163,864,76,own<enemy?T.sun:T.mint);
    else box(c,108,1163,864,76,own<enemy?"#ffe6cf":"#e4f2e9",18);
    label(c,recap,540,1201,36,ink,828);
    for (const button of results) drawAction(c,button);
  }
  function drawAction(c,b) {
    const primary=b.action==="next" || b.action==="resume";
    if (modern) return desk.action(c,b,b.text,input.pressed===b,primary,b===settingsButton || b.action==="exit");
    const dark=b===settingsButton || b.action==="exit" || input.pressed===b;
    box(c,b.x,b.y,b.w,b.h,input.pressed===b?blue:primary?gold:dark?ink:"#dae8f3",21,5);
    label(c,b.text,b.x+b.w/2,b.y+b.h/2,b===settingsButton?42:49,dark?paper:ink,b.w-22);
  }
  const profileButtons=[
    {x:220,y:1480,w:640,h:112,text:"返回设置",action:"back"}
  ];
  const profiles=[
    ["allrounder","长近战","用夹板抢先拍击，跟在体委身后也能打到对手。"],
    ["archer","远程","优先瞄准靠近己方塔的敌人，攻塔有额外伤害。"],
    ["guard","中近战","首次接敌撞退周围对手，适合在前排保护队友。"],
    ["soldier","短近战","跑得快、冷却短，适合紧急回防或追击。"]
  ];
  function drawProfiles(c) {
    if (modern) desk.notebook(c,60,206,960,1510);
    else box(c,60,206,960,1510,paper,46,9);

    label(c,"人物简介与技能",540,292,64);
    profiles.forEach(([key,type,description],i)=>{
      const role=C.roles[key], y=366+i*235;
      if (modern) desk.note(c,98,y,884,215,i%2?T.paper:T.shirt);
      else box(c,98,y,884,215,i%2?"#e1f4e8":"#e2efff",26);
      c.save();
      c.translate(205,y+132);
      c.scale(1.45,1.45);
      drawStudent(c,{key,side:0},looks[key],blue,0);
      c.restore();
      label(c,role.name+" · "+type,627,y+52,45,ink,652);
      label(c,description,627,y+117,32,ink,650);
      label(c,"射程 "+Number((role.range/75).toFixed(2))+" 格   ·   生命 "+role.hp+"   ·   冷却 "+role.cd+" 秒",627,y+177,32,blue,650);
    });
    Object.values(C.skills).forEach((skill,i)=>{
      const x=103+i*296;
      if (modern) desk.note(c,x,1316,282,142,[T.mint,T.ice,T.bell][i]);
      else box(c,x,1316,282,142,skill.color,22,4);
      label(c,skill.name,x+141,1356,40);
      label(c,skill.title,x+141,1418,32,ink,262);
    });
    drawAction(c,profileButtons[0]);
  }
  function drawPause(c) {
    box(c,0,0,1080,1920,modern?T.shade:"rgba(11,28,54,.56)");
    if (input.showProfiles) return drawProfiles(c);
    if (modern) desk.notebook(c,128,628,824,782);
    else box(c,128,628,824,782,paper,48,10);
    label(c,"已暂停",540,740,84);
    label(c,C.difficulty[world.state.level].name+" · 剩余 "+Math.ceil(world.state.timer)+" 秒",540,829,40);
    for (const button of pauseButtons) drawAction(c,button);
  }

  return {
    profileButtons,menuOptions,buttons,area,menu,settingsButton,pauseButtons,results,battleControls,
    drawMenu,drawControls,drawDeployment,drawEffects,drawAction,drawPause,drawResult
  };
};
