# 协作开发

从最新的 develop 切出功能分支，例如 feature/guard-animation。一个改动集中处理一个功能，通过 Pull Request 合回 develop。发布时再从 develop 合入 main 并打版本标签。

## 代码分工

| 改动 | 文件 |
| --- | --- |
| 角色属性、冷却、难度、塔血 | js/config.js |
| 战斗目标、攻击、治疗、击退、结算 | js/systems/combat.js |
| 敌方出兵与反制 | js/systems/ai.js |
| 技能释放和持续时间 | js/systems/skills.js |
| 班长、学委、体委、普通同学 | js/render/characters/ 下的 commander.js、scholar.js、guardian.js、runner.js |
| 单位尺寸、血条、通用角色 | js/render/units.js |
| 近战动作、弹道和冲撞特效 | js/render/motion.js |
| 操场和防御塔、通用画笔 | js/render/arena.js、js/render/canvas.js |
| 按钮布局、拖动预览、技能特效、结算页 | js/ui/hud.js |
| 对局生命周期、触摸处理、模块接线 | js/game.js |
| 设备事件与屏幕缩放 | 根目录 game.js |

## 新增模块

小游戏通过 CommonJS 加载。由 js/game.js 统一 require 并在启动时传入依赖，参考 js/systems/ai.js。通过 world.state 读取当前对局，重开时会替换状态对象。绘制函数只读取战斗数据。修改角色动作时沿用游戏时钟。

浏览器双击试玩走 preview/modules.js。新增模块时将相对仓库根目录的路径加入 previewFiles，放在 js/game.js 之前。文件名大小写要与 require 一致。浏览器适配仅用于本地预览，小游戏入口不依赖它。

## 提交前

1. 双击 tests/smoke.html，确认所有难度通过。再双击本地试玩.html，检查手机比例下的画面、角色动作和拖动落点。
2. 改动平台入口时，在抖音开发者工具检查启动、触摸、前后台恢复。发布包只需根目录 game.js、game.json 和整个 js/，开发者工具配置使用 project.config.json。
3. 查看 git status 和 git diff --check。提交涉及的新增文件，保留 AppID 占位符。以下目录仅在本地保留：实验数据放在 experiments/ 对应轮次，设计资料放在 docs/，避免把工具记录或本地密钥提交进仓库。
4. 提交说明写清改动范围、验证方式和涉及的数值调整。
