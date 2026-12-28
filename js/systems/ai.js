module.exports = function createAi({C,world,spawn}) {
  function sample() {
    const positions = [];
    let ranged=0, guards=0, injured=0, advanced=false;
    for (const u of world.state.units) {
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
    const mode=C.difficulty[world.state.level];
    if (!mode.counter) return mode.pool[Math.floor(Math.random()*mode.pool.length)];
    // 标准局只允许一次针对密集阵型的池外补位。
    if (world.state.level==="normal" && world.state.counter==="burst" && !world.state.usedBurstCounter &&
        mode.pool && !mode.pool.includes("burst") && Math.random()<mode.counter) {
      world.state.usedBurstCounter=true;
      return "burst";
    }
    if (world.state.counter && (!mode.pool || mode.pool.includes(world.state.counter)) && Math.random()<mode.counter) return world.state.counter;
    let roll=Math.random()*100;
    for (const key in C.weights) {
      roll-=C.weights[key];
      if (roll<0) return key;
    }
    return "soldier";
  }
  function ai() {
    const mode=C.difficulty[world.state.level];
    if (world.state.time+1e-8>=world.state.nextSample) {
      world.state.counter=sample();
      world.state.nextSample+=C.sampleInterval;
    }
    if (world.state.time+1e-8>=world.state.nextAI) {
      spawn(1,chooseAiRole());
      world.state.nextAI+=mode.interval;
    }
    if (world.state.time+1e-8>=world.state.nextWave) {
      for (let i=0;i<mode.waveSize;i++) spawn(1,chooseAiRole());
      world.state.nextWave+=mode.wave;
    }
  }

  return ai;
};
