import { PLANETS, LF_PLANETS, PLANET_ZH, COLOR_ZH, FACTIONS, factionsOf, PHASES, ROUNDS, lastPhase, FINALS, finalKeys, neutralOf,
  RESEARCH, RES_MAX, turnOrder, recordsPasses, num, inputs, researchPts, results } from './logic.js';
import { phaseInfo } from './phases.js';
import { setupSteps } from './setup.js';
import { INFO } from './factions.js';
import { loadStats, detail } from './factions-view.js';

const GAME = 'gaia-project';   // review key on the hub
const CATS = [
  { k: 'vp', n: '计分轨', c: 'var(--c-vp)' }, { k: 'finals', n: '终局板块', c: 'var(--c-fin)' },
  { k: 'research', n: '研究', c: 'var(--c-res)' }, { k: 'res', n: '资源', c: 'var(--c-rsc)' }
];
// How to count for each final scoring tile (rulebook p.18; Lost Fleet p.15; BGG rulings noted in README).
const FINAL_HINT = {
  fedBuildings: '自己所有联邦里的建筑数（矿场、贸易站、实验室、学院、星际要塞各算 1 个；失落星球的矿也算）。卫星、蜂人的空间站不算。',
  structures: '星图上自己的建筑总数（失落星球的矿也算 1 个）。蜂人的空间站不是建筑，不算。',
  planetTypes: '殖民过几种星球：盖亚星球、失落星球各算一种。亚特兰斯星人建在别人星球上的矿不算。',
  planetTypesLf: '殖民过几种星球（最多 11 种）：盖亚星球、失落星球、小行星、原行星各算一种；神器「7 分 + 殖民」算一次小行星或原行星殖民。亚特兰斯星人建在别人星球上的矿不算。',
  gaia: '自己有建筑的盖亚星球数。只放着盖亚改造器、还没建矿的不算；亚特兰斯星人的寄居矿不算。',
  sectors: '至少有自己 1 座建筑的星区数（失落星球所在的星区也算）。',
  sectorsLf: '至少有自己 1 座建筑的正式星区数（01–10 号，失落星球所在的也算）。外圈星区、交叉空间不算，外圈星区另有一块终局板块。',
  satellites: '自己放在星图上的卫星数，蜂人的空间站算卫星。失落星球上作标记的那颗不算。',
  asteroids: '自己殖民的小行星数；神器「7 分 + 小行星」也算 1 颗。',
  distance: '从自己的星际要塞到最远一座自己的学院，要多少航行距离。没有要塞或没有学院就是 0，不得分。',
  outer: '至少殖民了 1 颗星球的外圈星区数（失落星球也算殖民星球）。'
};
const finalHint = k => (S.lf && FINAL_HINT[k + 'Lf']) || FINAL_HINT[k];
const FINAL_MAX = k => ({ planetTypes: S.lf ? 11 : 9, sectors: S.n === 2 ? 7 : S.lf && S.n === 3 ? 9 : 10, satellites: 25, outer: S.n === 2 ? 6 : 8 })[k];
const NUM_FIELD = {
  vp: { n: '计分轨上的分', hint: '计分轨上你的标记现在的分数（对局中得的分都在这里，起始 10 分）' },
  cr: { n: '信用点', hint: '剩余信用点（最多 30）' }, ore: { n: '矿石', hint: '剩余矿石（最多 15）' }, kn: { n: '知识', hint: '剩余知识（最多 15）' },
  t0: { n: '', hint: '' }, t1: { n: '', hint: '' }
};
const fieldName = k => k === 't0' || k === 't1' ? FINALS[S.finals[+k[1]]]?.n || '终局板块' : NUM_FIELD[k].n;
const fieldHint = k => k === 't0' || k === 't1' ? (S.finals[+k[1]] ? finalHint(S.finals[+k[1]]) : '') : NUM_FIELD[k].hint;

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};

let code = cleanCode(new URLSearchParams(location.search).get('r'));
let S = null, noRoom = false, online = false, ws = null, queue = [], retry = 0;
// ui: things the DOM morph must not wipe. sheet: keypad / research sheet; rn: rename inputs on the results tab;
// sv: setup page part (settings / guide); done: ticked guide steps (this phone); all: every phase's detail; rv: rating form;
// fs: faction strength data, loaded when a faction sheet first opens.
const ui = { tab: store.get('gaia-tab') || 'flow', sheet: null, err: '', busy: false, rooms: null, rn: false, saving: false, posting: false, all: false, rv: null, sv: 'set', done: {}, fs: null };

function mine() {
  try { const v = JSON.parse(store.get('gaia-mine')); if (Array.isArray(v)) return v; } catch {}
  return [];
}
const remember = c => store.set('gaia-mine', JSON.stringify([c, ...mine().filter(x => x !== c)].slice(0, 8)));
const forget = c => store.set('gaia-mine', JSON.stringify(mine().filter(x => x !== c)));
function ago(t) {
  const m = Math.floor((Date.now() - t) / 60000);
  return m < 1 ? '刚刚' : m < 60 ? `${m} 分钟前` : m < 1440 ? `${Math.floor(m / 60)} 小时前` : `${Math.floor(m / 1440)} 天前`;
}

async function loadRooms() {
  if (code) return;
  try { const r = await fetch('/api/rooms'); if (r.ok) { ui.rooms = await r.json(); render(); } } catch {}
}
setInterval(() => { if (!code && !document.hidden) loadRooms(); }, 8000);
const pending = new Map();

function cleanCode(v) { const c = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); return c.length === 4 ? c : null; }

