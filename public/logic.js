// Game rules shared by the room server (Durable Object) and the page.
// Gaia Project (Feuerland; rules unchanged in the 2024 new box) and the expansion The Lost Fleet (2024).
// Sources: English rulebook (Capstone 2020) p.7, 10–18; Lost Fleet rulebook (Feuerland, German) p.4–5, 13–15.
// Chinese terms follow the community / Game Harbor-era usage (see README).

// A player is one planet colour: every faction board is double-sided with the two factions of one colour,
// so a colour can be in a game only once. The two expansion colours come with The Lost Fleet.
export const PLANETS = ['terra', 'desert', 'swamp', 'oxide', 'volcanic', 'titanium', 'ice', 'proto', 'asteroid'];
export const LF_PLANETS = ['proto', 'asteroid'];
export const PLANET_ZH = { terra: '陆地', desert: '沙漠', swamp: '沼泽', oxide: '氧化', volcanic: '熔岩', titanium: '钛金', ice: '冰雪', proto: '原行星', asteroid: '小行星' };
export const COLOR_ZH = { terra: '蓝色', desert: '黄色', swamp: '棕色', oxide: '红色', volcanic: '橙色', titanium: '灰色', ice: '白色', proto: '青色', asteroid: '粉色' };
export const FACTIONS = {
  terrans: { zh: '人类', en: 'Terrans', p: 'terra' }, lantids: { zh: '亚特兰斯星人', en: 'Lantids', p: 'terra' },
  xenos: { zh: '异空族', en: 'Xenos', p: 'desert' }, gleens: { zh: '格伦星人', en: 'Gleens', p: 'desert' },
  taklons: { zh: '利爪族', en: 'Taklons', p: 'swamp' }, ambas: { zh: '大使星人', en: 'Ambas', p: 'swamp' },
  hadsch: { zh: '圣禽族', en: 'Hadsch Hallas', p: 'oxide' }, ivits: { zh: '蜂人', en: 'Ivits', p: 'oxide' },
  geodens: { zh: '晶矿星人', en: 'Geodens', p: 'volcanic' }, baltaks: { zh: '炽炎族', en: "Bal T'aks", p: 'volcanic' },
  firaks: { zh: '章鱼人', en: 'Firaks', p: 'titanium' }, bescods: { zh: '疯狂机器', en: 'Bescods', p: 'titanium' },
  itars: { zh: '伊塔星人', en: 'Itars', p: 'ice' }, nevlas: { zh: '超星人', en: 'Nevlas', p: 'ice' },
  moweyds: { zh: '莫维兹星人', en: 'Moweyds', p: 'proto', lfOnly: true }, giants: { zh: '太空巨人', en: 'Space Giants', p: 'proto', lfOnly: true },
  darkanians: { zh: '暗黑星人', en: 'Darkanians', p: 'asteroid', lfOnly: true }, tinkeroids: { zh: '焊修智械', en: 'Tinkeroids', p: 'asteroid', lfOnly: true }
};
export const factionsOf = p => Object.keys(FACTIONS).filter(k => FACTIONS[k].p === p);

// The four phases of a round (rulebook p.10–17). Round 6 ends after the action phase.
export const ROUNDS = 6;
export const PHASES = [{ k: 1, n: '收入' }, { k: 2, n: '盖亚' }, { k: 3, n: '行动' }, { k: 4, n: '清理' }];
export const lastPhase = r => r === ROUNDS ? 3 : 4;

// Final scoring tiles (rulebook p.18; Lost Fleet p.15). neutral: the number printed on the tile, where the neutral
// player's satellite sits in a 2-player game (rulebook p.7). The expansion's planet-type tile replaces the base one and
// prints 6 instead of 5. Values from the tiles as implemented in the open-source Gaia Project engine (boardgamers),
// the planet-type pair checked against tile photos.
export const FINALS = {
  fedBuildings: { n: '联邦里的建筑最多', neutral: 10 },
  structures: { n: '建筑最多', neutral: 11 },
  planetTypes: { n: '星球类型最多', neutral: 5, lfNeutral: 6 },
  gaia: { n: '盖亚星球最多', neutral: 4 },
  sectors: { n: '殖民的星区最多', neutral: 6 },
  satellites: { n: '卫星最多', neutral: 8 },
  asteroids: { n: '小行星最多', neutral: 3, lf: true },
  distance: { n: '星际要塞到学院最远', neutral: 8, lf: true },
  outer: { n: '殖民的外圈星区最多', neutral: 3, lf: true }
};
export const finalKeys = lf => Object.keys(FINALS).filter(k => lf || !FINALS[k].lf);
export const neutralOf = (k, lf) => lf && FINALS[k].lfNeutral ? FINALS[k].lfNeutral : FINALS[k].neutral;
export const RANK_PTS = [18, 12, 6, 0];

