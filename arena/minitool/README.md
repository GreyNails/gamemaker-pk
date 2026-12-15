# 次元擂台 · 小红书离线版

在 `arena` 下操作。发布文件在项目根目录的 `小红书小工具` 文件夹里。使用 `次元擂台-小红书.zip` 上传小工具，使用 `次元擂台-Logo.png` 单独设置图标。

## 六人版

- 诸葛亮沿用桌面模型的羽扇、袖口与衣摆权重。KUN、五五开使用各自的 65 骨 Meshy 模型实战，保留手指关节、袖口、裤腿和衣摆的权重。详见 [新增 39 招](../新增角色.md)。
- 6 个席位加上肌肉形态共有 7 套实战骨架，92 段实时试演，42 个可直接练习的奇招，148 条离线语音（11 条原声剪辑和 137 条合成配音）。小工具单独打包图片、字体、模型与代码，不包含桌面录像和源工程。
- `lod.cjs` 在构建时用 meshoptimizer 简化网格。诸葛亮、KUN 和五五开从每人 85,000 个三角面分别降至 46,999、42,699 和 41,400 个。保留面部和手指细节，并在 `verify-mesh.cjs` 检查骨骼次序、蒙皮、重力权重和逆绑定矩阵。浏览器运行时无需加载 meshoptimizer。

## 重新打包

准备 Node.js 22、Python 3、带 libwebp 的 FFmpeg 和 Playwright Chromium。依赖版本见 `arena/package.json`。需要保留项目中的 `dist/media`、字体及许可文本、`src`，还有上面的 PNG 图标。

```sh
npm install
npx playwright install chromium
npm test
node minitool/release.cjs --check
```

可用 `PW_BIN` 指定已有的 Chromium 可执行文件。未指定目标时，命令在系统临时目录中依次生成素材、渲染五张角色图并读取两张静态卡面、打包、解压并检查，通过后写入交付目录。终端首行会打印临时目录，其中有截图和可直接用浏览器打开的 `verify/index.html`。

只构建和校验文件而不跑浏览器回归时，可以使用 `node minitool/release.cjs /path/to/build.zip`。构建角色图仍需 Chromium，上传后运行游戏无需外部服务。

## 项目结构

- `app.js`、`ui.js`、`style.css` 和 `pad.js` 负责单页导航、两套触控、暂停、设置、结算和招式练习。`report.js` 生成本地战报，仅在用户点击保存时调用小红书相册接口。
- `build.cjs` 在构建时接入原版对战、镜头、特效、布料与声音代码。它会核对需要替换的代码片段，原版变化后请按报错位置检查适配。
- `prepare.cjs`、`rig.js` 和 `verify-mesh.cjs` 处理绑定模型、法线、骨骼权重、逆绑定矩阵及重力蒙版。`voice-pack.cjs` 逐条验证无损差分编码。`portraits.js` 和 `portraits.cjs` 使用游戏中的真实绑定模型生成角色图。
- `software.js` 仅在 WebGL 2 不可用时启用，用原骨骼、相机和简化网格在 Canvas 2D 中绘制，保留原对战规则，简化场景与光效。
- `package.py` 校验离线文件列表、脚本顺序、路径、受限接口和包体，回读 ZIP 核验 CRC 与文件内容。`check-browser.cjs` 对解压目录做离线浏览器回归，覆盖全部试演、奇招练习、六人选人、横竖屏多点触控、WebGL 2 及兼容画质、结算和战报。相册测试使用模拟接口，不会写入真实相册。

## 增加角色时

先在原项目更新角色数据、绑定模型和动作测试，重建桌面版资源，再同步 `prepare.cjs` 中的模型列表、`portraits.js` 的构图和形态、`ui.js` 的选人顺序、`package.py` 的验证清单以及浏览器测试中的招式范围。重新生成后检查压缩包是否小于 10 MB，并在小红书客户端预览触控和音频。
