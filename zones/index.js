// 有哪几块地：两排，都是从左到右。上面一排是岸，下面一排是岸前面的浅海。
// 往右加一块：zones/ 和 life/ 里各写一个文件，接在一排的最后，grid.js 里的 NZ 加一。
// 岸和它前面的浅海要一起接：海里那块空着（写 null）也能跑，但隔壁靠边的海底会塌下去一截，npm test 会报出来。
import { ZONES, join } from '../coast.js';
import * as meadowLife from '../life/meadow.js';
import * as beachLife from '../life/beach.js';
import * as reefLife from '../life/reef.js';
import * as archLife from '../life/arch.js';
import * as pierLife from '../life/pier.js';
import * as bedLife from '../life/bed.js';
import * as flatLife from '../life/flat.js';
import * as kelpLife from '../life/kelp.js';
import * as shoalLife from '../life/shoal.js';
import * as pilesLife from '../life/piles.js';
import meadow from './meadow.js';
import beach from './beach.js';
import reef from './reef.js';
import arch from './arch.js';
import pier from './pier.js';
import bed from './bed.js';
import kelp from './kelp.js';
import flat from './flat.js';
import shoal from './shoal.js';
import piles from './piles.js';

join([
  [{ ...meadow, ...meadowLife }, { ...beach, ...beachLife }, { ...reef, ...reefLife }, { ...arch, ...archLife }, { ...pier, ...pierLife }],
  [{ ...bed, ...bedLife }, { ...flat, ...flatLife }, { ...kelp, ...kelpLife }, { ...shoal, ...shoalLife }, { ...piles, ...pilesLife }]
]);
for (const z of ZONES) z.start[1] += z.c;
