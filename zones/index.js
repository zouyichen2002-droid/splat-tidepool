// 有哪几块地：三排，都是从左到右。最上面一排是岸的后面，中间是岸，下面是岸前面的浅海。
// 往右加一列：zones/ 和 life/ 里各写一个文件，接在一排的最后，grid.js 里的 NZ 加一。往左加，就接在一排的最前面，V0 再减去一个 ZW。
// 一列要一起接：前面或后面那块空着（写 null）也能跑，但隔壁靠边的地会塌下去一截，npm test 会报出来。
// 最后那一串是做出来的先后，新的写在最后，先前的地就不会变样。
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
import * as marshLife from '../life/marsh.js';
import * as duneLife from '../life/dune.js';
import * as groveLife from '../life/grove.js';
import * as lightLife from '../life/light.js';
import * as saltLife from '../life/salt.js';
import * as creekLife from '../life/creek.js';
import * as mouthLife from '../life/mouth.js';
import * as oysterLife from '../life/oyster.js';
import * as springLife from '../life/spring.js';
import * as seepLife from '../life/seep.js';
import * as ventLife from '../life/vent.js';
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
import marsh from './marsh.js';
import dune from './dune.js';
import grove from './grove.js';
import light from './light.js';
import salt from './salt.js';
import creek from './creek.js';
import mouth from './mouth.js';
import oyster from './oyster.js';
import spring from './spring.js';
import seep from './seep.js';
import vent from './vent.js';

join([
  [{ ...creek, ...creekLife }, { ...marsh, ...marshLife }, { ...dune, ...duneLife }, { ...grove, ...groveLife }, { ...light, ...lightLife }, { ...salt, ...saltLife }, { ...spring, ...springLife }],
  [{ ...mouth, ...mouthLife }, { ...meadow, ...meadowLife }, { ...beach, ...beachLife }, { ...reef, ...reefLife }, { ...arch, ...archLife }, { ...pier, ...pierLife }, { ...seep, ...seepLife }],
  [{ ...oyster, ...oysterLife }, { ...bed, ...bedLife }, { ...flat, ...flatLife }, { ...kelp, ...kelpLife }, { ...shoal, ...shoalLife }, { ...piles, ...pilesLife }, { ...vent, ...ventLife }]
], 'meadow beach reef arch pier bed flat kelp shoal piles marsh dune grove light salt creek mouth oyster spring seep vent'.split(' '));
for (const z of ZONES) z.start[1] += z.c;