export const RESEARCH = ['地形改造', '航行', '人工智能', '盖亚计划', '经济', '科学'];
export const NUM_KEYS = ['vp', 't0', 't1', 'cr', 'ore', 'kn'];
export const RES_MAX = { cr: 30, ore: 15, kn: 15 };   // resource track ends at 15 (credits: two markers), rulebook p.10

export function initialState() {
  return {
    v: 0, stage: 'setup', n: 3, lf: true, varOrder: false,
    players: ['terra', 'desert', 'swamp', 'oxide'].map(id => ({ id, name: '', fac: '' })),
    start: 'terra', round: 1, phase: 1, passed: [], order: [], firsts: [], back: [],
    finals: [null, null], score: {}
  };
}

// Whole number ≥ 0 (≤ 999); empty counts as 0; anything else is null.
export function num(v) {
  if (v === '' || v == null) return 0;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 999 ? n : null;
}

const clone = o => JSON.parse(JSON.stringify(o));
export const seated = S => S.players.slice(0, S.n);
const clockwise = S => { const s = seated(S), i = Math.max(0, s.findIndex(p => p.id === S.start)); return [...s.slice(i), ...s.slice(0, i)].map(p => p.id); };
// Turn order this round. Base rule: clockwise from the player with the first player marker, which the first to pass
// takes (rulebook p.16). Variable turn order (p.19): next round's order is the order of passing.
export const turnOrder = S => S.stage !== 'setup' && S.order?.length === S.n ? S.order : clockwise(S);
// Passes are recorded in the action phase of rounds 1–5 (round 6 has no next round).
export const recordsPasses = S => S.stage === 'play' && S.phase === 3 && S.round < ROUNDS;
const cleanText = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, '').slice(0, max);
const BACK_MAX = 40;
const flow = S => ({ stage: S.stage, round: S.round, phase: S.phase, start: S.start, passed: S.passed, order: S.order, firsts: S.firsts });

