# 退潮以后 After the Tide

一整条能走的像素海岸。潮水会自己涨落；退下去以后，沿着岸边走，蹲下来伸手碰一碰：海葵缩成一团，沙钱从沙里站起来，石柱敲得出旋律，桥头的蟹笼可以拉上来看看里面有什么。看到的事会写进手记，一共 42 条。

**在线玩：<https://zouyichen2002-droid.github.io/splat-tidepool/>**

![整条海岸，从左到右：海草湾、沉船滩、退潮礁、石拱湾、旧栈桥](docs/screenshots/coast.jpg)

| 海草湾，清晨 | 沉船滩，傍晚 |
| --- | --- |
| ![海草湾](docs/screenshots/meadow.jpg) | ![沉船滩](docs/screenshots/beach.jpg) |
| **退潮礁，午后** | **石拱湾，刚开始涨潮** |
| ![退潮礁](docs/screenshots/reef.jpg) | ![石拱湾](docs/screenshots/arch.jpg) |
| **旧栈桥，夜里** | **把蟹笼拉上来，量一量再放回去** |
| ![旧栈桥](docs/screenshots/pier.jpg) | ![量珍宝蟹](docs/screenshots/pot.jpg) |
| **夜里搅一搅水，水会发光** | **夜里，章鱼出来了** |
| ![夜光](docs/screenshots/glow.jpg) | ![夜里的大池](docs/screenshots/night.jpg) |

## 五个地方

| 地方 | 去那里看什么 |
|---|---|
| 海草湾 | 藏在海草里的海龙，半透明的狮鬃海蛞蝓，海月水母；泥滩上的鬼虾和会喷水的马蛤；站着不动，等一只大蓝鹭出手 |
| 沉船滩 | 倒着挖沙的沙蟹，追着浪跑的三趾滨鹬，海草堆底下的跳虾，抹平了又长回来的沙纹，会站起来的沙钱，住在木头里的船蛆 |
| 退潮礁 | 海葵、海胆、贻贝和藤壶，会搬家的寄居蟹，认得路的杜父鱼，石头底下的岸蟹，夜里的红章鱼 |
| 石拱湾 | 敲得响的六角石柱，海蚀洞里的橙杯珊瑚，浪头上的海棕榈和黑石鳖，晾翅膀的鸬鹚 |
| 旧栈桥 | 桥头的蟹笼，断桩上的羽状海葵和羽毛管虫，从高处摔螺的乌鸦，浮台上的海豹 |

五个地方连在一起，可以一直走过去，也可以点屏幕上方的地名直接到。

## 开始玩

