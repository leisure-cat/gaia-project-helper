// Past-games archive: plays a 2-player base game over the room WebSocket, then checks /api/games, /api/stats,
// the history page, and that undoing the end removes the record.
// Usage: node tests/test_history.mjs <base-url> <shots-dir> [--live]
// Without --live the game stays archived (run it against local `wrangler dev`); --live undoes the end so nothing is left.
import { chromium } from 'playwright-core';
import { play } from './play.mjs';
const [base, out, flag] = process.argv.slice(2);
const live = flag === '--live';
const api = p => new URL(p, base).href;
let fails = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const games = async q => (await fetch(api('/api/games' + (q ? '?q=' + encodeURIComponent(q) : '')))).json();

const name = '测试' + Math.random().toString(36).slice(2, 6);
// planet types 7 vs 3 (neutral 5): 18 / 6; gaia planets 2 vs 5 (neutral 4): 6 / 18
const g0 = await play(base, { lf: false, finals: ['planetTypes', 'gaia'], players: [
  { name, color: 'ice', fac: 'itars', s: { vp: 120, t0: 7, t1: 2, r: [3, 3, 0, 0, 0, 0], cr: 6 } },
  { name: '对手', color: 'terra', fac: 'terrans', s: { vp: 110, t0: 3, t1: 5, r: [0, 0, 0, 5, 0, 0], ore: 2 } }
] });
let g;
for (let i = 0; i < 20 && !(g?.players[0].total === 154); i++) { await wait(300); g = (await games(g0.code))[0]; }
eq('archived by room code', g?.code, g0.code);
eq('winner first with parts', [g?.players[0].name, g?.players[0].total, g?.players[0].vp, g?.players[0].finals, g?.players[0].research, g?.players[0].res], [name, 154, 120, 24, 8, 2]);
eq('runner-up', [g?.players[1].name, g?.players[1].total, g?.players[1].finals], ['对手', 146, 24]);
eq('expansion and tiles recorded', [g?.lf, g?.finals], [false, ['planetTypes', 'gaia']]);
eq('search by player name', (await games(name)).some(x => x.gid === g.gid), true);
eq('search by faction', (await games('伊塔')).some(x => x.gid === g.gid), true);
eq('search miss', (await games('不存在的玩家xyz')).length, 0);
const stats = (await (await fetch(api('/api/stats?name=' + encodeURIComponent(name)))).json()).find(x => x.n === 2 && !x.lf);
eq('stats: 2-player base group has this player', [stats?.games >= 1, stats?.me], [true, { games: 1, best: 154, avg: 154 }]);

const b = await chromium.launch({ channel: 'chrome' });
const page = await (await b.newContext({ viewport: { width: 375, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
await page.goto(api('/history')); await page.waitForSelector('.game');
await page.fill('#q', name); await page.click('#search .btn'); await wait(800);
eq('history search shows the game', (await page.textContent('#games')).includes(name), true);
await page.click('.game summary'); await wait(200);
eq('details show the parts', (await page.textContent('.game .gd')).includes('终局板块 24'), true);
eq('stats table with this player', (await page.textContent('#stats')).includes('最高 154'), true);
await page.screenshot({ path: `${out}/history.png`, fullPage: true });
eq('no horizontal scroll', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
eq('no page errors', errs, []);
await b.close();

{   // undoing the end removes the record (with --live this also leaves nothing behind)
  await g0.send({ t: 'undo' });
  await wait(800);
  eq('undo the end removes the record', (await games(g0.code)).length, 0);
  if (!live) { await g0.send({ t: 'next', round: 6, phase: 3 }); await wait(800); eq('ending again re-archives', (await games(g0.code)).length, 1); }
}
g0.ws.close();
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
process.exit(fails ? 1 : 0);
