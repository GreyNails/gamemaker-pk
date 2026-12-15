# 角色接入清单

以下路径相对 `arena/`。先用 `rg` 追踪相邻角色的一招，从输入一路看到判定、姿势、道具、声音和练习。例如 `rg -n '\bphone\b' src -g '*.js'`。改动前先看相应文件，下面的数字描述当前基线。

## 角色编号与资源

同一个斗士有几个不同的标识。保持下表的对应关系，尤其要区分 `c`、`i` 和选人格子的下标。

| 标识 | 用法 | 新角色示例 |
| --- | --- | --- |
| `id` | `roster`、模型、头像、台词、URL 的稳定键 | `lark` |
| `c` | `roster` 数组下标，保存在 `slot.char` 中 | 0 八神庵、1 派大星、2 林黛玉、3 诸葛亮、4 KUN、5 五五开，下一位为 6 |
| `i` | 选手席位，镜像对战时两人可有相同的 `c` | 0 或 1 |
| `k` | 出招槽位，跨角色保持同一输入含义 | `6` 满能量必杀 |
| `phase` | 同一斗士的形态，影响模型、招式和声音 | `star2` 仍使用 `c=1`、`phase=2` |

1. `src/data.js` 从 `src/expansion.js` 展开新角色表。同步追加 `recruits`、`newDetails`、`newSpecs`，同时补全 `newCuts`、`newLines`、`newCalls`。复核角色名、英文名、定位、颜色、体重、速度、跳跃、高度、被动和七条招名与说明。`specs` 存原地技能速度、伤害、突进速度、上升速度、必杀类型。不要重排旧编号。
2. 在 `tools/pack.mjs` 的 `characters` 里增加 `lark:['素材/云雀','素材/云雀']`。两项都相对仓库根目录，省略 `.glb` 和 `.png`。安装 FFmpeg 后，从 `arena/` 运行 `node tools/pack.mjs lark`。确认新写出 `dist/media/lark.glb` 和 `dist/media/lark.webp`。未登记的 ID 会被打包器静默跳过。它会重编码内嵌贴图，若头发或薄纱依赖透明贴图，检查转换后的材质和边缘。
3. 在 `src/marquee.js` 补 `order`、`tiles`、`nameList`、`bios`。从预告席转正时把对应 `'gN'` 换为数字 `c` 并清理旧的 `guests` 映射。保留 `'any'` 随机按钮。检查 `portal.css` 的排布和 `main.js` 的光标、随机池、存档、F1 说明、手柄导航。用 `salon.js` 查看双方预览。
4. `tools/offline.cjs` 会遍历 `dist/media`，`tools/pages.mjs` 则显式列出要发布的文件。把新模型、立绘和额外形态加入网页清单，检查仍在使用的预告图。运行 `node tools/pages.mjs "$(mktemp -d)"` 在本地验证导出。实际发布按 [PAGES.md](../../../../arena/PAGES.md) 执行。

## 战斗和练习

| `k` | 输入 | 数据和判定 |
| --- | --- | --- |
| 0、1 | 轻击三连、蓄力重击 | `fight.js` 的 `begin`、蓄力和命中，`versus.js` 的攻防、取消和硬直 |
| 2–5 | 原地、侧向、上、下技能 | `specs[c]`、飞行物类型、移动、接地与空中限制 |
| 6 | 满能量必杀 | `begin`、能量消耗、无敌窗口、受击和收尾。林黛玉另有 `duel.js` 与 `willow.js` 演出 |
| 7 | 阶段转换 | 没有变身时保留空槽。变身时检查触发一次、回合重置、预加载和音色切换 |
| 8–13 | 原地、前、后、上、下、空中奇招 | `repertoire.js` 的 `cuts[c]` 六行，`tricks.js` 的启动、命中、结算及 `botTrick` |

- 每个奇招一行 `[id, name, type, tip, range, span, wind, damage, length]`。用全局唯一的招式 ID。`range` 是判定距离，`span` 是试演起始间距，`wind` 以帧计，`length` 按秒录入后转为 60 Hz 帧数。前后方向以对手为准。
- 先定义起手能否被打断、阻挡与闪避、命中时的位移和状态、落空恢复以及 AI 的选择时机。检查 `fight.js` 中 `['fire','bubble','flower'][p.c]` 一类表达式。横查受击者 `q.c`，包括 `airborne.js` 的头部高度。新角色也要能作为旧招式的受击方。
- 在 `demonstration.js` 同步基础招与地面、空中奇招。`star2` 是派大星的形态，`roster.slice(3)` 中的角色已按每人 13 段追加，保留现有章节顺序。将现有 URL 的 `id + k` 保持唯一。`getAct` 遇到无效组合会回退到旧招，测试时核对实际标题。为 `stageAct` 安排能触发招式的对手输入，保留玩家真实判定。
- 在 `preview.js` 补 `#performer` 选项，验证「换边」「练这招」和 `drill.js` 的成功、失败、重试。对比 `?preview=lark&move=8` 与 `?preview=lark&move=8&side=2`。从试演返回实战，确认冷却、能量和伤害仍按实战规则结算。