/* ---------- connection ---------- */
function connect() {
  if (!code) return;
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/room/${code}/ws`);
  ws.onopen = () => { retry = 0; online = true; queue.splice(0).forEach(m => ws.send(m)); render(); };
  ws.onmessage = e => {
    if (e.data === 'pong') return;
    const m = JSON.parse(e.data);
    if (m.type === 'state') { S = m.state; remember(code); render(); }
    else if (m.type === 'error' && m.error === 'noroom') { noRoom = true; forget(code); ws.close(); render(); }
  };
  ws.onclose = () => {
    online = false; render();
    if (!noRoom && code) setTimeout(connect, Math.min(5000, 400 * 2 ** retry++));
  };
}
setInterval(() => { if (ws && ws.readyState === 1) ws.send('ping'); }, 25000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && code && !noRoom && (!ws || ws.readyState > 1)) { retry = 0; connect(); }
});
function send(action) {
  const m = JSON.stringify({ action });
  if (ws && ws.readyState === 1) ws.send(m); else queue.push(m);
}
function debounced(key, fn, delay = 350) {
  const old = pending.get(key); if (old) clearTimeout(old.timer);
  const entry = { flush() { clearTimeout(entry.timer); pending.delete(key); fn(); } };
  entry.timer = setTimeout(entry.flush, delay);
  pending.set(key, entry);
}
const flushAll = () => [...pending.values()].forEach(p => p.flush());

/* ---------- helpers ---------- */
const P = id => S.players.find(p => p.id === id);
const facName = id => { const f = P(id)?.fac; return f ? FACTIONS[f].zh : ''; };
const pname = id => P(id).name || facName(id) || `${COLOR_ZH[id]}玩家`;
const por = (id, cls = '') => `<span class="por ${cls}" style="--c:var(--p-${id})"><img src="img/planet/${id}.png" alt=""></span>`;
function toast(t) { const el = $('#toast'); el.innerHTML = `<div class="toast">${esc(t)}</div>`; clearTimeout(toast.t); toast.t = setTimeout(() => el.innerHTML = '', 1800); }
const tpic = (id, cls = '') => `<img class="${cls}" src="img/teach/${id}.webp" alt="" loading="lazy">`;

/* ---------- render (DOM morph keeps focus and typed text) ---------- */
function morph(a, b) {
  const ac = [...a.childNodes], bc = [...b.childNodes];
  bc.forEach((y, i) => {
    const x = ac[i];
    if (!x) { a.appendChild(y); return; }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.nodeType === 1 && x.getAttribute('data-k') !== y.getAttribute('data-k'))) { a.replaceChild(y, x); return; }
    if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
    for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    if (x.tagName === 'INPUT') {
      const v = y.getAttribute('value') ?? '';
      if (x !== document.activeElement && !pending.has(x.dataset.pk) && x.value !== v) x.value = v;
      return;
    }
    if ('disabled' in x) x.disabled = y.hasAttribute('disabled');
    morph(x, y);
  });
  while (a.childNodes.length > bc.length) a.removeChild(a.lastChild);
}
function render() {
  const t = document.createElement('div');
  t.innerHTML = view();
  morph($('#app'), t);
  $('#sheet').innerHTML = ui.sheet ? sheetView() : '';
}

function view() {
  if (!code) return landing();
  if (noRoom) return `${hero()}<div class="wrap"><h2 class="h">房间 ${code} 不存在</h2><p class="note">房间码可能输错了，或者房间已失效。</p><button class="btn" data-act="leave">返回首页</button></div>`;
  if (!S) return `${hero()}<div class="wrap"><h2 class="h">正在连接房间 ${code}…</h2></div>`;
  return bar() + `<div class="wrap" data-k="stage-${S.stage === 'setup' ? 'setup' : 'play'}">` + (S.stage === 'setup' ? setupView() : playView()) + '</div>';
}
const homeNav = () => `<button class="back-nav" data-act="leave" data-html2canvas-ignore>‹ 首页</button>`;
const hero = () => `<div class="hero" data-k="hero">${homeNav()}<div class="en">GAIA PROJECT</div><h1>盖亚计划小助手</h1></div>`;
const bar = () => `<div class="bar" data-k="bar">${homeNav()}<span class="ttl">盖亚计划</span>
  <button class="room" data-act="share"><small>房间</small>${code}<small>邀请</small></button><span class="conn ${online ? 'on' : ''}" title="${online ? '已连接' : '重新连接中'}"></span></div>`;

function landing() {
  const rooms = ui.rooms;
  const stageText = r => r.stage === 'setup' ? '准备中' : r.stage === 'over' ? '已结束' : `第 ${r.round} / 6 轮`;
  const my = mine();
  const tag = c => my.includes(c) ? '<em>我的</em>' : '';
  const listed = rooms && rooms.slice().sort((a, b) => my.includes(b.code) - my.includes(a.code));
  const unlisted = rooms ? my.filter(c => !rooms.some(r => r.code === c)) : [];
  const roomList = rooms === null ? '<div class="empty">加载中…</div>' : listed.length + unlisted.length ? listed.map(r => `
      <button class="card lobby" data-act="rejoin" data-code="${r.code}" data-k="lb-${r.code}">
        <span class="lc">${r.code}${tag(r.code)}</span>
        <span class="lp">${r.players.map(p => por(p.id, 'xs')).join('')}</span>
        <span class="ls"><b class="st st-${r.stage}">${stageText(r)}</b><small>${r.online ? `<i class="od on"></i>${r.online} 人在线` : ago(r.updated)}</small></span>
      </button>`).join('') + unlisted.map(c => `
      <button class="card lobby" data-act="rejoin" data-code="${c}" data-k="lb-${c}">
        <span class="lc">${c}${tag(c)}</span><span class="lp"></span><span class="ls"><small>点击进入</small></span>
      </button>`).join('') : '<div class="empty">暂无进行中的房间</div>';
  return `<div class="hero-art" data-k="hero"><a class="back-nav" href="https://boardgame.leisurecat.cloud" data-html2canvas-ignore>‹ 全部游戏</a><a class="back-nav rate-nav" href="https://boardgame.leisurecat.cloud/?rate=${GAME}&back=${encodeURIComponent(location.href)}" data-html2canvas-ignore>★ 写评价</a>
      <img class="cv" src="img/cover.jpg" alt="《盖亚计划》封面"><div class="ht"><div class="hz">盖亚计划小助手</div><div class="hs">开局不漏步 · 终局一键算分</div></div></div>
    <div class="wrap" data-k="landing">
    <div class="card start">
      <button class="btn" data-act="create" ${ui.busy ? 'disabled' : ''}>创建新房间</button>
      <div class="or">或输入房间码加入</div>
      <div class="join"><input id="joinCode" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="房间码"><button class="btn navy" data-act="join">加入</button></div>
      ${ui.err ? `<div class="err">${esc(ui.err)}</div>` : ''}
    </div>
    <a class="card teachgo" href="teach"><span class="tg-i">讲</span><span><b>第一次玩？6 分钟讲规则</b>照着念就能开局，不懂的词点一下</span><i>›</i></a>
    <div class="tiles">
      <a class="card tile" href="history"><span class="ti rec">录</span><span><b>往期对局</b>战绩与成绩参照</span></a>
      <a class="card tile" href="factions"><span class="ti"><img src="img/planet/oxide.png" alt=""></span><span><b>种族图鉴</b>能力、打法、强度</span></a>
      <a class="card tile wide" href="teach#icons"><span class="ti"><img src="img/teach/fedtoken.webp" alt=""></span><span><b>图标速查</b>板块、配件看规则书原图</span></a>
    </div>
    <h2 class="h">房间<small>${rooms && rooms.length ? `${rooms.length} 个` : ''}</small></h2>
    <div class="list">${roomList}</div>
    <footer>非官方玩家工具 · 封面为 Feuerland Spiele 2024 年新版官方盒封面</footer></div>`;
}

/* ---------- setup ---------- */
function finalPicker(note) {
  const keys = finalKeys(S.lf);
  return `<div class="card fp" data-k="fp">${[0, 1].map(slot => `
    <div class="fp-row"><span class="fp-n">${slot === 0 ? '上' : '下'}</span><div class="fp-ch">${keys.map(k => `<button class="chip sm${S.finals[slot] === k ? ' on' : ''}" data-act="final" data-slot="${slot}" data-k="${k}" ${S.finals[1 - slot] === k ? 'disabled' : ''}>${FINALS[k].n}${FINALS[k].lf ? '<em>扩</em>' : ''}</button>`).join('')}</div></div>`).join('')}
    <p class="note">${note}${S.n === 2 ? ' 2 人局的中立玩家按板块右下角的数字参与排名，本站已算上。' : ''}</p></div>`;
}

function guideCount() { let n = 0; for (const g of setupSteps(S.n, S.lf, factionSteps())) n += g.steps.length; return n; }
function setupView() {
  const total = guideCount(), done = Object.keys(ui.done).filter(k => k.startsWith(guideKey()) && ui.done[k]).length;
  const seg = `<div class="seg setseg" data-k="setseg">${[['set', '① 房间设置'], ['guide', `② 开局指南 <small>${done}/${total}</small>`]].map(([k, n]) => `<button class="${ui.sv === k ? 'on' : ''}" data-act="sv" data-v="${k}">${n}</button>`).join('')}</div>`;
  return seg + (ui.sv === 'guide' ? guideView(total, done) : settingsView());
}
function settingsView() {
  const used = S.players.slice(0, S.n).map(p => p.id);
  const colors = PLANETS.filter(c => S.lf || !LF_PLANETS.includes(c));
  return `
    <h2 class="h">玩家人数</h2>
    <div class="chips">${[2, 3, 4].map(k => `<button class="chip${k === S.n ? ' on' : ''}" data-act="n" data-n="${k}">${k} 人</button>`).join('')}</div>
    <h2 class="h">规则选项</h2>
    <div class="chips">
      <button class="chip${S.lf ? ' on' : ''}" data-act="opt" data-key="lf" data-on="${!S.lf}">失落的舰队（扩展）</button>
      <button class="chip${S.varOrder ? ' on' : ''}" data-act="opt" data-key="varOrder" data-on="${!S.varOrder}">可变行动顺序</button>
    </div>
    ${S.lf ? '<p class="note">带扩展：多 4 个种族（原行星、小行星两种新颜色）、失落舰队飞船、新的拼图方式和新板块。</p>' : ''}
    ${S.varOrder ? '<p class="note">可变行动顺序（规则书第 19 页的进阶规则）：下一轮按本轮 pass 的先后顺序行动，用行动顺序卡记录。不开时，第一个 pass 的人拿起始玩家标记，下一轮从他起顺时针。</p>' : ''}
    <h2 class="h">座位、颜色和种族<small>按顺时针排列</small></h2>
    <div class="list">${S.players.slice(0, S.n).map((p, i) => `
      <div class="card row seat" data-k="seat-${i}">
        <div class="stepn">${i + 1}</div>
        ${por(p.id)}
        <div class="who">
          <input class="pn" data-pk="name-${i}" data-name="${i}" value="${esc(p.name)}" placeholder="玩家名" maxlength="12" enterkeyhint="done">
          <div class="dots">${colors.map(c => `<button class="dot${c === p.id ? ' on' : ''}" style="--c:var(--p-${c})" data-act="color" data-i="${i}" data-c="${c}" ${c !== p.id && used.includes(c) ? 'disabled' : ''} aria-label="${PLANET_ZH[c]}"></button>`).join('')}</div>
          <div class="facs">${factionsOf(p.id).map(f => `<button class="fac${p.fac === f ? ' on' : ''}" data-act="fac" data-i="${i}" data-f="${p.fac === f ? '' : f}">${FACTIONS[f].zh}</button>`).join('')}
            <button class="finfo" data-act="facinfo" data-c="${p.id}">种族介绍</button>
            <button class="fst${S.start === p.id ? ' on' : ''}" data-act="first" data-id="${p.id}">${S.start === p.id ? '起始玩家' : '设为起始'}</button></div>
        </div>
        <div class="mv"><button class="ib" data-act="move" data-i="${i}" data-j="${i - 1}" ${i === 0 ? 'disabled' : ''} aria-label="上移">↑</button>
        <button class="ib" data-act="move" data-i="${i}" data-j="${i + 1}" ${i === S.n - 1 ? 'disabled' : ''} aria-label="下移">↓</button></div>
      </div>`).join('')}</div>
    <p class="note">颜色就是种族版图的颜色（${S.lf ? '9' : '7'} 种），每块版图两面是同色的两个种族。种族可以先不选。</p>
    <button class="btn ghost" data-act="order">手指轮盘 / 抽签定起始玩家 ›</button>
    <h2 class="h">终局计分板块<small>桌上抽到哪两块就点哪两块</small></h2>
    ${finalPicker('开局后也可以在「计分」页再选或改。')}
    <button class="btn" data-act="sv" data-v="guide">下一步：照开局指南摆桌子 ›</button>
    <button class="btn ghost" data-act="begin">已经摆好了，直接开始游戏</button>`;
}

// The chosen factions' extra setup, as one more group of the guide.
const factionSteps = () => S.players.slice(0, S.n).filter(p => p.fac && INFO[p.fac].setup).map(p => [`${FACTIONS[p.fac].zh}`, INFO[p.fac].setup, '基 p20–21' + (FACTIONS[p.fac].lfOnly || S.lf ? '；扩 p7–8、p13' : '')]);
const guideKey = () => `${S.n}${S.lf ? 'l' : 'b'}-`;

function guideView(total, done) {
  const groups = setupSteps(S.n, S.lf, factionSteps());
  let i = 0;
  return `<p class="tlead">${S.n} 人${S.lf ? ' · 带失落的舰队' : ' · 只玩基础'}，共 ${total} 步，从上往下摆。做完一步点左边的方框。</p>
    <div class="steps" data-k="steps-${S.n}-${S.lf}">${groups.map(g => `<div class="card sg"><h3>${g.t}</h3>${g.steps.map(([t, x, pg, pic]) => {
    const key = guideKey() + (i++), on = ui.done[key];
    return `<div class="st${on ? ' ok' : ''}"><button class="ck" data-act="tick" data-key="${key}" aria-label="做完了">${on ? '✓' : ''}</button>
      <div><b>${t}</b><p>${x}</p>${pic ? tpic(pic, 'stp') : ''}<small>${pg}</small></div></div>`;
  }).join('')}</div>`).join('')}
    <p class="legend">页码：「基」是英文规则书（Capstone 2020），「扩」是《失落的舰队》德文规则书（Feuerland 2024）。图片截自这两本官方规则书，版权归 Feuerland Spiele 所有。勾选只记在这台手机上。</p></div>
    <button class="btn" data-act="begin">${done >= total ? '摆好了，开始游戏' : '开始游戏'}</button>
    <button class="btn ghost" data-act="sv" data-v="set">‹ 回到房间设置</button>`;
}

/* ---------- play ---------- */
function playView() {
  const tabs = [['flow', '流程'], ['score', '计分'], ['mvp', '结算']];
  if (!tabs.some(t => t[0] === ui.tab)) ui.tab = 'flow';
  return `<div class="tabs">${tabs.map(([k, n]) => `<button class="tab${ui.tab === k ? ' on' : ''}" data-act="tab" data-tab="${k}">${n}</button>`).join('')}</div>
    ${status()}${banner()}
    <div data-k="tab-${ui.tab}">${ui.tab === 'flow' ? flowTab() : ui.tab === 'score' ? scoreTab() : mvpTab()}</div>`;
}

function status() {
  if (S.stage === 'over') return `<div class="status"><span class="medal">终</span><div><div class="t">游戏结束</div><div class="s">第 6 轮行动阶段结束，开始终局计分</div></div></div>`;
  const ph = PHASES.find(p => p.k === S.phase);
  const pips = Array.from({ length: ROUNDS }, (_, i) => `<i class="${i + 1 < S.round ? 'done' : i + 1 === S.round ? 'cur' : ''}"></i>`).join('');
  return `<div class="status"><span class="medal">${S.round}</span>
    <div><div class="t">第<b>${S.round}</b>/ 6 轮 · ${ph.n}阶段</div><div class="s">${S.round === ROUNDS ? '最后一轮：行动阶段结束后直接计分' : `阶段 ${S.phase} / 4`}</div></div>
    <div class="pips">${pips}</div></div>`;
}

function banner() {
  if (S.stage === 'over' && ui.tab !== 'mvp')
    return `<div class="banner"><div style="flex:1"><b>游戏结束</b>，请填写终局计分</div><button data-act="goto" data-tab="${ui.tab === 'score' ? 'mvp' : 'score'}">${ui.tab === 'score' ? '看结算' : '去计分'}</button></div>`;
  return '';
}

function flowTab() {
  const order = turnOrder(S);
  const track = `<div class="track"><div class="t">${S.varOrder && S.round > 1 ? '行动顺序 · 按上一轮 pass 的先后' : '行动顺序 · 从起始玩家起顺时针'}</div><div class="slots">${order.map((id, i) => `
    <div class="slot" data-k="slot-${id}"><div class="o">${i + 1}</div>${por(id)}<div class="n">${esc(pname(id))}</div>${i === 0 ? '<span class="m">起始</span>' : ''}</div>`).join('')}</div></div>`;
  if (S.stage === 'over') return track + `<div class="btns"><button class="btn ghost" data-act="undo" ${S.back.length ? '' : 'disabled'}>撤销上一步</button><button class="btn ghost" data-act="reset">重新开局</button></div>`;
  const opts = { lf: S.lf, varOrder: S.varOrder };
  const card = (p, open) => {
    const on = p.k <= lastPhase(S.round), cur = p.k === S.phase, done = p.k < S.phase;
    const info = on ? phaseInfo(p.k, S.round, opts) : null;
    return `<div class="card ph${cur ? ' cur' : ''}${done ? ' done' : ''}${on ? '' : ' off'}" data-k="ph-${p.k}${open ? '-open' : ''}">
      <div class="phh"><span class="phn">${p.k}</span><b>${p.n}</b><small>${on ? (done ? '已完成' : info.tag) : '最后一轮没有清理，直接计分'}</small></div>
      ${open && on ? `<div class="phb">${info.html}${cur && p.k === 3 ? passView() : ''}</div>` : ''}</div>`;
  };
  const isLast = S.phase === lastPhase(S.round);
  const needPass = recordsPasses(S) && S.passed.length < S.n;
  const label = isLast ? (S.round === ROUNDS ? '所有人都 pass 了，进入终局计分' : `本轮结束，进入第 ${S.round + 1} 轮`) : `完成「${PHASES.find(p => p.k === S.phase).n}」，下一阶段`;
  return `${track}
    <div class="phs">${card(PHASES.find(p => p.k === S.phase), true)}</div>
    <button class="btn" data-act="next" ${needPass ? 'disabled' : ''}>${needPass ? '先按顺序点完所有人的 pass' : label}</button>
    <div class="btns"><button class="btn ghost" data-act="undo" ${S.back.length ? '' : 'disabled'}>撤销上一步</button><button class="btn ghost" data-act="reset">重新开局</button></div>
    <h2 class="h">第 ${S.round} 轮的 4 个阶段<small><button class="tbh" data-act="all"><span>${ui.all ? '收起说明' : '展开说明'}</span></button></small></h2>
    <div class="phs">${PHASES.map(p => card(p, ui.all)).join('')}</div>`;
}

function passView() {
  const nextStart = S.passed[0];
  return `<div class="pick">${turnOrder(S).map(id => { const k = S.passed.indexOf(id); return `<button class="${k >= 0 ? 'on' : ''}" data-act="pass" data-id="${id}" ${k >= 0 ? 'disabled' : ''}>${por(id, 'sm')}<span>${esc(pname(id))}${k >= 0 ? `<small>第 ${k + 1} 个 pass</small>` : ''}</span></button>`; }).join('')}</div>
    ${nextStart && S.round < ROUNDS ? `<p class="note">下一轮起始玩家：<b>${esc(pname(nextStart))}</b>（第一个 pass，拿起始玩家标记）</p>` : ''}`;
}

/* ---------- scoring ---------- */
const meKey = () => `gaia-me-${code}`;
const myId = () => { const m = store.get(meKey()); return turnOrder(S).includes(m) ? m : null; };

// Points on each final tile so far (also while other players' numbers are still missing: they count as 0).
function tilePreview() {
  const R = results(S);
  return R.error ? null : R;
}

function warnOf(id, key) {
  const x = inputs(S, id); if (!x) return '';
  if (RES_MAX[key] && x[key] > RES_MAX[key]) return `${NUM_FIELD[key].n}最多 ${RES_MAX[key]}，请核对`;
  if ((key === 't0' || key === 't1') && S.finals[+key[1]]) {
    const k = S.finals[+key[1]], max = FINAL_MAX(k);
    if (max && x[key] > max) return `这一项最多 ${max}，请核对`;
  }
  if (key === 'r') {
    const tops = RESEARCH.map((n, t) => x.r[t] === 5 && turnOrder(S).some(o => o !== id && inputs(S, o)?.r[t] === 5) ? n : null).filter(Boolean);
    if (tops.length) return `${tops.join('、')}的第 5 级只能有一个人，和别人重复了`;
  }
  return '';
}

function scoreTab() {
  const view = ui.view || 'me', me = myId();
  const seg = `<div class="seg">${[['me', '我的计分'], ['all', '全桌总览']].map(([k, n]) => `<button class="${k === view ? 'on' : ''}" data-act="view" data-v="${k}">${n}</button>`).join('')}</div>`;
  const pick = !S.finals[0] || !S.finals[1] ? `<h2 class="h">先选本局的终局计分板块</h2>${finalPicker('就是计分板上两条排名轨右边那两块。')}` : '';
  if (view === 'me' && !me) return seg + pick + `<h2 class="h">你是哪位玩家？</h2><p class="note">选好后这台手机只填你自己的分数，其他人在各自手机上填，结果实时汇总。</p>
    <div class="pick me">${turnOrder(S).map(id => `<button data-act="me" data-id="${id}">${por(id, 'sm')}<span>${esc(pname(id))}</span></button>`).join('')}</div>`;
  return seg + pick + (view === 'me' ? myScore(me) : fullTable());
}

function cellBtn(id, key) {
  const d = (S.score[id] || {})[key], warn = warnOf(id, key) ? ' warn' : '';
  if (key === 'r') {
    const r = inputs(S, id)?.r || [0, 0, 0, 0, 0, 0], set = (S.score[id] || {}).r;
    return `<button class="cell ${set ? '' : 'empty'}${warn}" data-act="research" data-id="${id}">${set ? r.join('') : '点选'}</button>`;
  }
  const filled = d !== undefined && d !== '', bad = filled && num(d) === null;
  return `<button class="cell ${filled ? '' : 'empty'} ${bad ? 'bad' : ''}${warn}" data-act="cell" data-id="${id}" data-key="${key}">${filled ? esc(d) : '0'}</button>`;
}

function myScore(id) {
  const x = inputs(S, id), R = tilePreview(), row = R?.rows.find(r => r.id === id);
  const fin = slot => {
    const k = S.finals[slot]; if (!k) return '';
    const pts = row ? row.fin[slot] : null;
    return item('t' + slot, `<em class="ftag">终局 ${slot === 0 ? '上' : '下'}</em>${esc(FINALS[k].n)}`, `${finalHint(k)}${S.n === 2 ? `<br>中立玩家在 ${neutralOf(k, S.lf)}。` : ''}`, pts !== null ? `${pts} 分` : '');
  };
  function item(key, name, hint, pts) {
    const w = warnOf(id, key);
    return `<div class="card ms" data-k="ms-${key}"><div class="ms-t"><b>${name}</b><div class="ms-h">${hint}</div>${w ? `<div class="ms-w">${esc(w)}</div>` : ''}</div>
      <div class="ms-r">${cellBtn(id, key)}${pts ? `<span class="ms-p">${pts}</span>` : ''}</div></div>`;
  }
  const research = x ? `<div class="card ms rs" data-k="ms-r"><div class="ms-t"><b>研究轨</b><div class="ms-h">每条轨到 3 / 4 / 5 级各 4 分（3 级 4 分、4 级 8 分、5 级 12 分）。点数字改等级。</div>
      ${warnOf(id, 'r') ? `<div class="ms-w">${esc(warnOf(id, 'r'))}</div>` : ''}</div>
      <div class="lv">${RESEARCH.map((n, t) => `<div class="lvr"><span>${n}</span>${[0, 1, 2, 3, 4, 5].map(l => `<button class="${x.r[t] === l ? 'on' : ''}${l >= 3 ? ' pt' : ''}" data-act="lv" data-id="${id}" data-t="${t}" data-l="${l}">${l}</button>`).join('')}</div>`).join('')}</div>
      <div class="ms-sum">研究得分 <b>${researchPts(x.r)}</b></div></div>` : '';
  const others = turnOrder(S).filter(o => o !== id).map(o => { const q = R?.rows.find(r => r.id === o); return `<span>${por(o, 'xs')}${esc(pname(o))} <b>${q ? q.total : '—'}</b></span>`; }).join('');
  return `<div class="ms-who">${por(id, 'sm')}<div><b>${esc(pname(id))}</b><small>只填你自己的分数</small></div><button class="tbh" data-act="me" data-id=""><span>换人</span></button></div>
    <h2 class="h">对局中</h2><div class="list">${item('vp', NUM_FIELD.vp.n, NUM_FIELD.vp.hint, '')}</div>
    <h2 class="h">终局计分板块<small>18 / 12 / 6 / 0 · 平手平分</small></h2><div class="list">${fin(0)}${fin(1)}</div>
    <h2 class="h">研究</h2><div class="list">${research}</div>
    <h2 class="h">剩余资源<small>合计每 3 个 1 分</small></h2>
    <div class="list">${item('cr', '信用点', '最多 30', '')}${item('ore', '矿石', '最多 15', '')}${item('kn', '知识', '最多 15。QIC 和能量不算', '')}</div>
    ${x ? `<div class="ms-sum card">资源得分 <b>${Math.floor((x.cr + x.ore + x.kn) / 3)}</b></div>` : ''}
    <div class="ms-tot card"><span>我的合计</span><b data-tt="${id}">${row ? row.total : '—'}</b></div>
    ${!R ? `<p class="note">${!S.finals[0] || !S.finals[1] ? '选好两块终局计分板块后才能算总分。' : '有无效的数字，请修正。'}</p>` : ''}
    <div class="ms-others">${others}</div>`;
}

function fullTable() {
  const order = turnOrder(S), R = tilePreview();
  const rowOf = id => R?.rows.find(r => r.id === id);
  const tr = (k, name, cell) => `<tr data-k="sr-${k}"><th>${name}</th>${order.map(id => `<td>${cell(id)}</td>`).join('')}</tr>`;
  const finRow = slot => S.finals[slot] ? tr('t' + slot, `${esc(FINALS[S.finals[slot]].n)}${S.n === 2 ? `<small>中立 ${neutralOf(S.finals[slot], S.lf)}</small>` : ''}`, id => `${cellBtn(id, 't' + slot)}<small class="pt">${rowOf(id) ? rowOf(id).fin[slot] + ' 分' : ''}</small>`) : '';
  const warns = order.flatMap(id => ['vp', 't0', 't1', 'r', 'cr', 'ore', 'kn'].map(k => warnOf(id, k) && `${pname(id)}：${warnOf(id, k)}`)).filter(Boolean);
  const head = t => `<tr class="grp" data-k="g-${t}"><td colspan="${order.length + 1}">${t}</td></tr>`;
  return `<table class="sc"><thead><tr><th></th>${order.map(id => `<th><div class="pv">${por(id, 'xs')}<span>${esc(pname(id))}</span></div></th>`).join('')}</tr></thead>
    <tbody>${tr('vp', '计分轨', id => cellBtn(id, 'vp'))}
    ${head('终局计分板块')}${finRow(0)}${finRow(1)}
    ${head('研究')}${tr('r', '研究等级<small>六条轨</small>', id => `${cellBtn(id, 'r')}<small class="pt">${rowOf(id) ? rowOf(id).research + ' 分' : ''}</small>`)}
    ${head('剩余资源')}${tr('cr', '信用点', id => cellBtn(id, 'cr'))}${tr('ore', '矿石', id => cellBtn(id, 'ore'))}${tr('kn', '知识', id => cellBtn(id, 'kn'))}
    <tr data-k="sr-total"><th>合计</th>${order.map(id => `<td class="tt" data-tt="${id}">${rowOf(id) ? rowOf(id).total : '—'}</td>`).join('')}</tr></tbody></table>
    ${warns.map(w => `<p class="note">${esc(w)}</p>`).join('')}
    <p class="legend">研究等级按地形改造、航行、人工智能、盖亚计划、经济、科学的顺序显示。没手机的玩家可以由别人在这里代填。</p>`;
}

function mvpTab() {
  const R = results(S);
  if (R.error === 'finals') return `<p class="note">先到「计分」选好本局的两块终局计分板块。</p>`;
  if (R.error) return `<p class="note">计分里有无效数字，请先到「计分」修正。</p>`;
  const top = R.rows.filter(r => r.place === 1), champ = top[0];
  const maxSum = Math.max(1, ...R.rows.map(r => CATS.reduce((a, c) => a + Math.max(0, r[c.k]), 0)));
  const facs = top.map(r => facName(r.id) || COLOR_ZH[r.id]).join(' · ');
  const tileCard = (t, slot) => {
    const ents = [...turnOrder(S).map(id => ({ id, n: inputs(S, id)['t' + slot] })), ...(t.neutral !== null ? [{ id: 'neutral', n: t.neutral }] : [])].sort((a, b) => b.n - a.n);
    return `<div class="card tc" data-k="tc-${slot}"><h3>${esc(FINALS[t.k].n)}</h3>${ents.map(e => `<div class="tcr">${e.id === 'neutral' ? '<span class="por xs neu">中</span><span class="nm">中立玩家</span>' : `${por(e.id, 'xs')}<span class="nm">${esc(pname(e.id))}</span>`}<span class="ct">${e.n}</span><b>${e.id === 'neutral' ? '—' : t.ranks[e.id].pts + ' 分'}</b></div>`).join('')}</div>`;
  };
  return `<div id="shot">
    <div class="mvp">
      <div class="crown">${top.length > 1 ? '并 列 第 一' : 'M V P · 盖 亚 之 主'}</div>
      ${por(champ.id)}
      <div class="nm">${top.map(r => esc(pname(r.id))).join(' · ')}</div>
      <div class="fg">${esc(facs)} · ${S.n} 人局${S.lf ? ' · 失落的舰队' : ''}</div>
      <div class="pts">${champ.total}<small>分</small></div>
    </div>
    <div class="btns sv" data-html2canvas-ignore><button class="btn ghost" data-act="rn">${ui.rn ? '收起改名' : '修改玩家名'}</button><button class="btn navy" data-act="save" ${ui.saving ? 'disabled' : ''}>${ui.saving ? '正在生成…' : '保存结算长图'}</button><button class="btn navy" data-act="poster" ${ui.posting ? 'disabled' : ''}>${ui.posting ? '正在生成…' : '打印'}</button></div>
    ${ui.rn ? `<div class="card" data-k="rn" data-html2canvas-ignore style="margin-top:8px;padding:2px 10px 8px">${turnOrder(S).map(id => { const i = S.players.findIndex(p => p.id === id); return `<div class="tb">${por(id, 'xs')}<input class="pn" data-pk="name-${i}" data-name="${i}" value="${esc(P(id).name)}" placeholder="玩家名" maxlength="12" enterkeyhint="done"></div>`; }).join('')}</div>` : ''}
    ${top.length > 1 ? '<p class="note" data-html2canvas-ignore>总分相同的玩家按规则书共享胜利。</p>' : ''}
    <h2 class="h">排名与得分构成</h2>
    <div class="list rk">${R.rows.map(r => `
      <div class="card row" data-k="rk-${r.id}"><div class="stepn">${r.place}</div>${por(r.id, 'sm')}
        <div class="who"><div class="nm">${esc(pname(r.id))}${facName(r.id) && P(r.id).name ? `<small>${esc(facName(r.id))}</small>` : ''}</div>
          <div class="stack">${CATS.map(c => `<i style="width:${Math.max(0, r[c.k]) / maxSum * 100}%;background:${c.c}"></i>`).join('')}</div>
          <div class="parts">${CATS.map(c => `<em style="background:${c.c}"></em>${c.n} ${r[c.k]}`).join(' ')}</div></div>
        <div class="tot">${r.total}</div></div>`).join('')}</div>
    <h2 class="h">终局计分板块</h2>
    <div class="tcs">${R.tiles.map(tileCard).join('')}</div>
    <h2 class="h">成就</h2>
    <div class="achs">${R.ach.map(a => `
      <div class="card ach" data-k="ach-${a.k}"><span class="medal">${a.ch}</span><div style="min-width:0"><div class="an">${a.name}</div><div class="ad">${a.desc}</div>
        <div class="aw">${a.who.map(id => por(id, 'xs')).join('')}${a.who.length === 1 ? `<span class="fg" style="align-self:center;margin-left:3px">${esc(pname(a.who[0]))}</span>` : ''}</div></div></div>`).join('')}</div></div>
    ${reviewCard()}`;
}

/* ---------- rating this game, shown on the hub boardgame.leisurecat.cloud ---------- */
const REVIEW_API = 'https://boardgame.leisurecat.cloud/api/reviews';
const STAR_TXT = ['点星星打分', '不推荐', '一般', '还行', '好玩', '超好玩'];
const savedReview = () => { try { return JSON.parse(store.get('gaia-rv-' + code)) || {}; } catch { return {}; } };
function reviewCard() {
  if (ui.rv?.room !== code) ui.rv = { who: myId(), stars: 0, text: '', state: '', err: '', ...savedReview(), room: code };
  const rv = ui.rv;
  if (rv.state === 'sent') return `<div class="card rv" data-k="rv"><div class="rv-done">${'★'.repeat(rv.stars)}${'☆'.repeat(5 - rv.stars)}</div>
    <p>谢谢 ${esc(pname(rv.who) || '')} 的评价！</p><div class="btns"><button class="btn ghost" data-act="rv-edit">修改评价</button><a class="btn navy" href="https://boardgame.leisurecat.cloud">看大家的评价</a></div></div>`;
  return `<h2 class="h">给这款游戏打个分</h2><div class="card rv" data-k="rv">
    <div class="rv-l">我是</div><div class="rv-who">${turnOrder(S).map(id => `<button class="${rv.who === id ? 'on' : ''}" data-act="rv-who" data-id="${id}">${por(id, 'xs')}<span>${esc(pname(id))}</span></button>`).join('')}</div>
    <div class="rv-st">${[1, 2, 3, 4, 5].map(n => `<button class="${n <= rv.stars ? 'on' : ''}" data-act="rv-star" data-n="${n}" aria-label="${n} 星">★</button>`).join('')}<span>${STAR_TXT[rv.stars]}</span></div>
    <textarea data-rv placeholder="说说这局的感受（可不填）" maxlength="300">${esc(rv.text)}</textarea>
    <button class="btn" data-act="rv-send" ${!rv.who || !rv.stars || rv.state === 'sending' ? 'disabled' : ''}>${rv.state === 'sending' ? '提交中…' : '提交评价'}</button>
    ${rv.err ? `<p class="err">${esc(rv.err)}</p>` : ''}
    <p class="note">评价和玩家名会显示在「桌游小助手」首页，并计入这款游戏的整体评分。同一局再次提交会覆盖之前的评价。</p></div>`;
}
async function sendReview() {
  const rv = ui.rv;
  rv.state = 'sending'; rv.err = ''; render();
  try {
    const r = await fetch(REVIEW_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ game: GAME, stars: rv.stars, name: pname(rv.who), text: rv.text, room: code }) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `提交失败（${r.status}）`);
    rv.state = 'sent';
    store.set('gaia-rv-' + code, JSON.stringify({ who: rv.who, stars: rv.stars, text: rv.text, state: 'sent' }));
  } catch (e) {
    rv.state = ''; rv.err = e.message === 'Failed to fetch' ? '网络连接失败，请稍后再试' : e.message;
  }
  render();
}

/* ---------- results as one long image ---------- */
const loadScript = src => new Promise((ok, fail) => {
  if (window.html2canvas) return ok();
  const el = document.createElement('script');
  el.src = src; el.onload = ok; el.onerror = () => fail(new Error('截图组件加载失败'));
  document.head.appendChild(el);
});
async function saveImage() {
  ui.saving = true; render();
  try {
    await loadScript('vendor/html2canvas.min.js');
    const canvas = await window.html2canvas($('#shot'), {
      scale: Math.max(2, window.devicePixelRatio || 1), backgroundColor: '#070d1f',
      onclone: doc => {
        const c = doc.getElementById('shot');
        c.style.cssText = 'margin:0 -14px;padding:18px 14px 14px;background:#070d1f';
        c.insertAdjacentHTML('afterbegin', `<div style="text-align:center;padding-bottom:6px"><div style="font:700 22px var(--disp);color:var(--cyan);letter-spacing:4px">盖亚计划</div>
          <div style="font:500 12px var(--sans);color:var(--ink2);margin-top:4px">终局结算 · 房间 ${code} · ${new Date().toLocaleDateString('zh-CN')}</div></div>`);
        c.insertAdjacentHTML('beforeend', `<div style="text-align:center;font:500 11px var(--sans);color:var(--ink2);margin-top:16px">盖亚计划小助手 · ${location.host}</div>`);
      }
    });
    showImage(canvas.toDataURL('image/jpeg', 0.92));
  } catch (e) { toast('生成长图失败：' + e.message); }
  ui.saving = false; render();
}
function showImage(url, { tip = '长按图片保存到相册', file = `盖亚计划结算-${code}.jpg`, alt = '结算长图', cls = '', onClose } = {}) {
  const el = document.createElement('div');
  el.className = 'shotv ' + cls;
  el.innerHTML = `<div class="sv-top"><span>${tip}</span><a href="${url}" download="${file}">下载</a><button type="button">关闭</button></div><img src="${url}" alt="${alt}">`;
  el.querySelector('button').onclick = () => { el.remove(); onClose?.(); };
  document.body.appendChild(el);
}

/* ---------- photo poster for a 3-inch pocket printer (2×3 in): 600×900 CSS px captured at 2× = 1200×1800 ----------
   Background art: original, made with Codex (img/poster.jpg), loaded only when 「打印」 is tapped. Every player in
   finishing order with planet portrait, name, faction, total, and the same breakdown on every row (track, final tiles,
   research). Sizes follow ../docs/打印海报说明.md (at 2×: body ≥ 40 px, names ≥ 52 px, totals ≥ 90 px, 60 px off the edges). */
const shortName = n => n.length > 7 ? n.slice(0, 6) + '…' : n;
function posterHTML(R) {
  const row = r => `<div class="pp-row${r.place === 1 ? ' first' : ''}"><div class="pp-rk">${r.place === 1 ? '冠' : r.place}</div>
      <span class="pp-por" style="--c:var(--p-${r.id})"><img src="img/planet/${r.id}.png" alt=""></span>
      <div class="pp-who"><div class="pp-l1"><div class="pp-nm">${esc(shortName(pname(r.id)))}</div><div class="pp-tot">${r.total}<small>分</small></div></div>
        <div class="pp-pt"><span>轨 <b>${r.vp}</b></span><span>终局 <b>${r.finals}</b></span><span>研究 <b>${r.research}</b></span></div></div></div>`;
  const d = new Date();
  return `<img class="pp-bg" src="img/poster.jpg" alt="">
    <div class="pp-head"><div class="pp-t">盖亚计划</div>
      <div class="pp-s">${S.n} 人局${S.lf ? ' · 失落的舰队' : ''}</div>
      <div class="pp-s">${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()} · 房间 ${code}</div></div>
    <div class="pp-rows n${R.rows.length}">${R.rows.map(row).join('')}</div>
    <div class="pp-f">盖亚计划小助手 · ${location.host}</div>`;
}
async function savePoster() {
  const R = results(S);
  if (R.error) return toast(R.error === 'finals' ? '先在「计分」选好终局计分板块' : '计分里有无效数字，请先到「计分」修正');
  ui.posting = true; render();
  const el = document.createElement('div');
  el.id = 'poster';
  try {
    await loadScript('vendor/html2canvas.min.js');
    el.innerHTML = posterHTML(R);
    document.body.appendChild(el);
    await Promise.all([...el.querySelectorAll('img')].map(i => i.decode().catch(() => { throw new Error('图片加载失败，请检查网络后再试'); })));
    await document.fonts.ready;
    const canvas = await window.html2canvas(el, { scale: 2, width: 600, height: 900, backgroundColor: '#070d1f', logging: false });
    el.remove();
    showImage(canvas.toDataURL('image/jpeg', 0.92), { tip: '长按保存到相册，用打印机 App 选 3 寸相纸打印', file: `盖亚计划海报-${code}.jpg`, alt: '结算海报', cls: 'poster' });
  } catch (e) { el.remove(); toast('生成海报失败：' + e.message); }
  ui.posting = false; render();
}

const orderUrl = n => `https://boardgame.leisurecat.cloud/?order=${n}&back=${encodeURIComponent(location.href)}`;

/* ---------- sheets: number keypad, research levels ---------- */
function sheetView() {
  const s = ui.sheet;
  if (s.fac) {
    if (!ui.fs) loadStats().then(d => { ui.fs = d; render(); }, () => {});
    return `<div class="mask" data-act="close"></div><div class="sheet tall">
      <div class="sh-top"><h3>${PLANET_ZH[s.fac]}色的两个种族</h3><button class="tsx" data-act="close" aria-label="关闭">×</button></div>
      ${factionsOf(s.fac).map(f => detail(ui.fs, f, S.lf)).join('<hr class="fhr">')}
      <a class="btn ghost" href="factions" target="_blank" rel="noopener">看全部种族和强度说明 ›</a></div>`;
  }
  if (s.research) {
    const r = s.r;
    return `<div class="mask" data-act="close"></div><div class="sheet">
      <h3>${esc(pname(s.id))} · 研究等级</h3><div class="hint">六条研究轨各到了几级。3 / 4 / 5 级分别得 4 / 8 / 12 分。</div>
      <div class="lv">${RESEARCH.map((n, t) => `<div class="lvr"><span>${n}</span>${[0, 1, 2, 3, 4, 5].map(l => `<button class="${r[t] === l ? 'on' : ''}${l >= 3 ? ' pt' : ''}" data-act="slv" data-t="${t}" data-l="${l}">${l}</button>`).join('')}</div>`).join('')}</div>
      <div class="disp"><div class="cur">= ${researchPts(r)} 分</div></div>
      <button class="btn" data-act="slv-ok">完成</button></div>`;
  }
  return `<div class="mask" data-act="close"></div><div class="sheet">
    <h3>${esc(pname(s.id))} · ${esc(fieldName(s.key))}</h3><div class="hint">${fieldHint(s.key)}</div>
    <div class="disp"><div class="cur">${esc(s.cur) || '0'}</div></div>
    <div class="keys">
      <button data-act="k" data-k="7">7</button><button data-act="k" data-k="8">8</button><button data-act="k" data-k="9">9</button><button class="fn" data-act="k" data-k="bs">⌫</button>
      <button data-act="k" data-k="4">4</button><button data-act="k" data-k="5">5</button><button data-act="k" data-k="6">6</button><button class="fn" data-act="k" data-k="clr">清空</button>
      <button data-act="k" data-k="1">1</button><button data-act="k" data-k="2">2</button><button data-act="k" data-k="3">3</button>
      <button class="ok" data-act="k" data-k="ok">完成</button>
      <button data-act="k" data-k="0" class="zero">0</button>
    </div></div>`;
}
function keypad(k) {
  const s = ui.sheet;
  if (/^\d$/.test(k)) { if (s.cur.length < 3) s.cur = (s.cur === '0' ? '' : s.cur) + k; }
  else if (k === 'bs') s.cur = s.cur.slice(0, -1);
  else if (k === 'clr') s.cur = '';
  else if (k === 'ok') { send({ t: 'score', id: s.id, key: s.key, value: s.cur }); ui.sheet = null; }
  render();
}

/* ---------- events ---------- */
async function createRoom() {
  ui.busy = true; ui.err = ''; render();
  try {
    const r = await fetch('/api/room', { method: 'POST' });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || '创建失败');
    enterRoom(j.code);
  } catch (e) { ui.err = '创建房间失败：' + e.message; }
  ui.busy = false; render();
}
function enterRoom(c) {
  code = c; noRoom = false; S = null; ui.err = '';
  history.replaceState(null, '', '/?r=' + c);
  connect(); render();
}
function leave() {
  code = null; S = null; noRoom = false; if (ws) { ws.onclose = null; ws.close(); }
  history.replaceState(null, '', '/'); ui.rooms = null; render(); loadRooms();
}
async function share() {
  const url = `${location.origin}/?r=${code}`;
  const text = `盖亚计划小助手｜开局不漏步，终局一键算分\n邀请你加入《盖亚计划》房间 ${code}，点开链接就能和大家同步流程与计分（无需下载）：`;
  if (navigator.share) { try { await navigator.share({ title: '盖亚计划 · 房间 ' + code, text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('邀请已复制，发给朋友即可'); } catch { toast('房间码 ' + code); }
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
  const d = t.dataset;
  switch (d.act) {
    case 'create': createRoom(); break;
    case 'join': { const c = cleanCode($('#joinCode').value); if (c) enterRoom(c); else { ui.err = '请输入 4 位房间码'; render(); } break; }
    case 'rejoin': enterRoom(d.code); break;
    case 'leave': leave(); break;
    case 'share': share(); break;
    case 'n': send({ t: 'setN', n: +d.n }); break;
    case 'color': send({ t: 'player', i: +d.i, color: d.c }); break;
    case 'fac': send({ t: 'player', i: +d.i, fac: d.f }); break;
    case 'first': send({ t: 'first', id: d.id }); break;
    case 'move': flushAll(); send({ t: 'move', i: +d.i, j: +d.j }); break;
    case 'final': send({ t: 'final', slot: +d.slot, k: S.finals[+d.slot] === d.k ? null : d.k }); break;
    case 'sv': flushAll(); ui.sv = d.v; render(); window.scrollTo(0, 0); break;
    case 'facinfo': ui.sheet = { fac: d.c }; render(); break;
    case 'tick': ui.done[d.key] = !ui.done[d.key]; render(); break;
    case 'order': flushAll(); setTimeout(() => { location.href = orderUrl(S.n); }, 150); break;
    case 'begin': flushAll(); send({ t: 'begin' }); break;
    case 'tab': ui.tab = d.tab; store.set('gaia-tab', d.tab); render(); window.scrollTo(0, 0); break;
    case 'goto': ui.tab = d.tab; render(); window.scrollTo(0, 0); break;
    case 'all': ui.all = !ui.all; render(); break;
    case 'rn': ui.rn = !ui.rn; render(); break;
    case 'save': if (!ui.saving) saveImage(); break;
    case 'poster': if (!ui.posting) savePoster(); break;
    case 'next': send({ t: 'next', round: S.round, phase: S.phase }); break;
    case 'pass': send({ t: 'pass', round: S.round, id: d.id }); break;
    case 'opt': send({ t: 'opt', key: d.key, on: d.on === 'true' }); break;
    case 'undo': send({ t: 'undo' }); break;
    case 'reset': if (confirm('重新开局？本房间的流程和计分都会清空，所有人同步。')) send({ t: 'reset' }); break;
    case 'cell': { const v = (S.score[d.id] || {})[d.key]; ui.sheet = { id: d.id, key: d.key, cur: v ? String(v) : '' }; render(); break; }
    case 'research': ui.sheet = { id: d.id, research: true, r: [...(inputs(S, d.id)?.r || [0, 0, 0, 0, 0, 0])] }; render(); break;
    case 'slv': ui.sheet.r[+d.t] = +d.l; render(); break;
    case 'slv-ok': send({ t: 'score', id: ui.sheet.id, key: 'r', value: ui.sheet.r }); ui.sheet = null; render(); break;
    case 'lv': { const r = [...(inputs(S, d.id)?.r || [0, 0, 0, 0, 0, 0])]; r[+d.t] = +d.l; send({ t: 'score', id: d.id, key: 'r', value: r }); break; }
    case 'k': keypad(d.k); break;
    case 'view': ui.view = d.v; render(); break;
    case 'me': store.set(meKey(), d.id); ui.view = 'me'; render(); window.scrollTo(0, 0); break;
    case 'rv-who': ui.rv.who = d.id; render(); break;
    case 'rv-star': ui.rv.stars = +d.n; render(); break;
    case 'rv-send': sendReview(); break;
    case 'rv-edit': ui.rv.state = ''; render(); break;
    case 'close': ui.sheet = null; render(); break;
  }
});

document.addEventListener('input', e => {
  const el = e.target, d = el.dataset;
  if (d.name !== undefined) debounced(d.pk, () => send({ t: 'player', i: +d.name, name: el.value }));
  if (d.rv !== undefined) ui.rv.text = el.value;
});
document.addEventListener('focusout', e => { const k = e.target.dataset?.pk; if (k) pending.get(k)?.flush(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'joinCode') document.querySelector('[data-act="join"]').click();
  if (e.key === 'Enter' && e.target.dataset?.pk) e.target.blur();
});

render();
connect();
loadRooms();
