// 开发用的本地服务，没有依赖：http://127.0.0.1:8740 （可以用环境变量 PORT 换端口）。
// index.html 用了 ES 模块，浏览器不允许直接双击打开，必须经过 http。
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), port = Number(process.env.PORT) || 8740;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg' };

createServer(async (req, res) => {
  try {
    let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(root, rel); if (!file.startsWith(root + path.sep)) throw new Error('outside');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body);
  } catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404'); }
}).listen(port, '127.0.0.1', () => console.log(`退潮以后: http://127.0.0.1:${port}/`));