## 骨骼、衣物与打击反馈

- `actors.js` 的 `normalName` 处理骨名前缀，`variant` 的高度除数当前为 `[1.82,1.4,1.68,1.91,1.73,1.68][c]`。测量模型静止高度，补上正确的分母。核对双腿、双臂的骨链、根骨和脚底接触。检查 `rig.js` 中 `compress`、`stagger`、`lunge`、`stride`、`facing`、`swingRate` 等逐角色数组。
- `poses.js` 的 `stances`、`moves`、`dynamics`、`intros` 控制站姿、蓄势、击中、随动与步法。姿势行前五项是躯干角度和重心参数，随后是两腕相对肩部的目标和腕部转角。`perform.js` 中的 `scripts` 和 `baseYaw` 控制奇招演出。检查 `presence.js`、`gait.js`、`reactions.js` 的呼吸、支撑脚、转身、倒地与起身。
- 拿道具时根据握点、掌心朝向和手指闭合校准局部坐标，参考 `grip.js`。在 `blocking.js` 核对两人接触时刻与碰撞间隔。逐帧看手腕、目标、脚跟、镜头边界。把特效暂时关小检查穿插，恢复后再看动作是否清晰。
- 对需要摆动的衣料，先在源模型划分附着区和自由边，再让 `tools/weights.mjs` 处理对应 ID、骨名、尺寸与网格。当前脚本覆盖 `lin`、`iori` 和 `zhuge` 的第一个网格分段，假定非交错 `JOINTS_0` 为无符号字节、权重和位置为浮点。先核对访问器再写入 `_GRAVITY_WEIGHT`，在 `fabric.js` 验证碰撞和惯性。重新压缩 GLB 会覆盖打包后的权重。无衣料的模型可以没有该属性。
- 基础动作效果从 `powers.js`、`power-art.js` 追踪，奇招从 `feature.js`、`curios.js` 追踪。对齐 `audio.js`、`foley.js`、`scoring.js` 的起手、命中与收招。检查演出取消、跳转和再战后道具、残影、音效都能退出。

## 配音与验证

1. 更新 `repertoire.js` 的 `voiceId` 和 `lines`。当前默认分支会把未登记角色映射成派大星。保持 `lines[id][k]` 对齐，未变身角色的第 7 槽填空字符串。`calls.js` 中 `entrances[id]` 要有 `select`、`throw`、`win`、`break`、`parry`。在 `listening.js` 的 `cast` 登记试听入口。
2. `voice.js` 从 `voice-takes.json` 和 `calls.json` 读取语音。使用可用的录音或合成音源，按 `lark-8.wav`、`lark-select.wav` 等命名，24 kHz、单声道、16 位 PCM。`tools/prepare-dialogue.py` 可加 `--only lark` 单独更新一个角色，保留其他角色录音。先用 `--out` 输出到临时目录再核对差异。缺少原有录音时，按相同编码流程仅合并新键，保留原有台词与裁判录音。检查 `?voices=lark`，核对字幕、入点、削波和尾音。
3. 从 `arena/` 搜索硬编码。逐处区分角色数量、场景数量、席位和动作编号。

```sh
rg -n '\[(p\.|q\.|e\.)?c\]|\[0,1,2\]|\[2,0,1|star2' src tools tests -g '*.js' -g '*.mjs' -g '*.cjs'
rg -n '53|92|148|length,42|playable|<6\b' tests tools -g '*.mjs' -g '*.cjs' -g '*.py'
```

4. 当前六个可选席位共 92 段试演、42 段奇招、148 段语音。按现结构加一位无变身、配齐五条场上台词的新角色后，预期为 105、48、166。复查 `tests/play.cjs`、`gallery.cjs`、`tricks.mjs`、`announcer.cjs` 的计数和 `sim.mjs`、`versus.mjs`、`balance.mjs` 的覆盖范围。用独立预期验证新旧角色，避免只把断言改成数组自己的长度。
5. `npm run build` 会重建网页脚本与单文件游戏。新增角色的被动和电脑策略见 `src/tactics.js`。实战动作与道具见 `src/recruit-*.js`，回归用例见 `tests/tactics.mjs`、`tests/recruits.cjs`。离线 ZIP 由 `python3 tools/package.py` 生成。`tools/theatre.mjs` 需要录像章节与试演目录一一对应，重录和导出见 [游戏说明](../../../../arena/README.md)。只更新试演时保留旧录像对应的章节与说明。
