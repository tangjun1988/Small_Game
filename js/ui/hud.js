module.exports = function createHud({C,world,art,keys,levels,zone,input,validAim,drawStudent,looks}) {
  const {ink,paper,blue,gold,box,dot,label,fieldY,facet}=art;
  const buttons=keys.map((key,i)=>({
    key, x:i<4?20+i*263:20+(i-4)*351, y:i<4?1600:1740, w:i<4?251:339, h:128
  }));
  const menu=[];
  levels.forEach((id,i)=>menu.push({x:112+i*218,y:818,w:202,h:122,id,type:"level"}));
  C.towerOptions.forEach((id,i)=>menu.push({x:112+i*290,y:1080,w:274,h:114,id,type:"hp"}));
  menu.push({x:176,y:1326,w:728,h:146,type:"start"});
  const settingsButton={x:38,y:30,w:216,h:82,text:"设置",action:"pause"};
  const pauseButtons=[
    {x:220,y:894,w:640,h:130,text:"继续战斗",action:"resume"},
    {x:220,y:1052,w:640,h:130,text:"回到主界面",action:"menu"}
  ];
  const results=[
    {x:94,y:1260,w:236,h:122,text:"退出",action:"exit"},
    {x:352,y:1260,w:358,h:122,text:"选择模式",action:"menu"},
    {x:732,y:1260,w:254,h:122,text:"继续",action:"next"}
  ];
  const battleControls=[settingsButton,...buttons];
  function area(c,x,y,skill) {
    c.save();
    c.globalAlpha*=0.23;
    dot(c,x,y,skill.radius,skill.color);
    c.restore();
    c.beginPath();
    c.arc(x,y,skill.radius,0,Math.PI*2);
    c.strokeStyle=skill.color;
    c.lineWidth=7;
    c.stroke();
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
  const roleTips={
    allrounder:"近战射程最长 · 合册拍击 · 5.5 秒再派",
    archer:"优先救塔 · 射程 "+C.roles.archer.range+" · 攻塔伤害 ×"+C.roles.archer.towerRatio,
    guard:"减伤 "+Math.round(C.roles.guard.reduction*100)+"% · 首次接敌撞退周围敌人",
    soldier:"移速最快 · "+C.roles.soldier.cd+" 秒可再派一名"
  };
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
    box(c,119,zone.top-123,842,59,ink,16);
    label(c,roleTips[drag.key],540,zone.top-93,35,paper,812);
    box(c,zone.left,zone.top,zone.right-zone.left,zone.bottom-zone.top,"rgba(21,63,77,.36)",28,5);
    box(c,319,zone.top-63,442,60,ink,18);
    label(c,valid?"松手派出"+C.roles[drag.key].name:"拖到亮区内出发",540,zone.top-33,37,paper);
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
    if (!s.available || s.claimed) return menu;
    return s.open ? dialog : giftMenu;
  }
  function drawGift(c) {
    const s=world.sidebar;
    if (!s.available || s.claimed) return;
    box(c,gift.x,gift.y,gift.w,gift.h,ink,28);
    label(c,s.returned?"★  领取金星队旗":"★  侧边栏礼包",540,1612,46,gold);
    if (!s.open) return;
    box(c,0,0,1080,1920,"rgba(15,33,54,0.65)");
    box(c,112,606,856,714,paper,42,9);
    label(c,"侧边栏礼包",540,700,68);
    label(c,"★  金星队旗  ★",540,803,52,"#a55810");
    label(c,s.returned?"已从侧边栏返回，点击领取":s.error?"跳转失败，请重试或手动打开侧边栏":"从抖音首页侧边栏打开《下课决胜局》",540,891,39,ink,790);
    label(c,"本次游戏内生效 · 仅改变我方旗帜外观",540,960,34,blue);
    const button=dialog[0];
    box(c,button.x,button.y,button.w,button.h,gold,24,5);
    label(c,s.returned?"领取奖励":"去首页侧边栏",540,1092,52);
    label(c,"关闭",540,1222,42);
  }
  function drawMenu(c) {
    box(c,57,372,966,1176,ink,62);
    box(c,57,350,966,1176,paper,62,10);
    label(c,"下课铃响，推塔开战",540,452,43,"#247859");
    label(c,"下课决胜局",540,575,108);
    label(c,"你在下方 · 90 秒内推倒对方塔，超时比塔血",540,680,41);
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
    box(c,0,1590,1080,330,ink);

    for (const b of buttons) {
      const skill=C.skills[b.key], r=skill || C.roles[b.key];
      const wait=Math.max(skill?0:world.state.global,world.state.cds[b.key] || 0);
      const full=!skill && world.state.live>=C.MAX_UNITS;
      box(c,b.x,b.y,b.w,b.h,input.pressed===b?gold:skill?skill.color:paper,18);
      const x=b.x+b.w/2;
      label(c,r.name,x,b.y+40,44,ink,b.w-12);
      const subtitle=skill?r.title:r.title+" · "+r.cd.toFixed(1)+"秒";
      label(c,subtitle,x,b.y+95,skill?34:31,"#2663ac",b.w-16);
      if (wait>1e-8 || full || world.state.phase!=="playing") {
        box(c,b.x,b.y,b.w,b.h,"rgba(16,36,63,0.76)",18);
        if (wait>1e-8 && !full) label(c,wait.toFixed(1)+"s",x,b.y+64,49,paper);
      }
    }
    if (world.state.live>=C.MAX_UNITS) label(c,"场上已满",540,1550,45,gold);
  }
  function drawResult(c) {
    box(c,56,498,968,940,paper,48,10);
    label(c,world.state.winner,540,616,86);
    label(c,"我方",575,757,49,blue);
    label(c,"电脑",865,757,49,"#995118");
    const rows=["剩余塔血","派出人数","总伤害","最高输出"];
    rows.forEach((title,i)=>label(c,title,251,866+i*105,45));
    world.state.stats.forEach((stats,side)=>{
      let top=null;
      for (const k in stats.byRole) if (!top || stats.byRole[k]>stats.byRole[top]) top=k;
      const values=[Number(world.state.towers[side].hp.toFixed(2)),stats.count,Number(stats.damage.toFixed(2)),top?(C.roles[top] || C.skills[top]).name:"—"];
      values.forEach((v,i)=>label(c,v,575+side*290,866+i*105,48,ink,267));
    });
    for (const button of results) drawAction(c,button);
  }
  function drawAction(c,b) {
    const primary=b.action==="next" || b.action==="resume";
    const dark=b===settingsButton || b.action==="exit";
    box(c,b.x,b.y,b.w,b.h,input.pressed===b?blue:primary?gold:dark?ink:"#dae8f3",21,5);
    label(c,b.text,b.x+b.w/2,b.y+b.h/2,b===settingsButton?42:49,dark || input.pressed===b?paper:ink,b.w-22);
  }
  function drawPause(c) {
    box(c,0,0,1080,1920,"rgba(11,28,54,.56)");
    box(c,128,628,824,658,paper,48,10);
    label(c,"已暂停",540,740,84);
    label(c,C.difficulty[world.state.level].name+" · 剩余 "+Math.ceil(world.state.timer)+" 秒",540,829,40);
    for (const button of pauseButtons) drawAction(c,button);
  }

  return {
    menuOptions,buttons,area,menu,settingsButton,pauseButtons,results,battleControls,
    drawMenu,drawControls,drawDeployment,drawEffects,drawAction,drawPause,drawResult
  };
};
