// 「打印」 on the results tab: a 1200×1800 photo poster with every player's name and total in finishing order.
// Plays a 2-player and a 4-player game over the room WebSocket, then prints each and saves poster_2p.jpg / poster_4p.jpg.
// Usage: node tests/test_poster.mjs <base-url> <shots-dir>   (local wrangler dev only: it leaves games in the archive)
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { play } from './play.mjs';
const [base, out] = process.argv.slice(2);
const api = p => new URL(p, base).href;
let fails = 0; const eq = (n, g, w) => { const ok = JSON.stringify(g) === JSON.stringify(w); if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : `got ${JSON.stringify(g)} want ${JSON.stringify(w)}`); };

const b = await chromium.launch({ channel: 'chrome' });
async function print(code, label, want) {
  const page = await (await b.newContext({ viewport: { width: 375, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.route('https://boardgame.leisurecat.cloud/api/reviews', r => r.fulfill({ json: { ok: true } }));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.addInitScript(() => localStorage.setItem('gaia-tab', 'mvp'));
  await page.goto(api(`/?r=${code}`)); await page.waitForSelector('[data-act="poster"]');
  // keep the poster's layout: the page removes the poster node after capturing it
  await page.evaluate(() => { new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.id !== 'poster') return; setTimeout(() => {
    const box = n.getBoundingClientRect(), rows = [...n.querySelectorAll('.pp-row')], foot = n.querySelector('.pp-f'), head = n.querySelector('.pp-head');
    window.__poster = {
      names: [...n.querySelectorAll('.pp-nm')].map(x => x.textContent), totals: [...n.querySelectorAll('.pp-tot')].map(x => x.textContent.replace('分', '')),
      places: [...n.querySelectorAll('.pp-rk')].map(x => x.textContent),
      subs: [...n.querySelectorAll('.pp-pt')].map(x => [x.textContent.replace(/\d+/g, '').replace(/\s+/g, ' ').trim(), x.scrollWidth <= x.clientWidth]),
      minFont: Math.min(...[...n.querySelectorAll('.pp-head *,.pp-row *')].filter(x => x.textContent.trim() && !x.children.length).map(x => parseFloat(getComputedStyle(x).fontSize))),
      edge: Math.min(...[...rows, foot].flatMap(x => { const r = x.getBoundingClientRect(); return [r.left - box.left, box.right - r.right, r.top - box.top, box.bottom - r.bottom]; })),
      gap: Math.min(rows[0].getBoundingClientRect().top - head.getBoundingClientRect().bottom, foot.getBoundingClientRect().top - rows.at(-1).getBoundingClientRect().bottom)
    }; }, 0); }))).observe(document.documentElement, { childList: true, subtree: true }); });
  eq(`${label}: print button on the results tab`, await page.textContent('[data-act="poster"]'), '打印');
  await page.click('[data-act="poster"]'); await page.waitForSelector('.shotv img', { timeout: 20000 });
  const img = await page.$eval('.shotv img', i => new Promise(r => i.complete ? r([i.naturalWidth, i.naturalHeight, i.src]) : i.onload = () => r([i.naturalWidth, i.naturalHeight, i.src])));
  eq(`${label}: 1200×1800 JPEG`, [img[0], img[1], img[2].startsWith('data:image/jpeg')], [1200, 1800, true]);
  writeFileSync(`${out}/poster_${label}.jpg`, Buffer.from(img[2].split(',')[1], 'base64'));
  const P = await page.evaluate(() => window.__poster);
  eq(`${label}: names, totals and places in finishing order`, [P.names, P.totals, P.places], want);
  eq(`${label}: text at least 20 CSS px (40 px printed)`, P.minFont >= 20, true);
  eq(`${label}: rows and footer at least 30 CSS px (60 px) from the edges`, P.edge >= 30, true);
  eq(`${label}: every row shows the same items, none cut off`, P.subs.every(([t, ok]) => ok && t === P.subs[0][0]), true);
  eq(`${label}: nothing overlaps`, P.gap >= 8, true);
  eq(`${label}: download name and hint`, [await page.getAttribute('.shotv a', 'download'), await page.textContent('.sv-top span')], [`盖亚计划海报-${code}.jpg`, '长按保存到相册，用打印机 App 选 3 寸相纸打印']);
  eq(`${label}: poster node removed afterwards`, await page.$('#poster'), null);
  eq(`${label}: no page errors`, errs, []);
  await page.context().close();
}

const g2 = await play(base, { players: [
  { name: '小林', color: 'proto', fac: 'giants', s: { vp: 152, t0: 16, t1: 9, r: [4, 3, 0, 2, 3, 0], kn: 7 } },
  { name: '阿哲', color: 'desert', fac: 'xenos', s: { vp: 140, t0: 12, t1: 10, r: [0, 2, 0, 0, 5, 3], cr: 4 } }] });
// structures 16/12 vs neutral 11, satellites 9/10 vs neutral 8 → 小林 152+18+12+16+2 = 200, 阿哲 140+12+18+16+1 = 187
await print(g2.code, '2p', [['小林', '阿哲'], ['200', '187'], ['冠', '2']]);
g2.ws.close();
const g4 = await play(base, { finals: ['fedBuildings', 'outer'], players: [
  { name: '欧阳长名字玩家', color: 'terra', fac: 'lantids', s: { vp: 150, t0: 9, t1: 3 } },
  { name: '老王', color: 'oxide', fac: 'ivits', s: { vp: 162, t0: 12, t1: 2, r: [0, 0, 0, 0, 0, 5] } },
  { name: '小美', color: 'ice', fac: 'nevlas', s: { vp: 121, t0: 4, t1: 0 } },
  { name: 'Kevin', color: 'asteroid', fac: 'darkanians', s: { vp: 140, t0: 9, t1: 5, cr: 30 } }] });
// fed buildings 12/9/9/4: 老王 18, 欧阳 and Kevin (12+6)/2 = 9, 小美 0; outer 5/3/2/0: Kevin 18, 欧阳 12, 老王 6, 小美 0 (count 0)
// → 老王 162+24+12 = 198, Kevin 140+27+10 = 177, 欧阳 150+21 = 171, 小美 121
await print(g4.code, '4p', [['老王', 'Kevin', '欧阳长名字玩家', '小美'], ['198', '177', '171', '121'], ['冠', '2', '3', '4']]);
g4.ws.close();
await b.close();
console.log(fails ? `${fails} FAILED` : 'ALL PASS');
process.exit(fails ? 1 : 0);
