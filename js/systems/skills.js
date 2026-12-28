module.exports = function createSkills({C,world,fieldY,validAim,hit,restore,floatText}) {
  function castSkill(key,x,y) {
    const skill=C.skills[key];
    if (world.state.phase!=="playing" || world.state.cds[key]>1e-8 || !validAim(key,x,y)) return;
    world.state.cds[key]=skill.cd;
    const effect={key,x,y,age:0,flight:skill.flight || 0};
    world.state.effects.push(effect);
    if (!effect.flight) applySkill(effect);
  }
  function applySkill(effect) {
    const {key,x,y}=effect, skill=C.skills[key];
    for (const u of world.state.units) {
      if (u.hp<=0 || u.side!==(key==="heal"?0:1)) continue;
      if (Math.hypot(u.x-x,fieldY(u.y)-y)>skill.radius) continue;
      if (key==="heal") {
        const before=u.hp;
        restore(u,skill.amount);
        if (u.hp>before) floatText(u,before-u.hp);
      } else if (key==="frost") {
        u.skillSlowUntil=world.state.time+skill.duration;
      } else {
        hit({key,side:0},u,skill.damage);
      }
    }
  }
  function advanceSkills(dt) {
    const effects=world.state.effects;
    for (let i=effects.length-1;i>=0;i--) {
      const e=effects[i];
      const previous=e.age;
      e.age+=dt;
      if (previous<e.flight && e.age>=e.flight) applySkill(e);
      if (e.age>=e.flight+0.65) effects.splice(i,1);
    }
  }

  return {castSkill,advanceSkills};
};
