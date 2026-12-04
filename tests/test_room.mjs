// Two phones in one room set up a 3-player game with The Lost Fleet, play 6 rounds × 4 phases, then score it.
// Usage: node tests/test_room.mjs <baseUrl> <outDir>    (against local wrangler dev: it leaves a game in the archive)
import { chromium } from 'playwright-core';
const [,, BASE, OUT] = process.argv;
const b = await chromium.launch({ channel: 'chrome' });
const mk = async () => {
  const ctx = await b.newContext({ viewport: { width: 375, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => m.type() === 'error' && !m.text().includes('fonts.g') && !m.text().startsWith('Failed to load resource') && p.errs.push(m.text()));
  p.on('dialog', d => d.accept());
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await p.route('https://boardgame.leisurecat.cloud/api/reviews', r => r.fulfill({ json: { ok: true } }));   // never write test reviews to the hub
  return p;
};
const A = await mk(), B = await mk();
let fails = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const shot = (p, n, full = false) => p.screenshot({ path: `${OUT}/${n}.png`, fullPage: full });
const noHScroll = p => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const keyIn = async (p, digits) => { for (const d of String(digits)) await p.click(`#sheet [data-act="k"][data-k="${d}"]`); await p.click('#sheet [data-act="k"][data-k="ok"]'); await wait(250); };

await A.goto(BASE); await wait(800); await shot(A, '00_landing');
eq('cover loads', await A.$eval('.cv', i => i.complete && i.naturalWidth > 0), true);
eq('rate link goes to the hub', (await A.getAttribute('.rate-nav', 'href')).startsWith('https://boardgame.leisurecat.cloud/?rate=gaia-project&back='), true);
eq('landing has no horizontal scroll', await noHScroll(A), true);
await A.click('[data-act="create"]');
await A.waitForURL(/\?r=[A-Z0-9]{4}/);
const url = A.url(); console.log('room', url);
await B.goto(url); await B.waitForSelector('.chip');

// setup
eq('defaults: 3 seats, expansion on', [await A.$$eval('[data-k^="seat-"]', r => r.length), await A.$eval('[data-act="opt"][data-key="lf"]', c => c.classList.contains('on'))], [3, true]);
eq('9 colours with the expansion', await A.$$eval('[data-k="seat-0"] .dot', d => d.length), 9);
await A.fill('[data-name="0"]', '小林'); await B.fill('[data-name="1"]', '阿哲'); await B.press('[data-name="1"]', 'Enter'); await A.fill('[data-name="2"]', '老王'); await A.press('[data-name="2"]', 'Enter'); await wait(700);
eq('B sees names', [await B.inputValue('[data-name="0"]'), await B.inputValue('[data-name="2"]')], ['小林', '老王']);
await A.click('[data-act="color"][data-i="0"][data-c="proto"]'); await wait(300);
eq('faction choices follow the colour', await B.$$eval('[data-k="seat-0"] .fac', f => f.map(x => x.textContent)), ['莫维兹星人', '太空巨人']);
await B.click('[data-k="seat-0"] .fac:nth-child(2)'); await wait(300);
await A.click('[data-k="seat-1"] .fac:nth-child(1)'); await wait(300);   // 异空族
eq('A sees the factions', await A.$$eval('.fac.on', f => f.map(x => x.textContent)), ['太空巨人', '异空族']);
eq('B cannot take a used colour', await B.$eval('[data-act="color"][data-i="1"][data-c="proto"]', d => d.disabled), true);
await A.click('[data-act="final"][data-slot="0"][data-k="asteroids"]'); await A.click('[data-act="final"][data-slot="1"][data-k="satellites"]'); await wait(400);
eq('B sees both final tiles', await B.$$eval('.fp .chip.on', c => c.map(x => x.textContent)), ['小行星最多扩', '卫星最多']);
await shot(A, '01_settings', true);
// faction sheet from a seat
await A.click('[data-act="facinfo"][data-c="proto"]'); await A.waitForSelector('#sheet .fd');
await A.waitForFunction(() => document.querySelector('#sheet .fbadge'));
eq('faction sheet shows both factions of the colour', await A.$$eval('#sheet .fd-h b', b => b.map(x => x.textContent)), ['莫维兹星人', '太空巨人']);
eq('faction sheet has ability, tips with sources', await A.$eval('#sheet', s => s.querySelectorAll('.ftips li').length >= 2 && s.querySelectorAll('.fsrc').length >= 2 && s.textContent.includes('星际要塞')), true);
await shot(A, '01_facsheet'); await A.click('#sheet .tsx'); await wait(200);
await A.click('[data-act="sv"][data-v="guide"]'); await wait(300);
eq('guide lists the chosen factions\' extra setup', (await A.textContent('.steps')).includes('太空巨人') || (await A.textContent('.steps')).includes('异空族'), true);
const stepText = await A.textContent('.steps');
eq('setup steps: 3-player expansion map', [stepText.includes('08 号不用'), stepText.includes('8 块交叉空间'), stepText.includes('随机拿 6 块回合助推板')], [true, true, true]);
eq('setup step pictures exist', await A.$$eval('.steps img', l => Promise.all(l.map(i => fetch(i.src).then(r => r.ok, () => false)))).then(r => r.every(Boolean) && r.length > 3), true);   // lazy: fetch, not decode
await A.click('[data-act="tick"]'); await wait(200);
eq('ticking a step', await A.$$eval('.st.ok', l => l.length), 1);
await shot(A, '01_setup', true);
eq('setup has no horizontal scroll', await noHScroll(A), true);
eq('guide counter', (await A.textContent('.setseg')).includes('1/'), true);
await A.click('[data-act="sv"][data-v="set"]'); await wait(300);
await A.click('[data-act="opt"][data-key="lf"]'); await wait(400);
eq('expansion off: expansion colours and tiles drop', [await B.$$eval('[data-k="seat-0"] .dot', d => d.length), await B.$$eval('.fp .chip.on', c => c.length)], [7, 1]);
await A.click('[data-act="opt"][data-key="lf"]'); await wait(400);
await A.click('[data-act="color"][data-i="0"][data-c="proto"]'); await B.click('[data-act="final"][data-slot="0"][data-k="asteroids"]'); await wait(300);
await B.click('[data-k="seat-0"] .fac:nth-child(2)'); await wait(300);   // the faction was cleared with the colour
await A.click('[data-act="first"][data-id="desert"]'); await wait(300);
await B.click('[data-act="begin"]'); await A.waitForSelector('.tabs');

// flow
const ids = await A.$$eval('.slot', s => s.map(x => x.getAttribute('data-k').slice(5)));
eq('turn order from the start player', ids, ['desert', 'swamp', 'proto']);
eq('round 1 income phase', await A.textContent('.status .t'), '第1/ 6 轮 · 收入阶段');
await A.click('[data-act="next"]'); await wait(300);
await B.click('[data-act="next"]'); await wait(300);
eq('action phase asks for passes', await A.$eval('[data-act="next"]', b => [b.disabled, b.textContent]), [true, '先按顺序点完所有人的 pass']);
await B.click('[data-act="pass"][data-id="proto"]'); await wait(250);
eq('A sees who starts next round', (await A.textContent('.phb .note')).includes('小林'), true);   // proto = 小林
await A.click('[data-act="pass"][data-id="desert"]'); await B.click('[data-act="pass"][data-id="swamp"]'); await wait(300);
await shot(B, '02_flow');
await A.click('[data-act="next"]'); await wait(250); await A.click('[data-act="next"]'); await wait(300);
eq('round 2: first to pass starts, then clockwise', await B.$$eval('.slot', s => s.map(x => x.getAttribute('data-k').slice(5))), ['proto', 'desert', 'swamp']);
await A.click('[data-act="undo"]'); await wait(300);
eq('undo back to clean-up', await B.textContent('.status .t'), '第1/ 6 轮 · 清理阶段');
await A.click('[data-act="next"]'); await wait(300);
for (let r = 2; r <= 6; r++) {
  await A.click('[data-act="next"]'); await wait(200); await A.click('[data-act="next"]'); await wait(250);
  if (r < 6) for (const id of ['swamp', 'proto', 'desert']) { await B.click(`[data-act="pass"][data-id="${id}"]`); await wait(150); }
  else eq('round 6: no next booster', (await A.textContent('.phb')).includes('不拿新的'), true);
  await A.click('[data-act="next"]'); await wait(250);
  if (r < 6) { await A.click('[data-act="next"]'); await wait(250); }
}
eq('game over', await B.textContent('.status .t'), '游戏结束');

// scoring: B fills its own on 「我的计分」, A fills the rest on the full table
await B.click('[data-act="tab"][data-tab="score"]'); await wait(300);
await B.click('[data-act="me"][data-id="proto"]'); await wait(300);
await B.click('[data-k="ms-vp"] [data-act="cell"]'); await keyIn(B, 118);
await B.click('[data-k="ms-t0"] [data-act="cell"]'); await keyIn(B, 4);
await B.click('[data-k="ms-t1"] [data-act="cell"]'); await keyIn(B, 9);
for (const [t, l] of [[0, 3], [1, 5], [3, 4], [5, 2]]) { await B.click(`[data-act="lv"][data-id="proto"][data-t="${t}"][data-l="${l}"]`); await wait(200); }
await B.click('[data-k="ms-cr"] [data-act="cell"]'); await keyIn(B, 12);
await B.click('[data-k="ms-ore"] [data-act="cell"]'); await keyIn(B, 3);
await shot(B, '03_myscore', true);
eq('my research points', await B.textContent('[data-k="ms-r"] .ms-sum b'), String(4 + 12 + 8));
await A.click('[data-act="tab"][data-tab="score"]'); await wait(300);
await A.click('[data-act="view"][data-v="all"]'); await wait(300);
const fill = async (id, key, v) => { await A.click(`[data-act="cell"][data-id="${id}"][data-key="${key}"]`); await keyIn(A, v); };
await fill('desert', 'vp', 131); await fill('desert', 't0', 4); await fill('desert', 't1', 12); await fill('desert', 'kn', 8);
await fill('swamp', 'vp', 140); await fill('swamp', 't0', 0); await fill('swamp', 't1', 5);
await A.click('[data-act="research"][data-id="desert"]'); await wait(200);
for (const [t, l] of [[4, 5], [5, 4]]) await A.click(`#sheet [data-act="slv"][data-t="${t}"][data-l="${l}"]`);
await A.click('#sheet [data-act="slv-ok"]'); await wait(300);
await A.click('[data-act="research"][data-id="swamp"]'); await wait(200);
await A.click('#sheet [data-act="slv"][data-t="1"][data-l="5"]'); await A.click('#sheet [data-act="slv-ok"]'); await wait(300);
eq('two players at level 5 of navigation are flagged', (await A.textContent('.wrap')).includes('航行的第 5 级只能有一个人'), true);
await A.click('[data-act="research"][data-id="swamp"]'); await wait(200);
await A.click('#sheet [data-act="slv"][data-t="1"][data-l="4"]'); await A.click('#sheet [data-act="slv-ok"]'); await wait(300);
await shot(A, '04_table', true);
// asteroids 4/4/0: proto and desert share first (18+12)/2 = 15, swamp 0 scores nothing; satellites 12/9/5: 18/12/6
// proto: 118 + 15 + 12 + research 24 + floor(15/3)=5 = 174; desert: 131 + 15 + 18 + 12+8 + floor(8/3)=2 = 186; swamp: 140 + 0 + 6 + 8 = 154
eq('totals in turn order (swamp, proto, desert)', await A.$$eval('td.tt', t => t.map(x => x.textContent)), ['154', '174', '186']);
eq('score table has no horizontal scroll', await noHScroll(A), true);

// results
await A.click('[data-act="tab"][data-tab="mvp"]'); await wait(400);
eq('ranking', await A.$$eval('.rk .row .nm', n => n.map(x => x.childNodes[0].textContent)), ['阿哲', '小林', '老王']);
eq('champion', [await A.textContent('.mvp .nm'), await A.textContent('.mvp .pts')], ['阿哲', '186分']);
eq('final tile detail', await A.$$eval('[data-k="tc-0"] .tcr b', b => b.map(x => x.textContent)), ['15 分', '15 分', '0 分']);
eq('achievements include level 5', (await A.textContent('.achs')).includes('登峰造极'), true);
await shot(A, '05_results', true);
eq('results have no horizontal scroll', await noHScroll(A), true);
await A.click('[data-act="save"]'); await A.waitForSelector('.shotv img', { timeout: 15000 });
const dim = await A.$eval('.shotv img', i => i.decode().then(() => [i.naturalWidth, i.naturalHeight]));
eq('long image made', dim[0] >= 700 && dim[1] > dim[0], true);
await A.click('.shotv button'); await wait(200);
// review card (hub API mocked)
await A.click('[data-act="rv-star"][data-n="5"]'); await wait(150);
await A.click('[data-act="rv-who"][data-id="desert"]'); await wait(150);
await A.click('[data-act="rv-send"]'); await wait(600);
eq('review sent', (await A.textContent('.rv')).includes('谢谢 阿哲'), true);

// archive
const hist = await (await fetch(new URL('/api/games?q=' + encodeURIComponent('阿哲'), BASE))).json();
eq('archived with factions', hist[0] && [hist[0].lf, hist[0].players.map(p => p.fac || '')], [true, ['xenos', 'giants', '']]);

eq('no page errors', [...A.errs, ...B.errs], []);
await b.close();
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
process.exit(fails ? 1 : 0);
