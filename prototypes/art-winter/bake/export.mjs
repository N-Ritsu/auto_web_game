// game/src/levels.js の面を、焼くための JSON にする
import {LEVELS} from '../../../game/src/levels.js';import {prepare,along} from '../../../game/src/sim.js';import {writeFileSync} from 'node:fs';
LEVELS.forEach((l,i)=>{const p=prepare(l);const o={w:l.w,h:l.h,n:i+1,seed:11+i*7,river:p.river,gaps:p.gaps,bridges:p.bridges||[],path:p.path.filter(q=>q.pts).map(q=>q.pts),bushes:p.bushes||[],snow:p.snow||[],start:p.start,goal:p.goal,ready:true,
 wheels:(p.wheels||[]).map(h=>along(p.river[h.river].pts,h.s)),gates:(p.gates||[]).map(g=>({at:g.at,wheel:g.wheel})),docks:p.path.filter(q=>q.raft!=null).map(q=>({board:along(p.river[p.rafts[q.raft].river].pts,q.board??p.rafts[q.raft].dock??p.rafts[q.raft].s0??0),off:along(p.river[p.rafts[q.raft].river].pts,q.off)}))};
 writeFileSync(new URL(`../levels/${String(i+1).padStart(2,'0')}.json`,import.meta.url),JSON.stringify(o))});
