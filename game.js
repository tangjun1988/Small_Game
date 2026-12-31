const canvas = tt.createCanvas();
const info = tt.getSystemInfoSync();
const cfg = require("./js/config.js");
const game = require("./js/game.js");
let running = true;
let last = Date.now();
let pending = false;
let initialized = false;
if (typeof tt.getLaunchOptionsSync==="function") {
  game.onShow(tt.getLaunchOptionsSync());
}
tt.onShow(info => {
  game.onShow(info);
  last = Date.now();
  running = true;
  if (initialized && !pending) requestAnimationFrame(loop);
});

const dpr = Math.min(info.pixelRatio || 1, 2);
const scale = Math.min(info.windowWidth / cfg.width, info.windowHeight / cfg.height);
const offsetX = (info.windowWidth - cfg.width * scale) / 2;
const offsetY = (info.windowHeight - cfg.height * scale) / 2;
canvas.width = info.windowWidth * dpr;
canvas.height = info.windowHeight * dpr;
const ctx = canvas.getContext("2d");
ctx.scale(dpr, dpr);
game.init(canvas);
initialized = true;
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
tt.onHide(() => { running = false; cancelInput(); });
function touch(point, down) {
  if (running && point) game.touch((point.clientX - offsetX) / scale, (point.clientY - offsetY) / scale, down);
}
let activeId=null;
function cancelInput() {
  activeId=null;
  game.cancelTouch();
}
function activePoint(points) {
  for (let i=0;i<points.length;i++) {
    if (points[i].identifier===activeId) return points[i];
  }
}
tt.onTouchStart(event => {
  if (!running || activeId!==null) return;
  const point=(event.changedTouches || event.touches)[0];
  if (!point) return;
  activeId=point.identifier;
  touch(point,true);
});
tt.onTouchMove(event => touch(activePoint(event.touches),"move"));
tt.onTouchEnd(event => {
  const point=activePoint(event.changedTouches);
  if (!point) return;
  activeId=null;
  touch(point,false);
});
if (tt.onTouchCancel) tt.onTouchCancel(cancelInput);
if (tt.onKeyDown) tt.onKeyDown(event => game.key(event.key));
loop();
