const C = require("./config.js");
const playerRoles=["allrounder","archer","guard","soldier"];
const keys=playerRoles.concat(Object.keys(C.skills));
const levels = Object.keys(C.difficulty);
const bins = Array.from({length: 2}, () => Array.from({length: 10}, () => []));
const freeUnits = [], freeTexts = [];
let state, background, pressed;
let level = "normal", hp = C.towerHP;
function setDifficulty(value) {
  if (state.phase === "menu" && levels.includes(value)) level = state.level = value;
}
function setTowerHP(value) {
  if (state.phase === "menu" && C.towerOptions.includes(value)) hp = state.limit = value;
}
function resetRound() {
  if (state) {
    freeUnits.push(...state.units);
    freeTexts.push(...state.texts);
  }
  cancelTouch();
  state = {
    phase:"countdown", paused:false, level, limit:hp, time:0, timer:C.countdown,
    towers:C.towerY.map(y => ({x:540,y,hp,flash:0,pending:0})),
    units:[], texts:[], effects:[], live:0, cds:{}, global:0,
    stats:[0,1].map(() => ({count:0, damage:0, byRole:{}})),
    nextAI:C.difficulty[level].interval, nextWave:C.difficulty[level].wave || Infinity,
    usedBurstCounter:false, nextSample:0, counter:null, winner:null
  };
}
function spawn(side, key, point) {
  if (state.live >= C.MAX_UNITS) return false;
  const role = C.roles[key], mode = C.difficulty[level];
  const maxHP = role.hp * (side ? mode.hp : 1);
  const dir = side ? 1 : -1;
  const unit = freeUnits.pop() || {};
  Object.assign(unit, {
    side,key,role,dir,maxHP,hp:maxHP,damage:role.damage * (side ? mode.damage : 1),
    x:point ? point.x : 240 + Math.random()*600,
    y:point ? C.towerY[1]+(point.y-274)*(C.towerY[0]-C.towerY[1])/1202 : C.towerY[side]+dir*C.spawnOffset,
    attackInterval:1/role.rate, attackCd:0, slowUntil:0, skillSlowUntil:0, healTimer:0,
    buffUntil:0, chargeDone:false, slide:0, arrow:null, impact:null,
    death:0, flash:0, moving:true, pending:0
  });
  state.units.push(unit);
  state.stats[side].count++;
  state.live++;
  return true;
}
function spawnPlayerUnit(key,point) {
  if (state.paused || state.phase !== "playing" || !playerRoles.includes(key) || state.global>1e-8 || state.cds[key]>1e-8) return false;
  const count=C.roles[key].count || 1;
  if (state.live+count>C.MAX_UNITS) return false;
  if (count===2) {
    const x=Math.max(165,Math.min(915,point?point.x:240+Math.random()*600));
    const y=point?point.y:fieldY(C.towerY[0]-C.spawnOffset);
    spawn(0,key,{x:x-35,y});
    spawn(0,key,{x:x+35,y:y+10});
  } else spawn(0,key,point);
  state.global = C.globalCd;
  state.cds[key] = C.roles[key].cd;
  return true;
}
function sample() {
  const positions = [];
  let ranged=0, guards=0, injured=0, advanced=false;
  for (const u of state.units) {
    if (u.hp<=0) continue;
    if (u.side) {
      if (u.hp<u.maxHP/2) injured++;
    } else {
      positions.push(u.y);
      if (u.role.range>100 && u.key!=="allrounder") ranged++;
      if (u.key==="guard") guards++;
      if (u.y<960) advanced=true;
    }
  }
  positions.sort((a,b)=>a-b);
  if (ranged>=3) return "guard";
  if (guards>=2) return "burst";
  for (let i=C.clusterCount-1;i<positions.length;i++) {
    if (positions[i]-positions[i-C.clusterCount+1]<=C.clusterRadius) return "burst";
  }
  if (advanced) return "controller";
  if (injured>=3) return "support";
  return null;
}
function chooseAiRole() {
  const mode=C.difficulty[level];
  if (!mode.counter) return mode.pool[Math.floor(Math.random()*mode.pool.length)];
  // 标准局只允许一次针对密集阵型的池外补位。
  if (level==="normal" && state.counter==="burst" && !state.usedBurstCounter &&
      mode.pool && !mode.pool.includes("burst") && Math.random()<mode.counter) {
    state.usedBurstCounter=true;
    return "burst";
  }
  if (state.counter && (!mode.pool || mode.pool.includes(state.counter)) && Math.random()<mode.counter) return state.counter;
  let roll=Math.random()*100;
  for (const key in C.weights) {
    roll-=C.weights[key];
    if (roll<0) return key;
  }
  return "soldier";
}
function ai() {
  const mode=C.difficulty[level];
  if (state.time+1e-8>=state.nextSample) {
    state.counter=sample();
    state.nextSample+=C.sampleInterval;
  }
  if (state.time+1e-8>=state.nextAI) {
    spawn(1,chooseAiRole());
    state.nextAI+=mode.interval;
  }
  if (state.time+1e-8>=state.nextWave) {
    for (let i=0;i<mode.waveSize;i++) spawn(1,chooseAiRole());
    state.nextWave+=mode.wave;
  }
}

