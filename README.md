# Refrain · 铃兰遗迹

《Refrain》是一款二维横版解谜游戏。旅人在雨廊中醒来，沿途可以看见铃兰的歌声，也能借自己的落地声开启石门。游戏包含序章和第一章的四个房间「留声」「借高」「回首」「余响」。

## 开始游戏

下载并完整解压源码，用桌面版 Chrome 或 Edge 打开 [index.html](index.html)。请让 `src/` 和 `assets/` 与入口文件保持在同一目录下。游戏可以离线运行，无需安装依赖或启动服务器。

按 A 或 D 从标题画面出发。首次移动或跳跃后浏览器会启用声音。走到谷底后继续向右即可进入第一章。进度仅在当前页面中保留，刷新或关闭页面会重新开始。

| 操作 | 按键 |
| --- | --- |
| 左右移动 | A、D 或方向键 ←、→ |
| 跳跃 | 空格 |
| 拿起或放下铃兰 | E |
| 聆听，显示声波 | 按住鼠标右键或 Shift |
| 回到当前安全点 | R |
| 从序章重新开始 | Shift + R |
| 暂停或继续 | Esc |
| 静音或恢复声音 | M |
| 切换全屏 | F |
| 显示或隐藏调试读数 | F3 |

## 实现

项目采用原生 JavaScript、Canvas 2D 和 Web Audio。脚步、落地和铃兰都会在二维网格中激起声波。游戏每秒推进 120 个模拟步，机关读取所在位置附近的声压。聆听模式把同一个声场显示在画面中。即使关闭扬声器，玩家仍可观察声纹来解谜。

| 文件 | 作用 |
| --- | --- |
| [index.html](index.html)、[src/game.css](src/game.css)、[src/app.js](src/app.js) | 页面入口、布局与输入 |
| [src/world.js](src/world.js)、[src/rooms.js](src/rooms.js) | 序章地形与第一章关卡 |
| [src/game.js](src/game.js)、[src/mechanisms.js](src/mechanisms.js) | 角色运动、交互、升降台与石门判定 |
| [src/field.js](src/field.js)、[src/pressure.js](src/pressure.js) | 声波传播与可视化 |
| [src/renderer.js](src/renderer.js)、[src/chapter-art.js](src/chapter-art.js)、[assets/](assets/) | 场景绘制与美术资源 |
| [src/score.js](src/score.js) | 音乐、音效与空间混音 |

## 可选的构建与测试

以下命令在项目根目录中运行，使用 Node.js 24 的内置模块。直接游玩可以跳过这一步。

生成可单独拷贝的离线 HTML 文件。

```sh
node tools/standalone.cjs "dist/Refrain-第一章.html"
```

用四条操作路线从序章模拟到第一章结束，检查房间顺序、开门事件和通关状态。

```sh
node tests/alternate.cjs
```

测试结果写入 `records/alternate.json`。这项测试只运行游戏逻辑，画面和声音可以通过打开游戏入口检查。