// Applies one action. Returns the new state, or null when the action is invalid or stale.
export function reduce(s, a) {
  if (!a || typeof a !== 'object') return null;
  const S = clone(s);
  const done = () => { S.v = s.v + 1; return S; };
  const ids = () => seated(S).map(p => p.id);
  const allowed = id => PLANETS.includes(id) && (S.lf || !LF_PLANETS.includes(id));

  switch (a.t) {
    case 'setN':
      if (S.stage !== 'setup' || ![2, 3, 4].includes(a.n)) return null;
      S.n = a.n;
      if (!ids().includes(S.start)) S.start = S.players[0].id;
      return done();

    case 'opt':     // setup: The Lost Fleet on/off, variable turn order on/off
      if (S.stage !== 'setup' || !['lf', 'varOrder'].includes(a.key) || typeof a.on !== 'boolean') return null;
      S[a.key] = a.on;
      if (a.key === 'lf') {
        if (!a.on) {   // expansion colours leave with the expansion: give those seats free base colours
          for (const p of S.players) if (LF_PLANETS.includes(p.id)) {
            const free = PLANETS.find(c => !LF_PLANETS.includes(c) && !S.players.some(o => o.id === c));
            if (S.start === p.id) S.start = free;
            p.id = free; p.fac = '';
          }
          S.finals = S.finals.map(k => k && FINALS[k].lf ? null : k);
        }
      }
      return done();

    case 'player': {
      const p = S.players[a.i]; if (!p || a.i >= S.n) return null;
      if (a.name !== undefined) p.name = cleanText(a.name, 12).trim();
      if (a.color !== undefined) {
        if (S.stage !== 'setup' || !allowed(a.color)) return null;
        const other = S.players.find(o => o.id === a.color);
        if (other && other !== p && S.players.indexOf(other) < S.n) return null;
        if (S.start === p.id) S.start = a.color;
        if (other) other.id = p.id;
        p.id = a.color; p.fac = '';
      }
      if (a.fac !== undefined) {
        if (S.stage !== 'setup' || (a.fac !== '' && FACTIONS[a.fac]?.p !== p.id)) return null;
        p.fac = a.fac;
      }
      return done();
    }

    case 'move': {
      const { i, j } = a;
      if (S.stage !== 'setup' || ![i, j].every(k => Number.isInteger(k) && k >= 0 && k < S.n)) return null;
      [S.players[i], S.players[j]] = [S.players[j], S.players[i]];
      return done();
    }

    case 'first':
      if (S.stage !== 'setup' || !ids().includes(a.id)) return null;
      S.start = a.id; return done();

    case 'final': {   // which final scoring tile lies in slot 0 / 1 (any time; a changed tile clears its counts)
      if (![0, 1].includes(a.slot) || (a.k !== null && !finalKeys(S.lf).includes(a.k)) || (a.k && S.finals[1 - a.slot] === a.k)) return null;
      if (S.finals[a.slot] === a.k) return null;
      S.finals[a.slot] = a.k;
      for (const d of Object.values(S.score)) delete d['t' + a.slot];
      return done();
    }

    case 'begin':
      if (S.stage !== 'setup') return null;
      Object.assign(S, { stage: 'play', gid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),   // names this game in the archive
        round: 1, phase: 1, passed: [], back: [], score: {}, firsts: [S.start] });
      S.order = clockwise(S);
      return done();

    case 'next': {
      if (S.stage !== 'play' || a.round !== S.round || a.phase !== S.phase) return null;   // a stale phone cannot skip a phase
      if (recordsPasses(S) && S.passed.length !== S.n) return null;                     // record every pass first
      S.back = [...S.back.slice(1 - BACK_MAX), flow(s)];
      if (S.phase < lastPhase(S.round)) { S.phase += 1; return done(); }
      if (S.round === ROUNDS) { S.stage = 'over'; return done(); }
      // new round: the first to pass holds the first player marker
      S.start = S.passed[0];
      S.order = S.varOrder ? S.passed.slice() : clockwise(S);
      S.round += 1; S.phase = 1; S.passed = [];
      S.firsts = [...S.firsts, S.start];
      return done();
    }

    case 'pass':    // action phase: this player has passed
      if (S.stage !== 'play' || S.phase !== 3 || a.round !== S.round || !ids().includes(a.id) || S.passed.includes(a.id)) return null;
      S.back = [...S.back.slice(1 - BACK_MAX), flow(s)];
      S.passed = [...S.passed, a.id];
      return done();

    case 'undo':
      if (!S.back.length) return null;
      Object.assign(S, S.back.pop());   // flow only: scores stay
      return done();

    case 'score': {
      if (S.stage === 'setup' || !ids().includes(a.id)) return null;
      const d = (S.score[a.id] ||= {});
      if (a.key === 'r') {   // research: six levels 0–5
        if (!Array.isArray(a.value) || a.value.length !== 6 || !a.value.every(x => Number.isInteger(x) && x >= 0 && x <= 5)) return null;
        d.r = a.value;
      } else if (NUM_KEYS.includes(a.key)) d[a.key] = cleanText(a.value, 4);
      else return null;
      return done();
    }

    case 'reset':
      Object.assign(S, { stage: 'setup', round: 1, phase: 1, passed: [], order: [], firsts: [], back: [], score: {} });
      return done();
  }
  return null;
}

/* ---------- scoring (rulebook p.18) ---------- */
export const researchPts = r => (r || []).reduce((t, l) => t + Math.max(0, l - 2) * 4, 0);   // 4 VP for each level 3, 4, 5 reached