// 单线以纵向距离判断攻击，横向散开仅用于显示。
function bucket(y) { return Math.floor(y/192); }
function indexUnits() {
  for (const side of bins) for (const bin of side) bin.length=0;
  for (const u of state.units) if (u.hp>0) bins[u.side][bucket(u.y)].push(u);
}
function findTarget(u) {
  const enemies=bins[1-u.side], range=u.role.range;
  let best=Infinity, target=null;
  const end=Math.min(9,bucket(u.y+range));
  for (let i=Math.max(0,bucket(u.y-range));i<=end;i++) {
    for (const enemy of enemies[i]) {
      const distance=Math.abs(enemy.y-u.y);
      if (distance>range) continue;
      const score=u.key==="archer" ? Math.abs(enemy.y-C.towerY[u.side]) : distance;
      if (score<best) { best=score; target=enemy; }
    }
  }
  return target;
}
function restore(u,amount) {
  u.hp=Math.min(u.maxHP,u.hp+amount);
}
function heal(u,dt) {
  const r=u.role;
  if (!r.period) return;

  u.healTimer+=dt;
  if (u.healTimer<r.period) return;
  u.healTimer-=r.period;

  const row=bucket(u.y);
  for (let i=Math.max(0,row-1);i<=Math.min(9,row+1);i++) {
    for (const friend of bins[u.side][i]) {
      if (friend!==u && Math.hypot(friend.x-u.x,friend.y-u.y)<=r.radius) restore(friend,r.heal);
    }
  }
}
function record(u,target,value) {
  if (target.pending>=target.hp) return;
  const dealt=Math.min(value,target.hp-target.pending);
  const stats=state.stats[u.side];
  stats.damage+=dealt;
  stats.byRole[u.key]=(stats.byRole[u.key] || 0)+dealt;
  target.pending+=value;
}
function hit(u,target,amount) {
  const value=amount*(1-(target.role.reduction || 0));
  record(u,target,value);
  if (value>=12) floatText(target,value);
}
function floatText(target,value) {
  const f=freeTexts.pop() || {};
  Object.assign(f,{x:target.role?target.x:target.x+(target.y<960?150:-150),y:fieldY(target.y)+(target.role?-80:4),life:0.6,text:(value<0?"+":"-")+Number(Math.abs(value).toFixed(2))});
  state.texts.push(f);
}
const aura=C.roles.allrounder.aura;
const knockbacks=new Map();
function inAura(u,x,y) {
  return !u.side && u.hp>0 && !u.role.aura && Math.hypot(u.x-x,fieldY(u.y)-y)<=aura.radius;
}
function boostTeam() {
  for (const leader of state.units) {
    if (leader.side || !leader.role.aura || leader.hp<=0) continue;
    const y=fieldY(leader.y);
    for (const friend of state.units) {
      if (inAura(friend,leader.x,y)) friend.buffUntil=state.time+0.2;
    }
  }
}
function charge(u,target) {
  const rule=u.role.charge;
  u.chargeDone=true;
  u.impact={x:target.x,y:fieldY(target.y),time:state.time};
  const row=bucket(target.y);
  for (let i=Math.max(0,row-1);i<=Math.min(9,row+1);i++) {
    for (const e of bins[target.side][i]) {
      // 单线近战允许命中不同横坐标的主目标，溅射按落点测距。
      if (Math.hypot(e.x-target.x,e.y-target.y)>rule.radius) continue;
      hit(u,e,u.damage*rule.damageRatio);
      knockbacks.set(e,(knockbacks.get(e)||0)+u.dir*rule.knockback);
    }
  }
}
function resolveCharges() {
  knockbacks.forEach((dy,e)=>{
    const old=e.y;
    e.y=Math.max(C.towerY[1]+20,Math.min(C.towerY[0]-20,e.y+dy));
    e.slide+=fieldY(old)-fieldY(e.y);
    e.flash=0.12;
  });
  knockbacks.clear();
}
function attack(u,target) {
  const boosted=target.role && u.buffUntil>state.time;
  u.attackCd+=u.attackInterval/(boosted?1+aura.rateBonus:1);
  if (u.key==="archer") {
    u.arrow={x:u.x,y:fieldY(u.y)-20,tx:target.x,ty:fieldY(target.y)-24,time:state.time};
  }
  if (!target.role) {
    record(u,target,u.damage);
    floatText(target,u.damage);
    return;
  }
  hit(u,target,u.damage);
  if (u.role.charge && !u.chargeDone) charge(u,target);
  if (u.key==="controller") target.slowUntil=state.time+u.role.duration;
  if (u.key==="burst") {
    const row=bucket(target.y);
    for (let i=Math.max(0,row-1);i<=Math.min(9,row+1);i++) {
      for (const e of bins[target.side][i]) {
        if (e!==target && Math.hypot(e.x-target.x,e.y-target.y)<=u.role.radius) hit(u,e,u.damage*u.role.splash);
      }
    }
  }
}

