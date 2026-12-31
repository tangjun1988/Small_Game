// 使用独立页面，手动推进时钟，避免与平台的逐帧循环重复更新。
(function runSmokeTests() {
  const report = document.getElementById("report");
  const game = require("./game.js");
  const config = require("./config.js");
  const ctx = surface.getContext("2d");
  const originalRandom = Math.random;
  const drawFrame = () => game.draw(ctx);

  function check(condition, message) {
    if (!condition) throw new Error(message);
  }

  function tap(x, y) {
    game.touch(x, y, true);
    game.touch(x, y, false);
  }

  function play(difficulty) {
    let seed = 42;
    Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    tap(540,444);
    check(!input.showProfiles && game.getState().phase==="menu","主菜单仍可误开人物简介");
    game.setDifficulty(difficulty);
    tap(540, 1400);
    const round = game.getState();
    check(round.phase === "countdown" && round.level === difficulty, "难度选择或开局失败");
    drawFrame();
    for (let i = 0; i <= config.countdown * 60; i++) game.update(1 / 60);
    check(round.phase === "playing", "倒计时未结束");

    tap(100, 60);
    check(round.paused, "暂停失败");
    drawFrame();
    const remaining=round.timer;
    tap(540, 1270);
    drawFrame();
    game.update(1);
    check(input.showProfiles && round.paused && round.timer===remaining, "人物简介未保持暂停");
    tap(540, 1540);
    drawFrame();
    check(!input.showProfiles && round.paused, "返回设置后意外恢复");
    tap(540, 940);
    check(!round.paused, "恢复失败");

    const names=Object.values(config.roles).map(role=>role.name);
    const cards=[];
    const fill=ctx.fillText;
    try {
      ctx.fillText=function(value,x,y,...args) {
        if (y>=1600 && y<1740) cards.push(value);
        return fill.call(this,value,x,y,...args);
      };
      drawFrame();
    } finally { ctx.fillText=fill; }
    check(cards.length===4 && cards.every(name=>names.includes(name)),"角色卡只应绘制四个姓名");

    // 依次拖动四张职业卡与三张技能卡，检查预览、投放和冷却。
    for (let i = 0; i < 7; i++) {
      const role = i < 4;
      const x = role ? 120 + i * 263 : 120 + (i - 4) * 351;
      game.touch(x, role ? 1660 : 1800, true);
      game.touch(540, 1050, "move");
      drawFrame();
      game.touch(540, 1050, false);
      if (role) check(round.stats[0].count === i + 1, "派人失败 " + i);
      else check(round.cds[Object.keys(config.skills)[i - 4]] > 0, "技能释放失败 " + i);
      for (let j = 0; j < 45; j++) game.update(1 / 60);
      drawFrame();
    }

    for (let i = 0; i <= config.roundDuration * 60 && round.phase === "playing"; i++) {
      if (i % 60 === 0) game.key(String(1 + (i / 60) % 4));
      game.update(1 / 60);
      if (i % 45 === 0) drawFrame();
    }
    check(round.phase === "result" && round.winner, "结算失败");
    drawFrame();
    tap(820, 1300);
    check(game.getState().phase === "countdown", "重开失败");
    tap(100, 60);
    tap(540, 1100);
    check(game.getState().phase === "menu", "返回菜单失败");
  }

  try {
    game.init(surface);
    drawFrame();
    report.textContent = "";
    for (const difficulty of Object.keys(config.difficulty)) {
      play(difficulty);
      report.textContent += config.difficulty[difficulty].name + " 通过\n";
    }
    document.title = "PASS";
  } catch (error) {
    document.title = "FAIL";
    report.textContent += error.stack || error.message;
    throw error;
  } finally {
    Math.random = originalRandom;
  }
})();
