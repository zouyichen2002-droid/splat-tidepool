# 退潮以后 After the Tide

一片能走动的像素潮间带。潮水会自己涨落，退下去以后，蹲在潮池边伸手碰一碰：海葵缩成一团，寄居蟹搬进更大的壳，石头底下的小蟹举起钳子，夜里还有章鱼从石缝里出来。看到的事会写进手记，一共 15 条。

**在线玩：<https://zouyichen2002-droid.github.io/splat-tidepool/>**

![退潮后的礁石全景](docs/screenshots/overview.jpg)

| 蹲下来，碰一下海葵 | 夜里，章鱼出来了 |
| --- | --- |
| ![大池](docs/screenshots/pool.jpg) | ![夜里的大池](docs/screenshots/night.jpg) |
| **傍晚涨潮** | **拆开看：成品、泼溅、法线、素模** |
| ![傍晚涨潮](docs/screenshots/tide.jpg) | ![四种看法](docs/screenshots/views.jpg) |

## 开始玩

- **Windows 桌面版**：到 [Releases](https://github.com/zouyichen2002-droid/splat-tidepool/releases/latest) 下载 `SplatTidepool.exe`（不到 2 MB），双击就能玩，不用安装，不用联网，F11 全屏。
- **在线**：点上面的链接。国内访问 GitHub Pages 可能较慢。
- **离线网页**（任何系统）：下载 [splat-tidepool.zip](https://zouyichen2002-droid.github.io/splat-tidepool/splat-tidepool.zip)（不到 200 KB），解压后双击 `splat-tidepool.html`，用 Chrome、Edge 或 Firefox 打开，也不用联网。

有独立显卡很流畅；核显测过，大约每秒三四十帧。真手机还没试过。

关于 Windows 桌面版：

- 用 Windows 10/11 自带的 WebView2 显示游戏；缺了会弹窗，并给出微软的下载页。
- exe 没有数字签名，第一次打开时 Windows 可能提示「已保护你的电脑」，点「更多信息」→「仍要运行」。
- 有两块显卡的电脑会优先用独立显卡。
- 手记存在 `%LOCALAPPDATA%\SplatTidepool`，和网页版各存各的；删掉这个文件夹就从头开始。

## 操作

| 动作 | 结果 |
|---|---|
| 点礁石、W A S D | 走路 |
| 点水池，或走近后按 F | 蹲下来看；再按 F 或 Esc 站起来 |
| 蹲下后移动鼠标、点一下 | 手指靠近、碰 |
| 蹲下后拖动、滚轮 | 换个地方看、凑近 |
| 站着时拖动，Q / E | 转镜头 |
| 左下角的滑杆和按钮 | 涨潮退潮、换清晨午后傍晚夜里 |
| 1 2 3 4 | 成品、泼溅、法线、素模 |

有几条要等条件：贻贝要涨潮，红章鱼要夜里，寄居蟹要推空螺壳给它，翻开的石头要放回去。

## 画面是怎么画出来的

没有图片素材，也没有现成模型，全部由代码生成。

1. **打散**：岩石、海藻、动物的表面都打散成小椭圆片（splat），一共五十多万片。每片只记位置、朝向、大小和一种颜色。
2. **打光**：显卡每一帧给每片算一次光，所以能随时换天光、点马灯。角落该多暗，在加载时先算好。
3. **变成像素**：先画在一张小画布上，把颜色压成二十几级，加上网点抖动，再整数倍放大。

这里借的是「高斯泼溅」用小片拼画面的办法，不是用照片重建出来的那种数据。

水分四步：

1. **水位**：从海边往地形里灌水，路上最高的那道石坎就是池子的水面。
2. **折射**：斜着看水，水下的东西显得更浅。按折射率 1.33 把水下的片往水面压。
3. **透明**：先画好水下的一切并留下深度，再画水面，水越深红光吃掉越多，最后加上晃动的光网。
4. **倒影**：镜头没有近大远小，反射光线在屏幕上笔直向上，沿这一列找碰到的东西，不用把场景再画一遍。

## 从源码运行

```bash
git clone https://github.com/zouyichen2002-droid/splat-tidepool.git
cd splat-tidepool
npm install
npm start          # http://127.0.0.1:8740（三维库从 jsDelivr 加载，需要联网）
npm test           # 不开浏览器，把 15 条手记各动手做一遍
npm run build      # 在 dist/ 里打出离线网页和 zip
npm run build:exe  # 再打包 exe（只能在 Windows 上，第一次会从 NuGet 下载 WebView2 组件）
```

需要 Node.js 22.2 或更新。推送到 `main` 后，GitHub Actions 会先跑 `npm test`，通过了才更新在线版。

- `world.js` 地形、水位、分带、海藻、藤壶和贻贝、人
- `creatures.js` 14 种动物和能翻的石头：模型、动作、手记
- `splat.js` 泼溅片、遮蔽、泼溅和水面的着色器
- `main.js` 潮汐、走路、蹲下、触碰、天光、界面
- `exe/` Windows 桌面版的外壳（C#），把离线网页装进一个窗口
- `scripts/` 本地服务、检查、打包、画图标

### 加一种动物

在 `creatures.js` 里改四处：

1. `NOTES` 加一条手记：名字、提示、看到了什么、背后的事。
2. `buildLife` 里捏出模型，用 `find` 找一处水深合适的地方放下。
3. `U` 里写它每一帧怎么动。
4. `POKE` 里写碰了会怎样，做到了就 `E.note('它的代号')`。

再到 `scripts/test.mjs` 的 `DO` 里写怎么触发它，`npm test` 会真的做一遍。

## 哪些是真的，哪些是简化

真的潮水从低到高要约六小时，这里两分多钟；真的四层分带要宽得多，这里压在几米里；动物都画大了一些。手记里写的事来自下面这些资料：

- 群居海葵的战线：[Francis 1973](https://archive.org/download/biostor-9104/biostor-9104.pdf)，[Science News Explores](https://www.snexplores.org/article/clone-wars)
- 海星与关键种：[Nature Scitable](https://www.nature.com/scitable/knowledge/library/keystone-species-15786127)
- 贻贝床的下边界：[Paine 1974 摘要](https://pubmed.ncbi.nlm.nih.gov/28308255/)
- 海胆挖坑：[Russell 等 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5821313)
- 寄居蟹换壳的空位链：[Scientific American](https://scientificamerican.com/article/life-shell-game-hermit-crabs-exchange-shells)
- 潮池杜父鱼回家：[Tidepool sculpin](https://en.wikipedia.org/wiki/Tidepool_sculpin)
- 帽贝回家：[Animal Diversity Web](https://animaldiversity.org/accounts/Lottia_gigantea)
- 达尔文与藤壶：[Darwin Correspondence Project](https://www.darwinproject.ac.uk/commentary/life-sciences/darwin-and-barnacles)；藤壶怕影子：[1972 年论文](https://archive.org/download/biostor-9366/biostor-9366.pdf)
- 鹅颈藤壶与黑雁：[Barnacle goose myth](https://en.wikipedia.org/wiki/Barnacle_goose_myth)，[UC Santa Cruz](https://marine.ucsc.edu/?p=939)
- 滨螺待在水外：[美国国家公园管理局](https://www.nps.gov/glba/learn/nature/snails-limpets-chitons.htm)
- 翻石头要放回原样：[美国国家公园管理局](https://www.nps.gov/pore/planyourvisit/tidepooling.htm)
- 条纹岸蟹：[Pachygrapsus crassipes](https://en.wikipedia.org/wiki/Pachygrapsus_crassipes)，[Animal Diversity Web](https://animaldiversity.org/accounts/Pachygrapsus_crassipes)
- 海蛞蝓借用刺细胞：[Animal Diversity Web](https://animaldiversity.org/accounts/Hermissenda_crassicornis)
- 红章鱼：[East Pacific red octopus](https://en.wikipedia.org/wiki/East_Pacific_red_octopus)

下面这些按常识写，没有逐条找来源：海葵黏手是因为刺细胞；海葵、帽贝、贻贝、滨螺被碰后收缩；海星抬腕尖；海胆转刺；岸蟹举钳；海蛞蝓竖起突起；章鱼喷墨；浪花在夜里发蓝光。

真去海边：不要硬拽石头上的海星，不要把动物带走，翻开的石头要放回原样。

## 相关项目

同一个题材的另外两个版本：[潮池](https://github.com/zouyichen2002-droid/tidepool)（像素画，12 个水池）和[潮池 · 方块版](https://github.com/zouyichen2002-droid/tidepool-voxel)（小方块搭的整个潮间带）。

## 致谢

画风受 Eddie Lee（[@eddietree](https://x.com/eddietree)）的像素泼溅场景启发。代码和模型都是在这里重新写的，没有使用原作者的代码或素材。

## 开源协议

代码按 [MIT](LICENSE) 开源。三维库是 three.js r170（MIT），exe 里还带着微软的 WebView2 组件。许可全文见 [`THIRD-PARTY-NOTICES.txt`](THIRD-PARTY-NOTICES.txt)。

---

## English

**After the Tide** is a small walkable intertidal reef drawn entirely with splats. The tide rises and falls on its own. When it is out, crouch at the edge of a pool and touch things: anemones fold up, a hermit crab moves into the bigger shell you push over, a shore crab under a rock raises its claws, and at night an octopus leaves its crevice. What you see goes into a notebook with 15 entries. The interface and the notes are in Chinese.

- **Play online:** <https://zouyichen2002-droid.github.io/splat-tidepool/>
- **Windows:** `SplatTidepool.exe` from [Releases](https://github.com/zouyichen2002-droid/splat-tidepool/releases/latest) (Windows 10/11, under 2 MB, no install, works offline, F11 for full screen). It is unsigned, so SmartScreen may ask you to confirm.
- **Offline page:** [splat-tidepool.zip](https://zouyichen2002-droid.github.io/splat-tidepool/splat-tidepool.zip) (under 200 KB). Unzip and open `splat-tidepool.html`; no network needed.
- **Controls:** click rock or use WASD to walk, click a pool or press F to crouch, click to touch, drag and scroll to look around and zoom, Q / E to turn. Keys 1 to 4 show the final image, the bare splats, normals and the unpainted model.

**How it works.** Every surface is scattered into small ellipses, a little over half a million, each with one position, orientation, size and colour. They are lit once per splat on the GPU, rendered to a small canvas, quantised with ordered dithering and scaled up by a whole number. Pool levels come from a priority flood over the height map; refraction squashes underwater splats toward the surface; reflections walk straight up the screen column, because that is where reflected rays go with an orthographic camera. The splats are generated by code, not reconstructed from photos.

**Develop:** `npm install`, then `npm start`, `npm test` (performs all 15 observations without a browser) `npm run build` and, on Windows, `npm run build:exe`. Needs Node.js 22.2 or newer.

The look is inspired by the pixel splat scenes of Eddie Lee ([@eddietree](https://x.com/eddietree)); no code or assets from that work are used. Built with [three.js](https://threejs.org) r170. Licensed under MIT.
