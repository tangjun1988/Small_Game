const C = require("./config.js");
const playerRoles=["allrounder","archer","guard","soldier"];
const keys=playerRoles.concat(Object.keys(C.skills));
const levels = Object.keys(C.difficulty);
// 重开时替换整局状态，各模块始终经 world.state 访问当前对局。
const world={state:null,sidebar:require("./sidebar.js")()};
const art=require("./render/canvas.js")(C);
const {ink,paper,box,label,fieldY}=art;
const {field,drawTower,drawTowerHealth}=require("./render/arena.js")({C,world,art});
const freeUnits=[], freeTexts=[];
const combat=require("./systems/combat.js")({C,world,freeTexts,fieldY});
const {battle,findTarget,bucket,bins,hit,restore,floatText}=combat;
// 历史实验页会替换 ai 和 drawUnits，保留可替换的入口。
let ai=require("./systems/ai.js")({C,world,spawn});
const {castSkill,advanceSkills}=require("./systems/skills.js")({C,world,fieldY,validAim,hit,restore,floatText});
const {drawScholar,pencil}=require("./render/characters/scholar.js")({world,art,C,bins,bucket});
const motion=require("./render/motion.js")({world,findTarget,art,pencil});
const {drawRoleEffects}=motion;
const drawCommander=require("./render/characters/commander.js")({world,art,motion});
const drawGuardian=require("./render/characters/guardian.js")({world,art,motion});
const drawRunner=require("./render/characters/runner.js")({world,art,motion});
const units=require("./render/units.js")({world,art,drawRunner,drawGuardian,drawScholar,drawCommander});

const {drawTexts,drawStudent,looks}=units;
const zone={left:130,right:950,top:940,bottom:1190};
const input={pressed:null,drag:null};
const hud=require("./ui/hud.js")({C,world,art,keys,levels,zone,input,validAim,drawStudent,looks});
const {
  menu,settingsButton,pauseButtons,results,battleControls,
  drawMenu,drawControls,drawEffects,drawAction,drawPause,drawResult
}=hud;

let state, background;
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
  world.state=state;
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
    chargeDone:false, slide:0, arrow:null, towerShotUntil:0, impact:null,
    death:0, flash:0, moving:true, pending:0
  });
  state.units.push(unit);
  state.stats[side].count++;
  state.live++;
  return true;
}
function spawnPlayerUnit(key,point) {
  if (state.paused || state.phase !== "playing" || !playerRoles.includes(key) || state.global>1e-8 || state.cds[key]>1e-8) return false;
  if (!spawn(0,key,point)) return false;
  state.global = C.globalCd;
  state.cds[key] = C.roles[key].cd;
  return true;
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
function handleAction(action) {
  const sidebar=world.sidebar;
  if (action==="gift") {
    sidebar.error=false;
    sidebar.open=true;
  }
  if (action==="dismiss") sidebar.open=false;
  if (action==="visit") sidebar.activate();
  if (action==="pause") state.paused=true;
  if (action==="resume") state.paused=false;
  if (action==="next") resetRound();
  if (action==="menu" || action==="exit") {
    resetRound();
    state.phase="menu";
    if (action==="exit" && tt.exitMiniProgram) tt.exitMiniProgram({});
  }
}

function canPlace(x,y) {
  return x>=zone.left && x<=zone.right && y>=zone.top && y<=zone.bottom;
}
function cancelTouch() {
  input.pressed=null;
  input.drag=null;
}
function touch(x,y,action) {
  if (action==="move") {
    if (input.drag) { input.drag.x=x; input.drag.y=y; }
    return;
  }
  const options=state.phase==="menu" ? hud.menuOptions() : state.phase==="result" ? results :
    state.paused ? pauseButtons : battleControls;
  const item=options.find(b=>x>=b.x && x<=b.x+b.w && y>=b.y && y<=b.y+b.h);
  if (action===true) {
    cancelTouch();
    if (state.phase==="menu" || (item && item.action)) input.pressed=item;
    else if (item && state.phase==="playing" &&
             (C.skills[item.key] || (state.live<C.MAX_UNITS && state.global<=1e-8)) && !(state.cds[item.key]>1e-8)) {
      input.pressed=item;
      input.drag={x,y,key:item.key};
    }
    return;
  }
  const choice=input.pressed;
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
function key(value) {
  if (/^[1-4]$/.test(value)) spawnPlayerUnit(keys[Number(value)-1]);
}
function init(canvas) {
  // 部分小游戏运行时只提供 createCanvas，第二张画布用于缓存操场。
  const cache=typeof tt.createOffscreenCanvas==="function"
    ? tt.createOffscreenCanvas({type:"2d",width:C.width,height:C.height})
    : tt.createCanvas();
  background=null;
  if (cache && cache!==canvas) {
    cache.width=C.width;
    cache.height=C.height;
    const context=cache.getContext("2d");
    if (context) {
      field(context);
      background=cache;
    }
  }
  resetRound();
  state.phase="menu";
  world.sidebar.check();
}

function draw(c) {
  if (background) c.drawImage(background,0,0);
  else field(c);
  if (state.phase==="menu") return drawMenu(c);
  drawTower(c,1);
  drawTower(c,0);
  units.drawUnits(c);
  drawRoleEffects(c);
  drawEffects(c);
  box(c,749,30,293,82,ink,24);
  label(c,C.difficulty[level].name+" · "+Math.max(0,Math.ceil(state.timer))+" 秒",895,71,40,paper,268);
  drawControls(c);
  drawTexts(c);
  hud.drawDeployment(c);
  drawTowerHealth(c,1);
  drawTowerHealth(c,0);
  if (state.phase==="countdown") label(c,Math.ceil(state.timer),540,875,152,paper);
  if (state.phase==="result") drawResult(c);
  else if (state.paused) drawPause(c);
  else drawAction(c,settingsButton);
}
module.exports={onShow:world.sidebar.onShow,init,resetRound,setDifficulty,setTowerHP,spawnPlayerUnit,getState:()=>state,update,draw,touch,cancelTouch,key};
