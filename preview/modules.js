// Classic scripts support file:// without a server. Only js/game.js imports modules.
const previewBaseURL = new URL("../", document.currentScript.src);
const previewModules = new Map();
const gameBaseURL = new URL("js/", previewBaseURL);
var module = {
  set exports(value) {
    previewModules.set(document.currentScript.src, value);
  },
  get exports() {
    return require("./game.js");
  }
};
function require(path) {
  const url = new URL(path, path.startsWith("./js/") ? previewBaseURL : gameBaseURL).href;
  if (!previewModules.has(url)) throw new Error("Missing module: " + path);
  return previewModules.get(url);
}

const previewFiles = [
  "js/config.js",
  "js/sidebar.js",
  "js/systems/ai.js",
  "js/systems/combat.js",
  "js/systems/skills.js",
  "js/render/theme.js",
  "js/render/cache.js",
  "js/render/feedback.js",
  "js/render/campus.js",
  "js/render/gates.js",
  "js/render/pieces.js",
  "js/render/canvas.js",
  "js/render/arena.js",
  "js/render/motion.js",
  "js/render/characters/runner.js",
  "js/render/characters/guardian.js",
  "js/render/characters/commander.js",
  "js/render/characters/scholar.js",
  "js/render/units.js",
  "js/ui/desk.js",
  "js/ui/hud.js",
  "js/game.js",
];
for (const file of previewFiles) {
  document.write('<script src="' + new URL(file, previewBaseURL).href + '"><\/script>');
}