// Points of one final scoring tile for every entry: [{ id, count }] (the neutral player too). Ranked by count; tied
// entries add up the points of the ranks they take and share them evenly (18+12 → 15 each). A count of 0 scores
// nothing (rulebook author on BGG: thread 2280142); the neutral player takes its rank but its points go to no one.
export function rankTile(entries) {
  const sorted = entries.slice().sort((a, b) => b.count - a.count);
  const out = {};
  for (let i = 0; i < sorted.length;) {
    let j = i; while (j < sorted.length && sorted[j].count === sorted[i].count) j++;
    const pts = RANK_PTS.slice(i, j).reduce((t, x) => t + x, 0) / (j - i);
    for (let k = i; k < j; k++) out[sorted[k].id] = { rank: i + 1, pts: sorted[k].count > 0 ? pts : 0 };
    i = j;
  }
  return out;
}
export const NEUTRAL = 'neutral';

// One player's numbers, or null if a field is invalid.
export function inputs(S, id) {
  const d = S.score[id] || {}, o = {};
  for (const k of NUM_KEYS) { o[k] = num(d[k]); if (o[k] === null) return null; }
  o.r = Array.isArray(d.r) ? d.r : [0, 0, 0, 0, 0, 0];
  return o;
}

// Final standings. Returns { error: 'finals' | 'num' } until both final tiles are chosen and every number is valid.
export function results(S) {
  if (!S.finals[0] || !S.finals[1]) return { error: 'finals' };
  const order = turnOrder(S), ins = {};
  for (const id of order) { ins[id] = inputs(S, id); if (!ins[id]) return { error: 'num', id }; }
  const tiles = S.finals.map((k, slot) => {
    const entries = order.map(id => ({ id, count: ins[id]['t' + slot] }));
    if (S.n === 2) entries.push({ id: NEUTRAL, count: neutralOf(k, S.lf) });
    return { k, ranks: rankTile(entries), neutral: S.n === 2 ? neutralOf(k, S.lf) : null };
  });
  const rows = order.map(id => {
    const x = ins[id];
    const fin = tiles.map(t => t.ranks[id].pts);
    const research = researchPts(x.r), res = Math.floor((x.cr + x.ore + x.kn) / 3);
    const r = { id, vp: x.vp, fin, finals: fin[0] + fin[1], research, res, levels: x.r, counts: [x.t0, x.t1] };
    r.total = r.vp + r.finals + r.research + r.res;
    return r;
  });
  const sorted = rows.slice().sort((a, b) => b.total - a.total);
  sorted.forEach((r, i) => { const p = sorted[i - 1]; r.place = p && p.total === r.total ? p.place : i + 1; });   // ties share the victory (p.18)

  const best = val => {
    const vs = rows.map(val), max = Math.max(...vs);
    if (!(max > 0) || vs.every(v => v === max)) return [];
    return rows.filter((r, i) => vs[i] === max).map(r => r.id);
  };
  const ach = [
    { k: 'mvp', ch: '冠', name: '盖亚之主', desc: '最终排名第一', who: sorted.filter(r => r.place === 1).map(r => r.id) },
    { k: 'track', ch: '程', name: '一路领先', desc: '对局中计分轨上的分最高', who: best(r => r.vp) },
    { k: 'finals', ch: '终', name: '终局赢家', desc: '两块终局计分板块合计得分最高', who: best(r => r.finals) },
    { k: 'research', ch: '研', name: '科技先驱', desc: '研究轨得分最高', who: best(r => r.research) },
    { k: 'top', ch: '顶', name: '登峰造极', desc: '有研究轨推到了第 5 级', who: rows.filter(r => r.levels.includes(5)).map(r => r.id) },
    { k: 'rich', ch: '富', name: '家底最厚', desc: '剩余资源换的分最多', who: best(r => r.res) }
  ].filter(a => a.who.length);
  return { rows: sorted, tiles, ach };
}

// What the archive keeps for a finished game. Null until the results are complete.
export function gameRecord(S) {
  const R = results(S);
  if (R.error) return null;
  return {
    gid: S.gid, lf: !!S.lf, finals: S.finals,
    players: R.rows.map(r => {
      const p = S.players.find(x => x.id === r.id);
      return { id: r.id, name: p.name, fac: p.fac, place: r.place, total: r.total, vp: r.vp, finals: r.finals, research: r.research, res: r.res };
    })
  };
}
