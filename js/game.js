const C = require("./config.js");
const keys = Object.keys(C.roles);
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
  pressed = null;
  state = {
    phase:"countdown", level, limit:hp, time:0, timer:C.countdown,
    towers:C.towerY.map(y => ({x:540,y,hp,flash:0,pending:0})),
    units:[], texts:[], live:0, cds:{}, global:0,
    stats:[0,1].map(() => ({count:0, damage:0, byRole:{}})),
    nextAI:C.difficulty[level].interval, nextWave:C.difficulty[level].wave || Infinity,
    nextSample:0, counter:null, winner:null
  };
}
function spawn(side, key) {
  if (state.live >= C.MAX_UNITS) return false;
  const role = C.roles[key], mode = C.difficulty[level];
  const maxHP = role.hp * (side ? mode.hp : 1);
  const dir = side ? 1 : -1;
  const unit = freeUnits.pop() || {};
  Object.assign(unit, {
    side,key,role,dir,maxHP,hp:maxHP,damage:role.damage * (side ? mode.damage : 1),
    x:240 + Math.random()*600, y:C.towerY[side]+dir*C.spawnOffset,
    attackInterval:1/role.rate, attackCd:0, slowUntil:0, healTimer:0,
    death:0, flash:0, moving:true, pending:0
  });
  state.units.push(unit);
  state.stats[side].count++;
  state.live++;
  return true;
}
function spawnPlayerUnit(key) {
  if (state.phase !== "playing" || !keys.includes(key) || state.global>1e-8 || state.cds[key]>1e-8) return false;
  if (!spawn(0,key)) return false;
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
  if (u.key==="allrounder" && u.hp>u.maxHP/2) { u.healTimer=0; return; }
  u.healTimer+=dt;
  if (u.healTimer<r.period) return;
  u.healTimer-=r.period;
  if (u.key==="allrounder") return restore(u,r.heal);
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
  Object.assign(f,{x:target.x,y:target.role?target.y-80:target.y+37,life:0.6,text:"-"+Number(value.toFixed(2))});
  state.texts.push(f);
}
function attack(u,target) {
  u.attackCd+=u.attackInterval;
  if (!target.role) {
    record(u,target,u.damage);
    floatText(target,u.damage);
    return;
  }
  hit(u,target,u.damage);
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
  
  for (const u of state.units) {
    if (u.hp<=0) continue;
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

      const slow=u.slowUntil>state.time ? 1-C.roles.controller.slow : 1;
      u.y+=u.dir*u.role.speed*slow*dt;
    }
  }
  for (const tower of state.towers) settle(tower);

}
function update(dt) {
  const s=state;
  if (s.phase==="menu") return;
  s.timer-=dt;
  if (s.phase==="countdown") {
    if (s.timer<=1e-8) { s.phase="playing"; s.timer=C.roundDuration; }
    return;
  }
  if (s.phase==="result") {
    if (s.timer<=1e-8) resetRound();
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
  battle(dt);
  const a=s.towers[0].hp,b=s.towers[1].hp;
  if (a<=0 || b<=0 || s.timer<=1e-8) {
    s.phase="result";
    s.winner=a===b ? "平局" : a>b ? "我方获胜" : "电脑获胜";
    s.timer=C.resultTime;
  }
}

const ink="#162943", paper="#fff9e6", blue="#397cf2", gold="#ffd047";
const buttons=keys.map((key,i)=>({
  key, x:[18,224,650,856,18,224,650][i], y:i<4?1600:1740, w:i===6?406:194, h:128
}));
const menu=[];
levels.forEach((id,i)=>menu.push({x:112+i*218,y:818,w:202,h:122,id,type:"level"}));
C.towerOptions.forEach((id,i)=>menu.push({x:112+i*290,y:1080,w:274,h:114,id,type:"hp"}));
menu.push({x:176,y:1326,w:728,h:146,type:"start"});
function touch(x,y,down) {
  const options=state.phase==="menu" ? menu : buttons;
  const item=options.find(b=>x>=b.x && x<=b.x+b.w && y>=b.y && y<=b.y+b.h);
  if (down) { pressed=item; return; }
  const valid=item && item===pressed;
  pressed=null;
  if (!valid) return;
  if (item.key) spawnPlayerUnit(item.key);
  else if (item.type==="level") setDifficulty(item.id);
  else if (item.type==="hp") setTowerHP(item.id);
  else resetRound();
}
function key(value) {
  if (/^[1-7]$/.test(value)) spawnPlayerUnit(keys[Number(value)-1]);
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
function field(c) {
  box(c,0,0,1080,1920,"#df7954");
  for (let i=1;i<=3;i++) box(c,i*25,80,1080-i*50,1760,paper,210);
  box(c,81,80,918,1760,"#44ad83",190);
  for (let i=0;i<8;i++) box(c,90,320+i*176,900,88,"#50ba8e",24);
  dot(c,540,960,174,paper);
  dot(c,540,960,165,"#44ad83");
  box(c,82,955,916,10,paper);
  dot(c,540,960,14,paper);
  for (const y of [320,1520]) {
    for (let i=0;i<10;i++) {
      const x=114+i*94;
      box(c,x,y,26,36,paper);
    }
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
  label(c,"点击下方职业派人 · 每个职业独立冷却",540,1260,38);
}
function drawTower(c,side) {
  const tower=state.towers[side], color=side?gold:blue;
  c.save();
  c.translate(540+(tower.flash?Math.sin(tower.flash*120)*7:0),tower.y);
  const fill=tower.flash?"white":color;
  box(c,-114,-35,228,104,fill,12,8);
  for (let x=-108;x<=72;x+=72) box(c,x,-70,54,47,fill,6,7);
  label(c,side?"电脑":"我方",0,19,46,side||tower.flash?ink:paper);
  c.restore();
  const x=side?245:540, y=side?144:1688;
  box(c,x-132,y-83,264,119,ink,22);
  label(c,Math.ceil(tower.hp)+" / "+hp,x,y-43,42,paper);
  box(c,x-110,y,220,18,"#47586a");
  box(c,x-110,y,220*tower.hp/hp,18,color);
}
const tags=[];
function drawUnits(c) {
  tags.length=0;
  for (const u of state.units) {
    const step=u.moving?Math.sin(state.time*16+u.x)*9:0;
    const color=u.flash?"white":u.side?gold:blue;
    c.save();
    c.translate(u.x,u.y);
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
    if (u.slowUntil>state.time) box(c,-24,44,48,6,"#afeaff");
    c.restore();
    if (u.hp<=0) continue;
    if (u.hp<u.maxHP) {
      const ratio=u.hp/u.maxHP;
      box(c,u.x-22,u.y-74,44,6,"#333740");
      box(c,u.x-22,u.y-74,44*ratio,6,ratio<0.3?"#f34137":ratio<0.6?gold:"#76ff67");
    }
  }
  for (let i=state.units.length-1;i>=0 && tags.length<6;i--) {
    const u=state.units[i];
    if (u.hp<=0 || u.y<335 || u.y>1480) continue;
    if (tags.some(t=>Math.abs(t.x-u.x)<165 && Math.abs(t.y-u.y)<54)) continue;
    tags.push(u);
    box(c,u.x-80,u.y-132,160,48,paper,15,4);
    label(c,u.role.name,u.x,u.y-108,35,ink,148);
  }
}
function drawTexts(c) {
  for (const f of state.texts) {
    c.globalAlpha=f.life/0.6;
    label(c,f.text,f.x,f.y-40*(1-c.globalAlpha),48,"#952231");
  }
  c.globalAlpha=1;
}
function drawControls(c) {
  box(c,0,1590,1080,330,ink);
  drawTower(c,0);
  for (const b of buttons) {
    const r=C.roles[b.key], wait=Math.max(state.global,state.cds[b.key] || 0);
    const full=state.live>=C.MAX_UNITS;
    box(c,b.x,b.y,b.w,b.h,pressed===b?gold:paper,18);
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
  box(c,56,498,968,900,paper,48,10);
  label(c,state.winner,540,616,86);
  label(c,"我方",575,757,49,blue);
  label(c,"电脑",865,757,49,"#995118");
  const rows=["剩余塔血","派出人数","总伤害","最高输出"];
  rows.forEach((title,i)=>label(c,title,251,866+i*105,45));
  state.stats.forEach((stats,side)=>{
    let top=null;
    for (const k in stats.byRole) if (!top || stats.byRole[k]>stats.byRole[top]) top=k;
    const values=[Math.ceil(state.towers[side].hp),stats.count,Number(stats.damage.toFixed(2)),top?C.roles[top].name:"—"];
    values.forEach((v,i)=>label(c,v,575+side*290,866+i*105,48,ink,267));
  });
  label(c,Math.ceil(state.timer)+" 秒后自动开始下一局",540,1310,41);
}
function draw(c) {
  c.drawImage(background,0,0);
  if (state.phase==="menu") return drawMenu(c);
  drawTower(c,1);
  drawUnits(c);
  box(c,710,74,324,135,ink,24);
  label(c,C.difficulty[level].name+" · "+Math.max(0,Math.ceil(state.timer))+" 秒",872,142,48,paper);
  drawControls(c);
  drawTexts(c);
  if (state.phase==="countdown") label(c,Math.ceil(state.timer),540,960,152,paper);
  if (state.phase==="result") drawResult(c);
}
module.exports={init,resetRound,setDifficulty,setTowerHP,spawnPlayerUnit,getState:()=>state,update,draw,touch,key};
