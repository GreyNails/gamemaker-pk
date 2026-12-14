# 次元擂台网页版

[进入游戏](https://greynails.github.io/gamemaker-pk/)　·　[放映厅](https://greynails.github.io/gamemaker-pk/Theatre.html)

项目用 `main` 保存源码和素材，用 `gh-pages` 的根目录提供网页。仓库首页的「立即游玩」和右侧网站链接均直接打开游戏。首次启动时浏览器会加载脚本和主菜单背景。进入选人页后再加载模型，打开「放映厅」后再请求视频。

## 从 main 导出

在 `arena` 目录执行。仅导出已提交的网页文件需要 Node.js 22。若改动客户端源码，先按[开发说明](README.md)安装依赖并运行 `npm run build` 和 `npm test`。若改动视频，应一并更新 `All-Moves.mp4` 和 `Theatre.html`。

```sh
out=$(mktemp -d)
node tools/pages.mjs "$out/gamemaker-pk"
python3 -m http.server 8080 --bind 127.0.0.1 --directory "$out"
```

用浏览器打开 [本地子路径](http://127.0.0.1:8080/gamemaker-pk/)。建议使用支持字节范围请求的静态服务器测试视频跳转。导出工具只接受新目录或空目录，按清单写出游戏、27 个资源文件、授权文本、放映厅和两辑 720p 合集。网页不依赖本机服务配置、完整开发工程或 1080p 母带。

## 复核

另开终端进入 `arena`，安装 Playwright 和 Chromium 后运行以下检查。可将地址换成已部署的 HTTPS 地址。页面测试会模拟下载中断，检查重试按钮、字体、相对链接、放映厅和角色试听。视频测试会检查横竖屏、连播、慢放和 53 个章节。

```sh
export GAME_URL=http://127.0.0.1:8080/gamemaker-pk/
PAGES_VARIANT=web node tests/pages.cjs
PAGES_VARIANT=web node tests/theatre.cjs
node tests/play.cjs
```

## 更新站点

将核验过的导出目录内容（含 `.nojekyll`）提交到现有 `gh-pages` 分支的根目录。提交前检查目录与上次发布的差异，确保无需上传任何本地路径、密钥和访问配置。推送后查看 [Pages 部署记录](https://github.com/GreyNails/gamemaker-pk/deployments)，再点仓库首页的入口复核。

`main` 上的模型独立预览脚本默认监听回环地址。从模型的 `网页` 目录执行 `python3 serve.py`，或通过 `--host` 和 `--port` 指定本机的局域网地址与端口。