function settle(target) {
  target.flash=Math.max(0,target.flash-state.step);
  if (!target.pending) return;
  target.hp=Math.max(0,target.hp-target.pending);
  target.flash=target.role ? 0.12 : 0.15;
  target.pending=0;

}
function battle(dt) {
  indexUnits();
  boostTeam();
  
  for (const u of state.units) {
    if (u.hp<=0) continue;
    u.slide*=Math.max(0,1-dt*22);
    heal(u,dt);
    u.attackCd=Math.max(-dt,u.attackCd-dt);
    const enemy=findTarget(u);
    const tower=state.towers[1-u.side];
    const target=enemy || (Math.abs(u.y-tower.y)<=u.role.range ? tower : null);
    u.moving=!target || (!!enemy && u.role.range<=100 && Math.abs(enemy.y-u.y)>54);
    if (target && u.attackCd<=1e-8) {

      attack(u,target);
    }
  }
  for (const u of state.units) {
    if (u.hp<=0) continue;
    settle(u);
    if (u.hp<=0) {
      u.death=0.25;
      state.live--;
    } else if (u.moving) {

      const reduction=u.skillSlowUntil>state.time ? C.skills.frost.slow : 0;
      const slow=1-Math.max(reduction,u.slowUntil>state.time?C.roles.controller.slow:0);
      u.y+=u.dir*u.role.speed*slow*dt;
    }
  }
  resolveCharges();
  for (const tower of state.towers) settle(tower);

}
function update(dt) {
  const s=state;
  if (s.paused || s.phase==="menu" || s.phase==="result") return;
  s.timer-=dt;
  if (s.phase==="countdown") {
    if (s.timer<=1e-8) { s.phase="playing"; s.timer=C.roundDuration; }
    return;
  }
  s.time+=dt;
  s.step=dt;
  s.global=Math.max(0,s.global-dt);
  for (const key of keys) s.cds[key]=Math.max(0,(s.cds[key] || 0)-dt);
  for (let i=s.units.length-1;i>=0;i--) {
    const u=s.units[i];
    if (u.hp<=0 && (u.death-=dt)<=0) freeUnits.push(s.units.splice(i,1)[0]);
  }
  for (let i=s.texts.length-1;i>=0;i--) {
    if ((s.texts[i].life-=dt)<=0) freeTexts.push(s.texts.splice(i,1)[0]);
  }
  ai();
  advanceSkills(dt);
  battle(dt);
  const a=s.towers[0].hp,b=s.towers[1].hp;
  if (a<=0 || b<=0 || s.timer<=1e-8) {
    cancelTouch();
    s.phase="result";
    s.winner=a===b ? "平局" : a>b ? "我方获胜" : "电脑获胜";
    s.timer=Math.max(0,s.timer);
  }
}

