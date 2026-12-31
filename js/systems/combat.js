module.exports = function createCombat({C,world,freeTexts,fieldY}) {
  const bins = Array.from({length: 2}, () => Array.from({length: 10}, () => []));
  // 单线以纵向距离判断攻击，横向散开仅用于显示。
  function bucket(y) { return Math.floor(y/192); }
  function indexUnits() {
    for (const side of bins) for (const bin of side) bin.length=0;
    for (const u of world.state.units) if (u.hp>0) bins[u.side][bucket(u.y)].push(u);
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
    if (target.pending>=target.hp) return 0;
    const dealt=Math.min(value,target.hp-target.pending);
    const stats=world.state.stats[u.side];
    stats.damage+=dealt;
    stats.byRole[u.key]=(stats.byRole[u.key] || 0)+dealt;
    target.pending+=value;
    return dealt;
  }
  function hit(u,target,amount) {
    const value=amount*(1-(target.role.reduction || 0));
    record(u,target,value);
    if (value>=12) floatText(target,value);
  }
  function floatText(target,value,heavy=false) {
    const f=freeTexts.pop() || {};
    Object.assign(f,{x:target.role?target.x:target.x+(target.y<960?150:-150),y:fieldY(target.y)+(target.role?-80:4),life:0.6,text:(value<0?"+":"-")+Number(Math.abs(value).toFixed(2))});
    f.heavy=heavy;
    world.state.texts.push(f);
  }
  const knockbacks=new Map();
  function charge(u,target) {
    const rule=u.role.charge;
    u.chargeDone=true;
    u.impact={x:target.x,y:fieldY(target.y),time:world.state.time};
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
    u.attackCd+=u.attackInterval;
    // 只记录出手时的落点，避免敌人被击退或对象复用后拖动轨迹。
    if (u.key==="allrounder" || u.key==="guard" || u.key==="soldier") {
      const point=u.strikePoint || (u.strikePoint={});
      point.x=target.x;
      point.y=fieldY(target.y)+(target.slide || 0)-(target.role?18:48);
      point.time=world.state.time;
    }
    if (u.key==="archer") {
      u.towerShotUntil=target.role?0:world.state.time+0.35;
      const arrow=u.arrow || (u.arrow={});
      arrow.x=u.x+(target.role?33:0);
      arrow.y=fieldY(u.y)+u.slide-(target.role?19:2);
      arrow.tx=target.x;
      arrow.ty=fieldY(target.y)-24;
      arrow.time=world.state.time;
    }
    if (!target.role) {
      const dealt=record(u,target,u.damage*(u.role.towerRatio || 1));
      if (dealt>0) floatText(target,dealt,u.key==="archer");
      return;
    }
    hit(u,target,u.damage);
    if (u.role.charge && !u.chargeDone) combat.charge(u,target);
    if (u.key==="controller") target.slowUntil=world.state.time+u.role.duration;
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
    target.flash=Math.max(0,target.flash-world.state.step);
    if (!target.pending) return;
    target.hp=Math.max(0,target.hp-target.pending);
    target.flash=target.role ? 0.12 : 0.15;
    target.pending=0;

  }
  function battle(dt) {
    indexUnits();

    for (const u of world.state.units) {
      if (u.hp<=0) continue;
      u.slide*=Math.max(0,1-dt*22);
      heal(u,dt);
      u.attackCd=Math.max(-dt,u.attackCd-dt);
      const enemy=findTarget(u);
      const tower=world.state.towers[1-u.side];
      const target=enemy || (Math.abs(u.y-tower.y)<=u.role.range ? tower : null);
      u.moving=!target || (!!enemy && u.role.range<=100 && Math.abs(enemy.y-u.y)>54);
      if (target && u.attackCd<=1e-8) {

        combat.attack(u,target);
      }
    }
    for (const u of world.state.units) {
      if (u.hp<=0) continue;
      settle(u);
      if (u.hp<=0) {
        u.death=0.25;
        world.state.live--;
      } else if (u.moving) {

        const reduction=u.skillSlowUntil>world.state.time ? C.skills.frost.slow : 0;
        const slow=1-Math.max(reduction,u.slowUntil>world.state.time?C.roles.controller.slow:0);
        u.y+=u.dir*u.role.speed*slow*dt;
      }
    }
    resolveCharges();
    for (const tower of world.state.towers) settle(tower);

  }

  const combat={battle,findTarget,bucket,bins,hit,restore,floatText,attack,charge};
  return combat;
};
