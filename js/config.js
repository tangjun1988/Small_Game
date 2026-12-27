module.exports = {
  width: 1080, height: 1920, towerHP: 100, towerOptions: [50, 100, 200],
  roundDuration: 90, countdown: 3, resultTime: 8, MAX_UNITS: 160,
  globalCd: 0.6, towerY: [1780, 140], spawnOffset: 200,
  sampleInterval: 1, clusterRadius: 180, clusterCount: 8,
  weights: { soldier: 40, archer: 25, allrounder: 20, guard: 15 },
  roles: {
    allrounder: { name: "班长", title: "全能选手", hp: 120, damage: 12, rate: 1, range: 140, speed: 70, cd: 4, heal: 6, period: 2 },
    archer: { name: "学委", title: "弓箭手", hp: 65, damage: 16, rate: 0.9, range: 320, speed: 85, cd: 3 },
    guard: { name: "体委", title: "前排护盾", hp: 220, damage: 8, rate: 0.7, range: 70, speed: 55, cd: 5, reduction: 0.2 },
    controller: { name: "纪律委员", title: "控场", hp: 95, damage: 9, rate: 0.65, range: 180, speed: 75, cd: 4.5, slow: 0.4, duration: 1.5 },
    burst: { name: "课代表", title: "范围输出", hp: 60, damage: 14, rate: 0.55, range: 260, speed: 70, cd: 5, radius: 90, splash: 0.5 },
    support: { name: "文艺委员", title: "辅助", hp: 80, damage: 5, rate: 0.8, range: 200, speed: 80, cd: 4.5, period: 2, radius: 150, heal: 10 },
    soldier: { name: "普通同学", title: "基础兵", hp: 70, damage: 7, rate: 1, range: 70, speed: 90, cd: 1.2 }
  },
  difficulty: {
    easy: { name: "轻松", interval: 4, hp: 0.8, damage: 0.8, counter: 0, pool: ["soldier","archer","guard"] },
    normal: { name: "标准", interval: 2.8, hp: 1, damage: 1, counter: 0.7, pool: ["soldier","allrounder","archer","guard","controller"] },
    hard: { name: "挑战", interval: 2, hp: 1.2, damage: 1.15, counter: 1 },
    hell: { name: "地狱", interval: 1.4, hp: 1.4, damage: 1.3, counter: 1, wave: 20, waveSize: 3 }
  }
};