const ink="#162943", paper="#fff9e6", blue="#397cf2", gold="#ffd047";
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
function handleAction(action) {
  if (action==="pause") state.paused=true;
  if (action==="resume") state.paused=false;
  if (action==="next") resetRound();
  if (action==="menu" || action==="exit") {
    resetRound();
    state.phase="menu";
    if (action==="exit" && tt.exitMiniProgram) tt.exitMiniProgram({});
  }
}
const zone={left:130,right:950,top:940,bottom:1190};
let drag=null;
function canPlace(x,y) {
  return x>=zone.left && x<=zone.right && y>=zone.top && y<=zone.bottom;
}
function cancelTouch() {
  pressed=null;
  drag=null;
}
function touch(x,y,action) {
  if (action==="move") {
    if (drag) { drag.x=x; drag.y=y; }
    return;
  }
  const options=state.phase==="menu" ? menu : state.phase==="result" ? results :
    state.paused ? pauseButtons : battleControls;
  const item=options.find(b=>x>=b.x && x<=b.x+b.w && y>=b.y && y<=b.y+b.h);
  if (action===true) {
    cancelTouch();
    if (state.phase==="menu" || (item && item.action)) pressed=item;
    else if (item && state.phase==="playing" &&
             (C.skills[item.key] || (state.live+(C.roles[item.key].count || 1)<=C.MAX_UNITS && state.global<=1e-8)) && !(state.cds[item.key]>1e-8)) {
      pressed=item;
      drag={x,y,key:item.key};
    }
    return;
  }
  const choice=pressed;
  cancelTouch();
  if (!choice) return;
  if (choice.action && choice===item) handleAction(choice.action);
  else if (choice.key) {
    if (C.skills[choice.key]) castSkill(choice.key,x,y);
    else if (canPlace(x,y)) spawnPlayerUnit(choice.key,{x,y});
  } else if (choice===item && state.phase==="menu") {
    if (item.type==="level") setDifficulty(item.id);
    else if (item.type==="hp") setTowerHP(item.id);
    else resetRound();
  }
}
function validAim(key,x,y) {
  return C.skills[key] ? x>=78 && x<=1002 && y>=175 && y<=1550 : canPlace(x,y);
}
function castSkill(key,x,y) {
  const skill=C.skills[key];
  if (state.phase!=="playing" || state.cds[key]>1e-8 || !validAim(key,x,y)) return;
  state.cds[key]=skill.cd;
  const effect={key,x,y,age:0,flight:skill.flight || 0};
  state.effects.push(effect);
  if (!effect.flight) applySkill(effect);
}
function applySkill(effect) {
  const {key,x,y}=effect, skill=C.skills[key];
  for (const u of state.units) {
    if (u.hp<=0 || u.side!==(key==="heal"?0:1)) continue;
    if (Math.hypot(u.x-x,fieldY(u.y)-y)>skill.radius) continue;
    if (key==="heal") {
      const before=u.hp;
      restore(u,skill.amount);
      if (u.hp>before) floatText(u,before-u.hp);
    } else if (key==="frost") {
      u.skillSlowUntil=state.time+skill.duration;
    } else {
      hit({key,side:0},u,skill.damage);
    }
  }
}
function advanceSkills(dt) {
  const effects=state.effects;
  for (let i=effects.length-1;i>=0;i--) {
    const e=effects[i];
    const previous=e.age;
    e.age+=dt;
    if (previous<e.flight && e.age>=e.flight) applySkill(e);
    if (e.age>=e.flight+0.65) effects.splice(i,1);
  }
}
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
  const dx=x-628, dy=y-(fieldY(state.towers[0].y)-171);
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
  for (const e of state.effects) {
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
  if (!drag || state.phase!=="playing") return;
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
  if (valid && drag.key==="allrounder") {
    auraRing(c,x,y,true);
    for (const u of state.units) {
      if (inAura(u,x,y)) dot(c,u.x,fieldY(u.y)-88,13,gold,4);
    }
  }
  box(c,zone.left,zone.top,zone.right-zone.left,zone.bottom-zone.top,"rgba(21,63,77,.36)",28,5);
  box(c,319,zone.top-63,442,60,ink,18);
  label(c,valid?"松手派出"+C.roles[drag.key].name:"拖到亮区内出发",540,zone.top-33,37,paper);
  dot(c,x,y,46,valid?"#86ffbc":"#ffada0",6);
  dot(c,x,y,33,ink);
  label(c,valid?C.roles[drag.key].name[0]:"×",x,y,42,paper);
}
function key(value) {
  if (/^[1-4]$/.test(value)) spawnPlayerUnit(keys[Number(value)-1]);
}
function paint(c,color,line) {
  c.fillStyle=color;
  c.fill();
  if (line) { c.lineWidth=line; c.strokeStyle=ink; c.stroke(); }
}
function box(c,x,y,w,h,color,r=0,line=0) {
  if (!r) {
    c.fillStyle=color;
    c.fillRect(x,y,w,h);
    return;
  }
  c.beginPath();
  c.moveTo(x+r,y);
  c.arcTo(x+w,y,x+w,y+h,r);
  c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r);
  c.arcTo(x,y,x+w,y,r);
  c.closePath();
  paint(c,color,line);
}
function dot(c,x,y,r,color,line=0) {
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  paint(c,color,line);
}
function label(c,t,x,y,size,color=ink,width=1020) {
  c.font="bold "+size+"px sans-serif";
  c.textAlign="center";
  c.textBaseline="middle";
  c.fillStyle=color;
  c.fillText(String(t),x,y,width);
}
// 仅映射显示位置，出兵和射程仍使用原始对战坐标。
function fieldY(y) {
  return 274+(y-C.towerY[1])*1202/(C.towerY[0]-C.towerY[1]);
}
function field(c) {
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
function init(canvas) {
  background=tt.createOffscreenCanvas({type:"2d",width:1080,height:1920});
  background.width=1080;
  background.height=1920;
  field(background.getContext("2d"));
  resetRound();
  state.phase="menu";
}

function drawMenu(c) {
  box(c,57,372,966,1176,ink,62);
  box(c,57,350,966,1176,paper,62,10);
  label(c,"校园运动会   /   个人赛",540,452,43,"#247859");
  label(c,"班级推塔大战",540,575,108);
  label(c,"你在下方 · 90 秒内推倒对方塔，超时比塔血",540,680,41);
  label(c,"对手难度",540,762,46);
  label(c,"双方初始塔血",540,1020,46);
  for (const b of menu) {
    const start=b.type==="start";
    const selected=start || b.id===level || b.id===hp;
    const title=start?"开始对战  ▶":b.type==="level"?C.difficulty[b.id].name:b.id;
    box(c,b.x,b.y,b.w,b.h,selected?gold:"#dce9ee",24,6);
    label(c,title,b.x+b.w/2,b.y+b.h/2,start?66:50);
  }
  label(c,"上排拖到己方半场派人 · 下排拖到操场放技能",540,1260,38);
}
// 塔身以塔的逻辑坐标为原点，血条独立于受击抖动。
function facet(c,color,points) {
  c.beginPath();
  c.moveTo(points[0],points[1]);
  for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  c.closePath();
  paint(c,color);
}
const towerSkins=[
  {body:"#3565bd",shade:"#183979",edge:"#78cdff",gem:"#49deff",name:"我方"},
  {body:"#c45625",shade:"#822e21",edge:"#ffb636",gem:"#ffe66a",name:"电脑"}
];
function drawTower(c,side) {
  const t=state.towers[side], skin=towerSkins[side];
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
  const wave=Math.sin(state.time*4+side)*6;
  facet(c,ink,[86,-167,168,-157+wave,152,-131+wave,164,-105+wave,86,-116]);
  facet(c,t.flash?"white":skin.body,[92,-161,159,-153+wave,144,-131+wave,155,-112+wave,92,-121]);
  label(c,side?"二":"一",119,-140+wave/2,32,paper);
  c.restore();
}
function drawTowerHealth(c,side) {
  const t=state.towers[side], skin=towerSkins[side];
  const ratio=Math.max(0,Math.min(1,t.hp/state.limit));
  const x=t.x, y=fieldY(t.y)-219;
  box(c,x-171,y-39,342,77,ink,20);
  label(c,skin.name,x-105,y-11,33,skin.edge);
  label(c,Math.ceil(t.hp)+" / "+state.limit,x+51,y-11,37,paper,207);
  box(c,x-154,y+14,308,14,"#445264");
  box(c,x-154,y+14,308*ratio,14,ratio<=0.25?"#ff5647":skin.edge);
  for (let i=1;i<10;i++) box(c,x-155+i*30.8,y+14,2,14,ink);
}
const tags=[];
function auraRing(c,x,y,preview) {
  c.save();
  c.globalAlpha=preview?0.23:0.10;
  dot(c,x,y,aura.radius,gold);
  c.globalAlpha=preview?1:0.65;
  c.beginPath();
  c.arc(x,y,aura.radius,0,Math.PI*2);
  c.strokeStyle=gold;
  c.lineWidth=preview?7:4;
  c.stroke();
  c.restore();
}
function drawRoleEffects(c) {
  for (const u of state.units) {
    if (u.arrow && state.time-u.arrow.time<0.18) {
      const a=u.arrow;
      c.save();
      c.globalAlpha=1-(state.time-a.time)/0.18;
      c.translate(a.x,a.y);
      c.rotate(Math.atan2(a.ty-a.y,a.tx-a.x));
      const length=Math.hypot(a.ty-a.y,a.tx-a.x);
      box(c,0,-2,length,4,"white");
      facet(c,"white",[length,0,length-26,-11,length-20,0,length-26,11]);
      c.restore();
    }
    if (u.impact && state.time-u.impact.time<0.22) {
      const a=u.impact, t=(state.time-a.time)/0.22;
      c.save();
      c.globalAlpha=1-t;
      c.beginPath();
      c.arc(a.x,a.y,34+82*t,u.dir>0?0:Math.PI,u.dir>0?Math.PI:Math.PI*2);
      c.strokeStyle="white";
      c.lineWidth=12;
      c.stroke();
      c.restore();
    }
  }
}
function drawUnits(c) {
  tags.length=0;
  for (const u of state.units) {
    if (u.hp>0 && !u.side && u.role.aura) auraRing(c,u.x,fieldY(u.y),false);
  }
  for (const u of state.units) {
    const step=u.moving?Math.sin(state.time*16+u.x)*9:0;
    const color=u.flash?"white":u.side?gold:blue;
    c.save();
    c.translate(u.x,fieldY(u.y)+u.slide);
    if (u.impact && state.time-u.impact.time<0.16) c.rotate(-u.dir*0.32);
    if (u.hp<=0) {
      c.globalAlpha=u.death*4;
      c.scale(u.death*4,u.death*4);
    }
    if (u.flash) c.rotate(-u.dir*u.flash*2);
    for (const side of [-1,1]) {
      box(c,side*16-10,16+step*side,21,26,ink,9);
      dot(c,side*31,6-step*side,11,"#ffce99",4);
    }
    box(c,-26,-12,52,40,color,11,6);
    label(c,u.role.name[0],0,10,27,u.side||u.flash?ink:paper);
    dot(c,0,-27,32,u.flash?"white":"#ffdbac",6);
    box(c,-33,-60,66,24,ink,12);
    box(c,-34,-43,68,10,color,4);
    dot(c,-12,-23,4,ink);
    dot(c,12,-23,4,ink);
    if (u.key==="guard") box(c,18,-15,44,55,paper,9,6);
    if (Math.max(u.slowUntil,u.skillSlowUntil)>state.time) box(c,-24,44,48,6,"#afeaff");
    c.restore();
    if (u.hp<=0) continue;
    if (u.buffUntil>state.time) dot(c,u.x,fieldY(u.y)-88,10,gold,3);
    if (u.hp<u.maxHP) {
      const ratio=u.hp/u.maxHP;
      box(c,u.x-22,fieldY(u.y)-74,44,6,"#333740");
      box(c,u.x-22,fieldY(u.y)-74,44*ratio,6,ratio<0.3?"#f34137":ratio<0.6?gold:"#76ff67");
    }
  }
  for (let i=state.units.length-1;i>=0 && tags.length<6;i--) {
    const u=state.units[i];
    if (u.hp<=0 || fieldY(u.y)<490 || fieldY(u.y)>1270) continue;
    if (tags.some(t=>Math.abs(t.x-u.x)<165 && Math.abs(fieldY(t.y)-fieldY(u.y))<54)) continue;
    tags.push(u);
    box(c,u.x-80,fieldY(u.y)-132,160,48,paper,15,4);
    label(c,u.role.name,u.x,fieldY(u.y)-108,35,ink,148);
  }
}
function drawTexts(c) {
  for (const f of state.texts) {
    c.globalAlpha=f.life/0.6;
    label(c,f.text,f.x,f.y-40*(1-c.globalAlpha),48,f.text[0]==="+"?"#095239":"#952231");
  }
  c.globalAlpha=1;
}
function drawControls(c) {
  box(c,0,1590,1080,330,ink);

  for (const b of buttons) {
    const skill=C.skills[b.key], r=skill || C.roles[b.key];
    const wait=Math.max(skill?0:state.global,state.cds[b.key] || 0);
    const full=!skill && state.live+(r.count || 1)>C.MAX_UNITS;
    box(c,b.x,b.y,b.w,b.h,pressed===b?gold:skill?skill.color:paper,18);
    const x=b.x+b.w/2;
    label(c,r.name,x,b.y+40,44,ink,b.w-12);
    label(c,r.title,x,b.y+95,34,"#2663ac");
    if (wait>1e-8 || full || state.phase!=="playing") {
      box(c,b.x,b.y,b.w,b.h,"rgba(16,36,63,0.76)",18);
      if (wait>1e-8 && !full) label(c,wait.toFixed(1)+"s",x,b.y+64,49,paper);
    }
  }
  if (state.live>=C.MAX_UNITS) label(c,"场上已满",540,1550,45,gold);
}
function drawResult(c) {
  box(c,56,498,968,940,paper,48,10);
  label(c,state.winner,540,616,86);
  label(c,"我方",575,757,49,blue);
  label(c,"电脑",865,757,49,"#995118");
  const rows=["剩余塔血","派出人数","总伤害","最高输出"];
  rows.forEach((title,i)=>label(c,title,251,866+i*105,45));
  state.stats.forEach((stats,side)=>{
    let top=null;
    for (const k in stats.byRole) if (!top || stats.byRole[k]>stats.byRole[top]) top=k;
    const values=[Math.ceil(state.towers[side].hp),stats.count,Number(stats.damage.toFixed(2)),top?(C.roles[top] || C.skills[top]).name:"—"];
    values.forEach((v,i)=>label(c,v,575+side*290,866+i*105,48,ink,267));
  });
  for (const button of results) drawAction(c,button);
}
function drawAction(c,b) {
  const primary=b.action==="next" || b.action==="resume";
  const dark=b===settingsButton || b.action==="exit";
  box(c,b.x,b.y,b.w,b.h,pressed===b?blue:primary?gold:dark?ink:"#dae8f3",21,5);
  label(c,b.text,b.x+b.w/2,b.y+b.h/2,b===settingsButton?42:49,dark || pressed===b?paper:ink,b.w-22);
}
function drawPause(c) {
  box(c,0,0,1080,1920,"rgba(11,28,54,.56)");
  box(c,128,628,824,658,paper,48,10);
  label(c,"已暂停",540,740,84);
  label(c,C.difficulty[level].name+" · 剩余 "+Math.ceil(state.timer)+" 秒",540,829,40);
  for (const button of pauseButtons) drawAction(c,button);
}
function draw(c) {
  c.drawImage(background,0,0);
  if (state.phase==="menu") return drawMenu(c);
  drawTower(c,1);
  drawTower(c,0);
  drawUnits(c);
  drawRoleEffects(c);
  drawEffects(c);
  box(c,749,30,293,82,ink,24);
  label(c,C.difficulty[level].name+" · "+Math.max(0,Math.ceil(state.timer))+" 秒",895,71,40,paper,268);
  drawControls(c);
  drawTexts(c);
  drawDeployment(c);
  drawTowerHealth(c,1);
  drawTowerHealth(c,0);
  if (state.phase==="countdown") label(c,Math.ceil(state.timer),540,875,152,paper);
  if (state.phase==="result") drawResult(c);
  else if (state.paused) drawPause(c);
  else drawAction(c,settingsButton);
}
module.exports={init,resetRound,setDifficulty,setTowerHP,spawnPlayerUnit,getState:()=>state,update,draw,touch,cancelTouch,key};
