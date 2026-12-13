# 次元擂台 · 1V1

[![立即游玩次元擂台](arena/art/play.svg)](https://greynails.github.io/gamemaker-pk/)

**[网页直接开玩](https://greynails.github.io/gamemaker-pk/)**　·　[招式放映厅](https://greynails.github.io/gamemaker-pk/Theatre.html)　·　[对白试听](https://greynails.github.io/gamemaker-pk/?voices=lin)　·　[下载离线游戏包](https://github.com/GreyNails/gamemaker-pk/raw/refs/heads/main/arena/Rift-Rumble.zip)

用支持 WebGL 2 的桌面浏览器打开，按 Enter 确认，Esc 返回，对战时按 F1 查看出招表。单人可以直接和电脑对战，双人共用一台设备。首次选人需要加载 3D 模型。

主菜单可进入单人对战、同屏双人、训练道场、招式试演和设置。网页版还可看放映厅。三位可操作角色、八个敬请期待席位。默认 90 秒三局两胜，实战每回合 25 点初始能量。训练道场能量自动补满。进入「设置 → 台词试听与替换」可逐条试听 94 段合成配音。

[43 秒完整对战](arena/Showcase.mp4)　·　[24 段奇招](arena/New-Moves.mp4)　·　[全部 53 段](arena/All-Moves.mp4)　·　[林黛玉 · 倒拔垂杨柳](arena/Daiyu-Willow.mp4)　·　[下载单文件游戏](arena/Rift-Rumble.html)　·　[操作指南](arena/README.md)　·　[招式和场景](arena/设计.md)

选择「招式试演」可慢放、逐帧查看、切换左右站位，也可点「练这招」亲自操作。林黛玉、八神庵、派大星各有七招基础动作和六招奇招。键盘 1 按 O，键盘 2 按小键盘 6，手柄按 RT。配合前、后、上、下方向切换招式，先跳再按可发动空中奇招。

要离线游玩，请解压后打开 `Rift-Rumble/Rift-Rumble.html`。网页版的 720p 放映厅按需加载，离线游戏内保留 53 段实时试演。另可试听[角色与裁判混剪](arena/Voice-Check.mp3)，开发者可查看[网页打包与验证](arena/PAGES.md)。

派大星半血进入[肌肉形态](派大星_Meshy/肌肉形态/使用说明.md)。八神庵已移除右手常驻紫焰，出招仍有短暂火焰效果。四套带动画的模型和导入指南在[动作库](arena/moves/使用说明.md)，合成配音分轨和台词表在[声音包](arena/Voice-Lines.zip)。下方为独立保存的原始素材库。

## 大乱斗角色素材库

[角色图鉴](角色图鉴.html) 收录 11 位角色的肖像与全身图。把仓库克隆到本地后，使用浏览器打开图鉴或下表中的离线预览页面。模型预览需要支持 WebGL 2 的浏览器。

| 角色 | 绑骨模型 | 离线预览 | 文件与使用说明 |
| --- | --- | --- | --- |
| 八神庵 | [GLB](八神庵_Meshy/IoriYagami_Rigged.glb) | [蓄势](八神庵_Meshy/八神庵_离线预览.html) | [八神庵](八神庵_Meshy/使用说明.md) |
| 派大星 | [GLB](派大星_Meshy/PatrickStar_Rigged.glb) | [点赞](派大星_Meshy/派大星_离线预览.html) | [派大星](派大星_Meshy/使用说明.md) |
| 诸葛亮 | [GLB](诸葛亮_Meshy/ZhugeLiang_Rigged.glb) | [持扇](诸葛亮_Meshy/诸葛亮_离线预览.html) | [诸葛亮](诸葛亮_Meshy/使用说明.md) |
| 蔡徐坤 | [GLB](蔡徐坤_Meshy/CaiXukun_Rigged.glb) | [托球](蔡徐坤_Meshy/蔡徐坤_离线预览.html) | [蔡徐坤](蔡徐坤_Meshy/使用说明.md) |
| 林黛玉 | [GLB](林黛玉_Meshy/LinDaiyu_Fixed.glb) | [修正版](林黛玉_Meshy/林黛玉_离线预览.html) | [林黛玉](林黛玉_Meshy/使用说明.md) |

各角色目录包含 Blender 工程、FBX、GLB、贴图、预览截图和文件校验清单。离线页面内嵌模型快照，修改源文件后不会自动更新。预览中的姿势用于检查绑定。

林黛玉另有[初版工程](林黛玉_3D/使用说明.md)和[初版预览](林黛玉_3D/模型预览.html)。图像资料见[全身图与网络来源](全身图与网络来源.md)、[全身图](全身图/)和[生成提示词](生成提示词.md)。
