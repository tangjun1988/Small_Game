module.exports = {
  visual:{v17Scene:true,v17Units:true,v17Hud:true,v17Fx:true},
  width: 1080, height: 1920, towerHP: 100, towerOptions: [50, 100, 200],
  roundDuration: 90, countdown: 3, MAX_UNITS: 160,
  globalCd: 0.6, towerY: [1780, 140], spawnOffset: 200,
  sampleInterval: 1, clusterRadius: 180, clusterCount: 8,
  weights: { soldier: 40, archer: 25, allrounder: 20, guard: 15 },
  skills: {
    heal: {name:"回血",title:"友军 +35",radius:185,cd:9,amount:35,color:"#63ffad"},
    frost: {name:"减速",title:"减速 40% · 3秒",radius:210,cd:8,duration:3,slow:0.4,color:"#87e8ff"},
    flag: {name:"伤害",title:"投旗 · 45伤害",radius:170,cd:10,damage:45,flight:0.85,color:"#ffbb41"}
  },
  // 四张玩家卡在 js/game.js 的 playerRoles 中声明；其余三个角色仅供电脑反制。
  roles: {
    allrounder: { name: "班长", title: "合册压阵", hp: 130, damage: 11, rate: 1, range: 120, speed: 74, cd: 5.5 },
    archer: { name: "学委", title: "弓箭手", hp: 62, damage: 14, rate: 0.9, range: 320, speed: 82, cd: 3.5, towerRatio: 1.4 },
    guard: { name: "体委", title: "破阵前锋", hp: 260, damage: 9, rate: 0.65, range: 85, speed: 58, cd: 5, reduction: 0.3, charge: { radius: 90, knockback: 30, damageRatio: 0.6 } },
    controller: { name: "纪律委员", title: "控场", hp: 95, damage: 9, rate: 0.65, range: 180, speed: 75, cd: 4.5, slow: 0.4, duration: 1.5 },
    burst: { name: "课代表", title: "范围输出", hp: 60, damage: 14, rate: 0.55, range: 260, speed: 70, cd: 5, radius: 90, splash: 0.5 },
    support: { name: "文艺委员", title: "辅助", hp: 80, damage: 5, rate: 0.8, range: 200, speed: 80, cd: 4.5, period: 2, radius: 150, heal: 10 },
    soldier: { name: "普通同学", title: "快反补位", hp: 90, damage: 10, rate: 1, range: 65, speed: 110, cd: 2.2 }
  },
  // 开启反制时，pool 限制反制选择，常规抽取走 weights。轻松档直接等概率抽 pool。
  // 挑战与地狱不限制反制池，明确允许使用所有电脑反制职业。
  difficulty: {
    easy: { name: "轻松", interval: 4, hp: 0.8, damage: 0.8, counter: 0, pool: ["soldier","archer","guard"] },
    normal: { name: "标准", interval: 2.8, hp: 1, damage: 1, counter: 0.7, pool: ["soldier","allrounder","archer","guard","controller"] },
    hard: { name: "挑战", interval: 2, hp: 1.2, damage: 1.15, counter: 1 },
    hell: { name: "地狱", interval: 1.4, hp: 1.4, damage: 1.3, counter: 1, wave: 20, waveSize: 3 }
  }
};
