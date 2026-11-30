// 6-minute teach page: entry on the landing page, both modes, every term opens its note with a rulebook picture, the
// 「问」 buttons ask the rules assistant that exact question, 注意事项, the icon guide, phone width.
// /api/chat is mocked, so this never asks a real model.
// Usage: node tests/test_teach.mjs <base-url> <shots-dir>   (safe against the live site too: it writes nothing)
import { chromium } from 'playwright-core';
const [base, out] = process.argv.slice(2);
let fails = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); };

const b = await chromium.launch({ channel: 'chrome' });
const page = await (await b.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
const asked = [];
await page.route('**/api/chat', async r => {
  const q = JSON.parse(r.request().postData()).messages.at(-1).content; asked.push(q);
  await r.fulfill({ contentType: 'text/event-stream', body: `data: ${JSON.stringify({ choices: [{ delta: { content: `答：${q}` } }] })}\n\ndata: [DONE]\n\n` });
});

await page.goto(base); await page.waitForSelector('.teachgo');
eq('landing shows the teach entry', await page.textContent('.teachgo b'), '第一次玩？6 分钟讲规则');
await page.click('.teachgo'); await page.waitForSelector('.tpart');
eq('teach page opened', new URL(page.url()).pathname, '/teach');
eq('six parts plus 注意事项', await page.$$eval('.tpart h2 span', l => l.map(h => h.textContent.replace(/^[\d!]/, ''))),
  ['怎么赢', '你的种族和资源', '一轮怎么走', '主要行动', '吸能量和联邦', '结束和计分', '注意事项']);
const modeOn = () => page.$eval('.tmode [aria-pressed="true"]', b => b.textContent);
const script = () => page.$$eval('.tline', l => l.map(p => p.textContent).join(''));
eq('expansion mode by default', await modeOn(), '带失落的舰队');
const WORDS = ['6 轮', '计分轨', '回合计分板块', '终局计分板块', '种族版图', '矿场', '贸易站', '实验室', '学院', '星际要塞', '信用点', '矿石', '知识', 'QIC', '能量', '充能',
  '收入', '盖亚', '次元星球', '盖亚星球', '回合助推板', '起始玩家标记', '航行距离', '地形改造', '科技板块', '盖亚改造器', '研究板', '吸能量', '联邦', '卫星', '联邦标记', '高级科技', '中立玩家', '研究轨', '每 3 个 1 分'];
const LF_WORDS = ['失落的舰队', '小行星', '原行星', '探索穿梭机', '失落舰队飞船', '神器', '殖民新星球板块', '外圈星区'];
let text = await script();
eq('script names every important element (expansion)', [...WORDS, ...LF_WORDS].filter(w => !text.includes(w)), []);
const lfLen = text.length;
eq('expansion notes tagged', await page.$$eval('#later .tnw', l => l.length > 0), true);
await page.click('.tmode [data-mode="b"]'); await page.waitForTimeout(200);
text = await script();
eq('base mode drops the expansion', [await modeOn(), LF_WORDS.filter(w => w !== '失落的舰队' && text.includes(w))], ['只玩基础', []]);
eq('script covers the base words', WORDS.filter(w => !text.includes(w)), []);
console.log('script length', text.length, 'chars (base),', lfLen, '(expansion)');
await page.reload(); await page.waitForSelector('.tpart');
eq('mode is remembered', await modeOn(), '只玩基础');
await page.click('.tmode [data-mode="l"]'); await page.waitForTimeout(200);

// every term (script and icon guide) opens a note with a picture that loads
const ids = await page.$$eval('[data-t]', l => [...new Set(l.map(x => x.dataset.t))]);
const bad = [];
for (const id of ids) {
  await page.$eval(`[data-t="${id}"]`, el => el.click());
  await page.waitForSelector('.tsheet:not(.hidden) .tsbox');
  const ok = await page.$eval('.tsbox', box => { const img = box.querySelector('img'); return !!img && box.querySelectorAll('p').length === 2; });
  const loaded = await page.$eval('.tsbox img', i => i.decode().then(() => i.naturalWidth > 0, () => false));
  if (!ok || !loaded) bad.push(id);
  await page.click('.tsx');
}
eq(`all ${ids.length} terms open a note with a loaded picture`, bad, []);
if (ids.length) { await page.$eval('[data-t="fedtoken"]', el => el.click()); await page.waitForSelector('.tsbox'); await page.screenshot({ path: `${out}/teach_note.png` }); await page.click('.tsx'); }

// 「问」 buttons and the note's 问规则助手 ask exactly that
await page.click('.tq >> nth=0'); await page.waitForSelector('.cpanel:not(.hidden) .cm.a');
eq('「问」 asks the shown question', asked.at(-1), '终局怎么计分？');
await page.click('.cx');
await page.$eval('[data-t="satellite"]', el => el.click()); await page.click('.tsask'); await page.waitForTimeout(300);
eq('note asks about its term', asked.at(-1), '「卫星」是什么，怎么用？');
await page.click('.cx');

// 注意事项: closed by default, every one has an answer, opening works
const notes = await page.$$eval('#later details', l => l.map(d => [d.open, d.querySelector('p').textContent.length]));
eq('notes closed, each with a written answer', notes.every(([o, n]) => !o && n > 40), true);
console.log('notes', notes.length);
await page.click('#later details >> nth=4 >> summary');
eq('a note opens', await page.$eval('#later details >> nth=4', d => d.open).catch(() => page.$$eval('#later details', l => l[4].open)), true);
await page.click('#later details[open] .tmore'); await page.waitForTimeout(300);
eq('note follow-up asks the assistant', asked.at(-1).startsWith('「盖亚计划的费用」'), true);
await page.click('.cx');

eq('icon guide pictures exist', await page.$$eval('.tgrid img', l => Promise.all(l.map(i => fetch(i.src).then(r => r.ok)))).then(r => r.length > 30 && r.every(Boolean)), true);
eq('no button inside a button', await page.$$eval('button button', l => l.length), 0);
eq('no horizontal scroll at 375px', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
await page.screenshot({ path: `${out}/teach.png`, fullPage: true });
eq('no page errors', errs, []);
await b.close();
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
process.exit(fails ? 1 : 0);
