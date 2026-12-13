---
name: add-arena-fighter
description: 在 GreyNails/gamemaker-pk 的次元擂台（Rift Rumble）里新增可操作的 1V1 斗士、将敬请期待席位转为可选角色，或补全新角色的绑骨模型、动作、招式、配音、试演与发布资源。用户说“加个角色”“把这个 GLB 做成能打的角色”“新角色选不到、没声音或试演打空”时使用。仅画立绘、剪录像或改场景时无需使用。
---

# 为次元擂台新增斗士

从仓库根目录操作。先读 `arena/README.md` 的操作说明和测试命令，检查 `git status --short`。以当前源码为准，保留用户的改动。根据任务范围选取下列步骤。

## 1. 先确定角色和素材

- 确认角色名、稳定的英文小写 ID、独特的战斗机制、模型和立绘来源。先找仓库现有素材以及用户提供的文件。缺少必要素材时列出缺项，先做能独立验证的工作。只有立绘时保留预告席位，在能正确加载和对战后再开放选择。
- 将角色的梗转成一个玩家可以利用或反制的规则。写明触发条件、收益、破绽和对手看到的提示。设计七招基础动作、六招奇招和被动，每招明确输入、有效距离、起手、判定、收招、命中反馈、失手处理。根据设定决定是否需要变身。
- 用 Node.js 22 运行只读检查。把下面的模型路径换成新 GLB。首条可以在接入前单独运行，第二条记录现状。

```sh
CHECK=.agents/skills/add-arena-fighter/scripts/check-fighter.mjs
node "$CHECK" --model arena/dist/media/lin.glb
node "$CHECK" all
```

## 2. 先打通选人和一招，再补齐全套

按 [接入清单](references/integration.md) 定位文件。先从选人进入一场可操控的 1V1，跑通轻击、受击、换边和结算。确认新角色没有套用旧角色的数值、姿势或声音，再扩展其余招式。

1. 在 `arena/src/data.js` 的角色数组末尾追加新行，维持旧编号与存档。用 `arena/tools/pack.mjs` 单独打包该 ID，接入选人网格和 Pages 资源列表。标定模型高度、脚底和手部锚点。
2. 同步更新判定、AI、动作、特效与音频。普通战斗和试演共用同一份规则。以游戏事件驱动特效、命中音和字幕。检查左右站位的脚滑、手持物穿模、布料回弹和倒地姿态。
3. 在 `demonstration.js` 显式区分角色编号和形态。原实现把 `3` 当作 `star2` 的临时标记，接入第四位时先消除这个冲突。检查 `voiceId` 的默认分支、试演下拉框、练习入口和台词试听。让旧链接仍可打开原招式。
4. 扩展测试中写死的角色集合与计数，保留旧角色的断言。同步更新操作说明和展示数量。按实际工作范围生成离线包、动作库或放映厅，区分已构建与已上线的版本。

## 3. 验收

先用 `node --version` 确认当前终端使用 Node.js 22。将示例 ID `lark` 换成实际 ID。只读检查无需安装 npm 包。构建和浏览器测试需要在 `arena/` 安装项目依赖、准备 Chromium。

```sh
node .agents/skills/add-arena-fighter/scripts/check-fighter.mjs lark
node .agents/skills/add-arena-fighter/scripts/check-fighter.mjs all
cd arena
npm test
npm run build
node ../.agents/skills/add-arena-fighter/scripts/check-fighter.mjs lark --browser
node tests/play.cjs
node tests/gallery.cjs
node tests/practice.cjs
node tests/motion.cjs
node tests/listen.cjs
```

- 脚本按现有规则检查 GLB 结构、立绘、招式与语音映射，以及左右两侧试演的数值、动作采样、命中和配音事件。传入 `star` 可一起检查肌肉形态。引入纯辅助招式或新骨架时，按真实机制更新相应断言并加入专门用例。
- `--browser` 使用 Playwright 检查选人、镜像开局、台词试听、必杀与空中奇招换边。默认打开构建后的 `arena/Rift-Rumble.html`，也可设置 `GAME_URL` 指向本地服务，或用 `PW_BIN` 指定 Chromium。
- 在刚构建的版本里验证选人、随机选择、同角色镜像、训练、对电脑、两位玩家独立操作、三张场景和再战。打开 `?preview=lark&move=6` 与 `?preview=lark&move=13`，核对标题、模型、换边、声音和「练这招」。逐帧查看发力、接触、收招。脚本无法判断视觉质量或听感。
- 交付时提供角色 ID、素材位置、招式表、可复现的试玩方式、测试结果及仍待处理的部分。只提交任务相关文件，排除密钥、临时导出物和无关修改。
