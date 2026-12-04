// Faction guide (/factions) and its data: every faction has an ability, a planetary institute, tips with sources;
// strength badges from faction-stats.json; modes, sort, #faction links, phone width.
// Usage: node tests/test_factions.mjs <base-url> <shots-dir>   (writes nothing; safe against the live site)
import { chromium } from 'playwright-core';
import { FACTIONS } from '../public/logic.js';
import { INFO, SOURCES } from '../public/factions.js';
const [base, out] = process.argv.slice(2);
let fails = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); };

eq('every faction has guide data', Object.keys(FACTIONS).filter(k => !INFO[k]?.ability || !INFO[k]?.pi || !(INFO[k]?.tips?.length)), []);
eq('every tip names a known source', Object.values(INFO).flatMap(x => [...x.tips, ...(x.lfTips || [])]).filter(([t, s]) => !t || !SOURCES[s]).length, 0);

const b = await chromium.launch({ channel: 'chrome' });
const page = await (await b.newContext({ viewport: { width: 375, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
await page.goto(base); await page.click('a[href="factions"]'); await page.waitForSelector('.fcard');
await page.waitForSelector('.fcard .fbadge');
await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForSelector('.fcard .fbadge');
eq('18 factions with the expansion by default', await page.$$eval('.fcard', l => l.length), 18);
const stats = await (await fetch(new URL('faction-stats.json', base))).json();
eq('stats file has both modes', [stats.games.base > 1000, typeof stats.games.lf], [true, 'number']);
eq('base factions show a strength (base data while expansion games are few)', await page.$$eval('.fcard', l => l.filter(c => !c.querySelector('summary .fbadge.t0')).length), 14);
eq('new factions say the sample is too small', await page.$$eval('.fcard summary .fbadge.t0', l => l.length), 4);
await page.click('[data-sort="strength"]'); await page.waitForTimeout(200);
const idx = await page.$$eval('.fcard summary .fbadge:not(.t0)', l => l.map(x => parseInt(x.textContent.replace(/\D+/, ''))));
eq('sorted by strength', idx.every((v, i) => !i || idx[i - 1] >= v), true);
await page.click('[data-mode="b"]'); await page.waitForTimeout(200);
eq('base only: 14 factions', await page.$$eval('.fcard', l => l.length), 14);
eq('base only: no expansion tips', await page.$$eval('.ftips em', l => l.length), 0);
await page.click('[data-mode="l"]'); await page.waitForTimeout(200);
await page.goto(new URL('factions#moweyds', base).href); await page.waitForSelector('#moweyds[open]');
eq('#faction opens that card', await page.$eval('#moweyds', d => d.open), true);
eq('card text', await page.$eval('#moweyds', d => ['种族能力', '星际要塞', '打法建议', '强度'].every(w => d.textContent.includes(w))), true);
eq('method explained', (await page.textContent('.fmeth')).includes('boardgamers.space'), true);
eq('no horizontal scroll', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
await page.goto(new URL('factions', base).href); await page.waitForSelector('.fcard .fbadge');
await page.screenshot({ path: `${out}/factions.png` });
await page.click('#taklons summary'); await page.waitForTimeout(200);
await page.$eval('#taklons', el => el.scrollIntoView()); await page.screenshot({ path: `${out}/faction_card.png` });
eq('no page errors', errs, []);
await b.close();
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
process.exit(fails ? 1 : 0);
