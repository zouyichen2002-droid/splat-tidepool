// 打出两个文件：
//   dist/splat-tidepool.html          三维库和代码全部内嵌的单个网页，双击就能打开，不用联网。在线版和 exe 里装的都是它
//   dist/splat-tidepool-vX.Y.Z.zip    这个网页加上说明和许可
import { build } from 'esbuild';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { deflateRawSync, crc32 } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (...p) => path.join(root, ...p), text = f => readFile(at(f), 'utf8');
const pkg = JSON.parse(await text('package.json')), license = await text('LICENSE'), notices = await text('THIRD-PARTY-NOTICES.txt');
let html = await text('index.html');
const swap = (re, to, what) => { if (!re.test(html)) throw new Error('index.html 里找不到' + what); html = html.replace(re, () => to); };

const out = await build({ entryPoints: [at('main.js')], bundle: true, format: 'esm', target: 'es2022', minify: true, charset: 'utf8', legalComments: 'eof', write: false, logLevel: 'warning' });
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

swap(/<script type="importmap">[\s\S]*?<\/script>\s*/, '', 'importmap');
swap(/<script type="module" src="main\.js"[^>]*><\/script>/, `<script type="module">\n${js}</script>`, '入口脚本');
// 许可文字跟着网页走：单独拿走这一个文件时也还在
if (/<\/script/i.test(license + notices)) throw new Error('许可文字里有 </script');
swap(/<\/body>/, `<script type="text/plain" id="licenses">\n退潮以后 v${pkg.version}  ${pkg.homepage}\n\n${license}\n\n${notices}</script>\n</body>`, '</body>');
if (/cdn\.jsdelivr|<script[^>]+src=|<link[^>]+href="(?!data:)/.test(html)) throw new Error('还有没内嵌的外部文件');

await rm(at('dist'), { recursive: true, force: true }); await mkdir(at('dist'));
await writeFile(at('dist/splat-tidepool.html'), html);
console.log(`dist/splat-tidepool.html  ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);

const readme = `退潮以后 v${pkg.version} 离线版

怎么打开
  1. 把整个文件夹解压出来（不要在压缩包里直接打开）。
  2. 双击 splat-tidepool.html，用 Chrome、Edge 或 Firefox 打开。不需要联网。

操作
  点地面，或 W A S D     走路，沿着海岸能从头走到尾；往水深的地方走，就潜下去了
  点水池，或走近后按 F   蹲下来看，在水里是停下来看；再按 F 或 Esc 站起来、游开
  蹲下后点一下           伸手碰
  蹲下后拖动、滚轮       换个地方看、凑近
  站着时拖动，Q / E      转镜头
  点上边的地名，或按 M   打开地名表，挑一个地方直接过去；还没铺好的会先铺它，几秒钟就到
  1 2 3 4                成品、泼溅、法线、素模

手记一共 140 条，点右上角的「手记」看提示。有几条要等条件：
  退潮      硫磺滩的热沙坑、河口的沙坝
  涨潮      贻贝、灰鲸；会浮的巢要等潮水涨到最高
  夜里      退潮礁的红章鱼、夜光、草莓海葵、蟾鱼、灯塔的透镜、小溪的漂流网、侧腕水母、
            鲱鱼、黑鲍；银汉鱼要夜里潮水涨到最高
  看天光    雾滴在清晨，帝王蝶在午后
  停住别动  大蓝鹭、三趾滨鹬、乌鸦、豹纹鲨、招潮蟹、月见草、长脚鹬、鲱鱼
  动手      寄居蟹要推空螺壳给它，比目鱼要赶到棋盘上，雪鸻要一路跟着它走；假鸟头和红棍子都要递给小海鸥，
            两只白冠带鹀都要点一下；闸门的手轮要多摇几下，盐蝇按进水里过一会儿再松手；
            海底泉的三个热水口、三根白丝、三只满月蛤都要点到；
            翻开的石头、掀起的木板、拉上来的蟹笼要放回去

需要支持 WebGL 2 的浏览器，有独立显卡会更流畅。手记保存在浏览器里。
Windows 用户也可以在发布页下载 SplatTidepool.exe：双击就能玩，F11 全屏。

源代码和资料来源：${pkg.homepage}
开源协议：MIT，见 LICENSE.txt；第三方许可见 THIRD-PARTY-NOTICES.txt
`;
// 带 BOM 和 CRLF，Windows 记事本才一定按 UTF-8 打开
const txt = s => Buffer.from('\ufeff' + s.replace(/\r?\n/g, '\r\n'), 'utf8'), dir = 'splat-tidepool/', name = `dist/splat-tidepool-v${pkg.version}.zip`;
const zip = makeZip([[dir + 'splat-tidepool.html', Buffer.from(html, 'utf8')], [dir + 'README.txt', txt(readme)], [dir + 'LICENSE.txt', txt(license)], [dir + 'THIRD-PARTY-NOTICES.txt', txt(notices)]]);
await writeFile(at(name), zip);
console.log(`${name}  ${(zip.length / 1024).toFixed(0)} KB`);

// 最小的 zip 写法（deflate，UTF-8 文件名），装几个文件够用
function makeZip(files) {
  const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), parts = [], central = []; let offset = 0;
  for (const [file, body] of files) {
    const name = Buffer.from(file, 'utf8'), data = deflateRawSync(body, { level: 9 }), local = Buffer.alloc(30), entry = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8); local.writeUInt16LE(time, 10); local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc32(body), 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(body.length, 22); local.writeUInt16LE(name.length, 26);
    entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); local.copy(entry, 6, 4, 28); entry.writeUInt32LE(offset, 42);
    parts.push(local, name, data); central.push(entry, name); offset += local.length + name.length + data.length;
  }
  const c = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(c.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, c, end]);
}