- **Windows 桌面版**：到 [Releases](https://github.com/zouyichen2002-droid/splat-tidepool/releases/latest) 下载 `SplatTidepool.exe`（不到 2 MB），双击就能玩，不用安装，不用联网，F11 全屏。
- **在线**：点上面的链接。国内访问 GitHub Pages 可能较慢。
- **离线网页**（任何系统）：下载 [splat-tidepool.zip](https://zouyichen2002-droid.github.io/splat-tidepool/splat-tidepool.zip)（两百多 KB），解压后双击 `splat-tidepool.html`，用 Chrome、Edge 或 Firefox 打开，也不用联网。

打开以后先铺你脚下那一块，其余四块在后台接着铺：独立显卡约 5 秒，核显约 20 秒，铺好了上方的地名才点得动。关掉再打开，人还在上次待的地方。有独立显卡很流畅；一块很弱的核显测过，1080p 每秒三四十帧，再低会自动少画一些片。真手机还没试过。

关于 Windows 桌面版：

- 用 Windows 10/11 自带的 WebView2 显示游戏；缺了会弹窗，并给出微软的下载页。
- exe 没有数字签名，第一次打开时 Windows 可能提示「已保护你的电脑」，点「更多信息」→「仍要运行」。
- 有两块显卡的电脑会优先用独立显卡。
- 手记和上次待的地方存在 `%LOCALAPPDATA%\SplatTidepool`，和网页版各存各的；删掉这个文件夹就从头开始。

## 操作

| 动作 | 结果 |
|---|---|
| 点地面、W A S D | 走路 |
| 点上方的地名 | 直接过去 |
| 点水池，或走近后按 F | 蹲下来看；再按 F 或 Esc 站起来 |
| 蹲下后移动鼠标、点一下 | 手指靠近、碰 |
| 站着时点鸟和海豹 | 惊动它们 |
| 蹲下后拖动、滚轮 | 换个地方看、凑近 |
| 站着时拖动，Q / E | 转镜头 |
| 左下角的滑杆和按钮 | 涨潮退潮、换清晨午后傍晚夜里 |
| 1 2 3 4 | 成品、泼溅、法线、素模 |

点右上角的「手记」看提示。有几条要等条件：贻贝要涨潮；红章鱼和夜光要夜里；大蓝鹭、三趾滨鹬和乌鸦要站住别动；寄居蟹要推空螺壳给它；翻开的石头、拉上来的蟹笼要放回去。

## 画面是怎么画出来的

没有图片素材，也没有现成模型，全部由代码生成。

![拆开看：成品、泼溅、法线、素模](docs/screenshots/views.jpg)

1. **打散**：地面、海藻、船、动物的表面都打散成小椭圆片（splat），一共两百多万片。每片只记位置、朝向、大小和一种颜色。
2. **打光**：显卡每一帧给每片算一次光，所以能随时换天光、点马灯。角落该多暗，在铺地时先算好。
3. **变成像素**：先画在一张小画布上，把颜色压成二十几级，加上网点抖动，再整数倍放大。

这里借的是「高斯泼溅」用小片拼画面的办法，不是用照片重建出来的那种数据。

水分四步：

1. **水位**：从海边往地形里灌水，路上最高的那道石坎就是池子的水面。
2. **折射**：斜着看水，水下的东西显得更浅。按折射率 1.33 把水下的片往水面压。
3. **透明**：先画好水下的一切并留下深度，再画水面，水越深红光吃掉越多，最后加上晃动的光网。
4. **倒影**：镜头没有近大远小，反射光线在屏幕上笔直向上，沿这一列找碰到的东西，不用把场景再画一遍。

海岸分成五块，每块 14 米宽。铺一块地要一两秒，全部等完太久，所以把这件事切成很多小段，每一帧画完以后做几毫秒，走近了再让它从地里长出来。

## 从源码运行

```bash
git clone https://github.com/zouyichen2002-droid/splat-tidepool.git
cd splat-tidepool
npm install
npm start          # http://127.0.0.1:8740（三维库从 jsDelivr 加载，需要联网）
npm test           # 不开浏览器，铺出整条海岸，把 42 条手记各动手做一遍
npm run build      # 在 dist/ 里打出离线网页和 zip
npm run build:exe  # 再打包 exe（只能在 Windows 上，第一次会从 NuGet 下载 WebView2 组件）
```

需要 Node.js 22.2 或更新。推送到 `main` 后，GitHub Actions 会先跑 `npm test`，通过了才更新在线版。

- `zones/` 五块地，一个文件一块：地形、颜色、摆了什么
- `life/` 每块地的动物和手记；`kit.js` 是公用的画法，`common.js` 是好几处都有的动物
- `coast.js` 把几块地接起来：高度、水位、铺地面；`grid.js` 是网格的大小
- `growth.js` 海藻、藤壶、贻贝、草；`props.js` 船、电线杆这类摆设；`person.js` 人
- `walk.js` 哪里能站、怎么走过去
- `splat.js` 泼溅片、遮蔽、泼溅和水面的着色器
- `main.js` 潮汐、走路、蹲下、触碰、天光、界面、边走边铺
- `exe/` Windows 桌面版的外壳（C#），把离线网页装进一个窗口
- `scripts/` 本地服务、检查、打包、画图标

### 加一块地

新的地接在最右边。先写地形，`zones/cove.js`：

```js
import { profile, rockAt } from '../coast.js';
import { V0, ZW } from '../grid.js';
import { basin, sand } from './beach.js';

const C = V0 + ZW * 5.5;                                                      // 第六块地，正中间的 v
const prof = profile([[-7, 1.1], [-3, .6], [1, .1], [4, -.6], [7, -1.7]]);    // 从岸上到海里，每一处多高
const dip = { id: 'dip', name: '小水坑', u: 0, v: C, ru: .8, rv: 1.1, dep: .35, rim: .15, h: 2.2, el: .95, stand: [-1.5, C] };
export default {
  id: 'cove', name: '小沙湾', start: [-3, 0], soft: [176, 150, 112], spots: [dip], lights: [],
  raw: (x, z, u, v) => basin(prof(u), dip, x, z, u, v),                       // 高度：一面坡，挖一个水坑
  tint: (x, y, z, ny, water, u) => sand(x, y, z, u),                          // 颜色
  *build(ground) { rockAt(ground, 1.6, C + 2.5, .5, .4, .4, .1, 1); yield; }  // 摆东西
};
```

再写住在那里的动物，`life/cove.js`：

```js
import { Cloud } from '../splat.js';
import { m } from './kit.js';
import { common } from './common.js';

export const notes = [['cuke', '海参', '小水坑里，碰一下', '它缩短了一截，摸着硬了起来。', '这里写它背后的事，记得查来源。']];
export function* life(L) {
  const { add, find, mesh, U, POKE } = L, { wet } = common(L), body = new Cloud(1024);
  body.in(0, .03, 0).ball(.04, .03, .12, m([150, 60, 50]), .008); body.out();
  add('cuke', 'dip', ...find('dip', 0, 0, wet(.1)), .1).root.add(mesh(body));                    // 放进水坑
  U.cuke = (c, E) => { c.k = Math.max(0, (c.k || 0) - E.dt); c.root.scale.z = 1 - .4 * c.k; };   // 每一帧
  POKE.cuke = (c, E) => { c.k = 1; E.note('cuke'); };                                            // 碰到了
  yield;
}
```

最后照着别的地，在 `zones/index.js` 的 `LIST` 末尾接上 `{ ...cove, ...coveLife }`，把 `grid.js` 里的 `NZ` 改成 6。`npm test` 会自动查新地：水坑漏不漏，路通不通，手记做不做得到。

### 加一种动物

在 `life/` 里那块地的文件改四处：`notes` 加一条手记，`life` 里捏出模型并放好，`U` 里写每一帧怎么动，`POKE` 里写碰了会怎样，做到了就 `E.note('它的代号')`。蹲下碰一下就能看到的，测试会自己试；要别的步骤，在 `scripts/test.mjs` 的 `DO` 里写怎么做。

## 哪些是真的，哪些是简化

真的潮水从低到高要约六小时，这里两分多钟；真的四层分带要宽得多，这里压在几米里；动物都画大了一些，主要是北美西海岸的种类；这五种海岸也不会挤在七十米里。

<details>
<summary><b>手记里的事来自这些资料</b>（点开）</summary>

**海草湾**

- 海草，活了 1402 年：[GEOMAR](https://www.geomar.de/en/news/article/neue-genetische-uhr-entdeckt-aelteste-bekannte-meerespflanze)，[Phys.org](https://phys.org/news/2024-06-genetic-clock-oldest-marine-seagrass.html)
- 海龙：[Bay Nature](https://baynature.org/?p=66686)，[EOL](https://eol.org/pages/46567531/articles)
- 狮鬃海蛞蝓：[Melibe leonina](https://en.wikipedia.org/wiki/Melibe_leonina)，[Walla Walla University](https://inverts.wallawalla.edu/Mollusca/Gastropoda/Opisthobranchia/Nudibranchia/Dendronotacea/Melibe_leonina.html)
- 海月水母：[Espace pour la vie](https://espacepourlavie.ca/en/biodome-fauna/common-moon-jelly)，[Animal Diversity Web](https://animaldiversity.org/accounts/Aurelia_aurita/)
- 鬼虾：[华盛顿州生态部](https://ecology.wa.gov/blog/october-2022/if-the-spirit-moves-mud-the-burrowing-ghost-shrimp)，[Animal Diversity Web](https://animaldiversity.org/accounts/Neotrypaea_californiensis/)
- 马蛤：[WDFW](https://wdfw.wa.gov/species-habitats/species/tresus-capax)，[华盛顿州生态部](https://ecology.wa.gov/blog/july-2021/the-gaper-clam-lives-in-the-shadows-of-giants)
- 大蓝鹭：[All About Birds](https://www.allaboutbirds.org/guide/great_blue_heron)，[Audubon](https://www.audubon.org/magazine/why-do-herons-have-long-necks)
- 夜光：[Latz Laboratory](https://latzlab.ucsd.edu/?p=264)，[Phys.org](https://phys.org/news/2019-06-dinoflagellate-plankton-predators-wont.pdf)

**沉船滩**

- 沙蟹：[Emerita analoga](https://en.wikipedia.org/wiki/Emerita_analoga)，[Walla Walla University](https://inverts.wallawalla.edu/Arthropoda/Crustacea/Malacostraca/Eumalacostraca/Eucarida/Decapoda/Anomura/Family_Hippidae/Emerita_analoga.html)
- 三趾滨鹬：[All About Birds](https://www.allaboutbirds.org/guide/Sanderling/lifehistory)
- 跳虾：[蒙特雷湾国家海洋保护区](https://montereybay.noaa.gov/sitechar/sandy3.html)，[KQED](https://www.kqed.org/science/1972559)
- 沙纹与赫莎·艾尔顿：[Hertha Ayrton](https://en.wikipedia.org/wiki/Hertha_Ayrton)，[History Today](https://www.historytoday.com/archive/great-debates/how-hertha-ayrton-made-waves)，[Wave-formed ripple](https://en.wikipedia.org/wiki/Wave-formed_ripple)
- 沙钱：[Bay Nature](https://baynature.org/article/the-west-coasts-living-sand-dollars/)，[华盛顿州生态部](https://ecology.wa.gov/blog/august-2021/another-day-another-pacific-sand-dollar)
- 月螺、沙领子、带圆洞的贝壳：[华盛顿州生态部](https://ecology.wa.gov/blog/april-2017/eyes-under-puget-sound-critter-of-the-month-the)，[University of Puget Sound](https://www.pugetsound.edu/moon-snail)
- 船蛆与盾构：[Teredo navalis](https://en.wikipedia.org/wiki/Teredo_navalis)，[Animal Diversity Web](https://animaldiversity.org/accounts/Teredo_navalis)，[哈佛自然史博物馆](https://whatsinaname.hmnh.harvard.edu/shipworm)，[Smithsonian](https://www.smithsonianmag.com/history/the-epic-struggle-to-tunnel-under-the-thames-14638810/)

**退潮礁**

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

**石拱湾**

- 玄武岩石柱在多少度裂开：[Lamur 等 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5897544)，[利物浦大学](https://news.liverpool.ac.uk/2018/04/12/hot-warm-or-cold-new-insight-into-how-giants-causeway-was-formed/)
- 《赫布里底》序曲：[The Hebrides](https://en.wikipedia.org/wiki/The_Hebrides_(overture))，[Fingal's Cave](https://en.wikipedia.org/wiki/Fingal%27s_Cave)，[门德尔松 1829 年写下的开头](https://commons.wikimedia.org/wiki/File:Hebrides_sketch.jpg)
- 橙杯珊瑚的宝宝爬多远：[Gerrodette 1981](https://pubmed.ncbi.nlm.nih.gov/28565289/)
- 黑石鳖：[Animal Diversity Web](https://animaldiversity.org/accounts/Katharina_tunicata)，[UC Santa Cruz](https://marine.ucsc.edu/?p=986)
- 海棕榈：[UC Santa Cruz](https://marine.ucsc.edu/target/target-species-postelsia.html)，[Nielsen 等 2006](https://blanchet.grit.ucsb.edu/pdfs/nielsen_etal2006.pdf)
- 鸬鹚晾翅膀：[Stanford](https://web.stanford.edu/group/stanfordbirds/text/essays/Spread-Wing_Postures.html)，[羽毛吃水的研究](https://pmc.ncbi.nlm.nih.gov/articles/PMC4032543)

**旧栈桥**

- 羽状海葵：[University of Puget Sound](https://www.pugetsound.edu/plumose-anemone)，[Memorial University](https://www.mun.ca/osc/oscedu/msenile.php)
- 羽毛管虫：[Walla Walla University](https://inverts.wallawalla.edu/Annelida/Sabellidae/Eudistylia_vancouveri.html)，[University of Puget Sound](https://www.pugetsound.edu/feather-duster-worm)
- 珍宝蟹的规矩：[WDFW 手册](https://wdfw.wa.gov/sites/default/files/2023-02/sport-crab-pamphlet.pdf)
- 乌鸦摔螺：[Zach 1979](https://scilit.com/publications/3246289865b687558619a9ed0d6aaf38)，[UC Berkeley 讲义](https://ib.berkeley.edu/labs/slatkin/eriq/classes/biol472/lectnotes/lect6_26_First24.pdf)
- 港海豹的胡须：[Dehnhardt 等 2001](https://doi.org/10.1126/science.1060514)，[Nature](https://www.nature.com/articles/news010712-2)

</details>

动物被碰以后的样子（缩、躲、喷水、举钳子、喷墨），大多按常识做，没有逐条找来源。

真去海边：不要硬拽石头上的海星，不要把动物带走，翻开的石头要放回原样。

## 相关项目

同一个题材的另外两个版本：[潮池](https://github.com/zouyichen2002-droid/tidepool)（像素画，12 个水池）和[潮池 · 方块版](https://github.com/zouyichen2002-droid/tidepool-voxel)（小方块搭的整个潮间带）。

## 致谢

画风受 Eddie Lee（[@eddietree](https://x.com/eddietree)）的像素泼溅场景启发。代码和模型都是在这里重新写的，没有使用原作者的代码或素材。

## 开源协议

代码按 [MIT](LICENSE) 开源。三维库是 three.js r170（MIT），exe 里还带着微软的 WebView2 组件。许可全文见 [`THIRD-PARTY-NOTICES.txt`](THIRD-PARTY-NOTICES.txt)。

---

## English

**After the Tide** is a walkable stretch of coast drawn entirely with splats: a seagrass bay, a beach with a wrecked boat, a rocky reef, a cove of basalt columns and an old pier. The tide rises and falls on its own. When it is out, walk along the shore, crouch and touch things: anemones fold up, sand dollars stand on edge when you stir the water, the columns ring when you tap them, and the crab pot at the end of the pier can be hauled up. What you see goes into a notebook with 42 entries. The interface and the notes are in Chinese.

- **Play online:** <https://zouyichen2002-droid.github.io/splat-tidepool/>
- **Windows:** `SplatTidepool.exe` from [Releases](https://github.com/zouyichen2002-droid/splat-tidepool/releases/latest) (Windows 10/11, under 2 MB, no install, works offline, F11 for full screen). It is unsigned, so SmartScreen may ask you to confirm.
- **Offline page:** [splat-tidepool.zip](https://zouyichen2002-droid.github.io/splat-tidepool/splat-tidepool.zip) (a little over 200 KB). Unzip and open `splat-tidepool.html`; no network needed.
- **Controls:** click the ground or use WASD to walk, click a place name at the top to go there, click a pool or press F to crouch, click to touch, drag and scroll to look around and zoom, Q / E to turn. Keys 1 to 4 show the final image, the bare splats, normals and the unpainted model.

**How it works.** Every surface is scattered into small ellipses, a little over two million, each with one position, orientation, size and colour. They are lit once per splat on the GPU, rendered to a small canvas, quantised with ordered dithering and scaled up by a whole number. Pool levels come from a priority flood over the height map; refraction squashes underwater splats toward the surface; reflections walk straight up the screen column, because that is where reflected rays go with an orthographic camera. The coast is built one 14-metre section at a time: the one you stand on first, the rest in a few spare milliseconds per frame. The splats are generated by code, not reconstructed from photos.

**Develop:** `npm install`, then `npm start`, `npm test` (builds the whole coast and performs all 42 observations without a browser), `npm run build` and, on Windows, `npm run build:exe`. Needs Node.js 22.2 or newer. To add a section, write one file in `zones/` and one in `life/`, append them to `LIST` in `zones/index.js` and raise `NZ` in `grid.js`; the tests pick it up on their own.

The look is inspired by the pixel splat scenes of Eddie Lee ([@eddietree](https://x.com/eddietree)); no code or assets from that work are used. Built with [three.js](https://threejs.org) r170. Licensed under MIT.
