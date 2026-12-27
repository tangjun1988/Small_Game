const canvas = tt.createCanvas();
const info = tt.getSystemInfoSync();
const cfg = require("./js/config.js");
const game = require("./js/game.js");
const dpr = Math.min(info.pixelRatio || 1, 2);
const scale = Math.min(info.windowWidth / cfg.width, info.windowHeight / cfg.height);
const offsetX = (info.windowWidth - cfg.width * scale) / 2;
const offsetY = (info.windowHeight - cfg.height * scale) / 2;
canvas.width = info.windowWidth * dpr;
canvas.height = info.windowHeight * dpr;
const ctx = canvas.getContext("2d");
ctx.scale(dpr, dpr);
game.init(canvas);

let running = true;
let last = Date.now();
let pending = false;
function loop() {
  pending = false;
  if (!running) return;
  const ts = Date.now();
  const dt = Math.min(0.05, (ts - last) / 1000);
  last = ts;
  game.update(dt);
  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  game.draw(ctx);
  ctx.restore();
  pending = true;
  requestAnimationFrame(loop);
}
tt.onHide(() => { running = false; });
tt.onShow(() => {
  last = Date.now();
  running = true;
  if (!pending) requestAnimationFrame(loop);
});
function touch(point, down) {
  if (running && point) game.touch((point.clientX - offsetX) / scale, (point.clientY - offsetY) / scale, down);
}
tt.onTouchStart(event => touch(event.touches[0], true));
tt.onTouchEnd(event => touch(event.changedTouches[0], false));
if (tt.onKeyDown) tt.onKeyDown(event => game.key(event.key));
loop();
