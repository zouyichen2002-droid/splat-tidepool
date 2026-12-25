// 从左到右有哪几块地。加一块：zones/ 和 life/ 里各写一个文件，接在 LIST 最后，grid.js 里的 NZ 加一。
import { join } from '../coast.js';
import * as reefLife from '../life/reef.js';
import * as beachLife from '../life/beach.js';
import * as meadowLife from '../life/meadow.js';
import * as archLife from '../life/arch.js';
import * as pierLife from '../life/pier.js';
import meadow from './meadow.js';
import beach from './beach.js';
import reef from './reef.js';
import arch from './arch.js';
import pier from './pier.js';

export const LIST = [{ ...meadow, ...meadowLife }, { ...beach, ...beachLife }, { ...reef, ...reefLife }, { ...arch, ...archLife }, { ...pier, ...pierLife }];
join(LIST);
for (const z of LIST) z.start[1] += z.c;
