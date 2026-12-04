// Faction cards, shared by the faction guide page (/factions) and the sheet on the room's setup page.
import { FACTIONS, PLANET_ZH } from './logic.js';
import { INFO, SOURCES } from './factions.js';

// BGS faction keys differ from ours in two places.
const BGS = { hadsch: 'hadsch-hallas', giants: 'space-giants' };
export const MIN_GAMES = 40;   // below this a strength index is not shown
const JP80 = { baltaks: '上', taklons: '上', moweyds: '上', hadsch: '上', nevlas: '上', firaks: '上', terrans: '中', xenos: '中', gleens: '中', bescods: '中',
  giants: '中', geodens: '中', ambas: '下', itars: '下', ivits: '下', tinkeroids: '下', lantids: '下', darkanians: '下' };   // the 80-game record's three tiers

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let statsP = null;
export const loadStats = () => statsP ||= fetch('faction-stats.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });

export const statOf = (S, k, lf) => S?.factions[BGS[k] || k]?.[lf ? 'lf' : 'base'];
export function tier(idx) {
  return idx >= 125 ? ['强', 't1'] : idx >= 105 ? ['偏强', 't2'] : idx >= 95 ? ['中等', 't3'] : idx >= 80 ? ['偏弱', 't4'] : ['弱', 't5'];
}
// The headline strength for a faction in this mode: { idx, games, from: 'lf' | 'base' } or null.
export function strength(S, k, lf) {
  const own = statOf(S, k, lf)?.all;
  if (own && own.games >= MIN_GAMES) return { ...own, from: lf ? 'lf' : 'base' };
  if (lf && !FACTIONS[k].lfOnly) { const b = statOf(S, k, false)?.all; if (b && b.games >= MIN_GAMES) return { ...b, from: 'base' }; }
  return null;
}

export function badge(S, k, lf) {
  const s = strength(S, k, lf);
  if (!s) return `<span class="fbadge t0">样本不足</span>`;
  const [t, c] = tier(s.idx);
  return `<span class="fbadge ${c}">${t} ${s.idx}${lf && s.from === 'base' ? '<small>基础</small>' : ''}</span>`;
}

const src = k => `<a class="fsrc" href="${SOURCES[k].url}" target="_blank" rel="noopener">${esc(SOURCES[k].n)}</a>`;

function statTable(S, k, lf) {
  const rows = [['all', '全部'], ['2', '2 人'], ['3', '3 人'], ['4', '4 人']];
  const one = (key, label) => {
    const d = statOf(S, k, key === 'lf'); if (!d) return '';
    return `<tr><th colspan="4">${label}</th></tr>` + rows.map(([n, name]) => {
      const r = d[n]; if (!r) return '';
      const few = r.games < MIN_GAMES;
      return `<tr class="${few ? 'few' : ''}"><td>${name}</td><td>${n === 'all' ? '—' : r.win + '%'}</td><td>${few ? '—' : r.idx}</td><td>${r.avg}<small> · ${r.games} 局</small></td></tr>`;
    }).join('');
  };
  return `<table class="fst-t"><thead><tr><th></th><th>胜率</th><th>指数</th><th>平均分</th></tr></thead><tbody>
    ${lf ? one('lf', '带失落的舰队') : ''}${FACTIONS[k].lfOnly ? '' : one('base', '基础版')}</tbody></table>`;
}

// The full card. lf: show the expansion view.
export function detail(S, k, lf) {
  const f = FACTIONS[k], x = INFO[k], s = strength(S, k, lf);
  const sTxt = !S ? '强度数据加载中…' : s
    ? `强度指数 <b>${s.idx}</b>（100 是平均水平）${lf && s.from === 'base' ? '：带扩展的对局还太少，先看基础版的数据' : ''}`
    : `${lf ? '带扩展的' : ''}对局还太少（不到 ${MIN_GAMES} 局），先不给指数`;
  const tips = [...x.tips.map(t => [t, false]), ...(lf ? (x.lfTips || []).map(t => [t, true]) : [])];
  return `<div class="fd" data-k="fd-${k}">
    <div class="fd-h"><span class="por" style="--c:var(--p-${f.p})"><img src="img/planet/${f.p}.png" alt=""></span>
      <div><b>${f.zh}</b><span>${f.en} · ${PLANET_ZH[f.p]}${f.lfOnly ? ' · 扩展种族' : ''}</span></div>${S ? badge(S, k, lf) : ''}</div>
    <h4>种族能力</h4><p>${esc(x.ability)}</p>
    <h4>星际要塞</h4><p>${esc(x.pi)}</p>
    ${lf && x.lf ? `<h4>带扩展的变化</h4><p>${esc(x.lf)}</p>` : ''}
    ${x.setup ? `<h4>开局要多准备</h4><p>${esc(x.setup)}</p>` : ''}
    <h4>打法建议</h4><ul class="ftips">${tips.map(([[t, so], isLf]) => `<li>${isLf ? '<em>扩展</em>' : ''}${esc(t)}<small>${src(so)}</small></li>`).join('')}</ul>
    <h4>强度</h4><p>${sTxt}</p>
    ${S ? statTable(S, k, lf) : ''}
    ${lf ? `<p class="fnote">日本玩家「失落舰队 80 局记录」把它分在<b>${JP80[k]}位</b>（上 / 中 / 下三档，个人一桌的经验）。</p>` : ''}
    <p class="fnote">种族能力依据官方规则书，用自己的话写；打法建议整理自注明的社区文章，是玩家经验，不是官方规则。</p></div>`;
}

// How the numbers are made, for the guide page footer.
export function method(S) {
  if (!S) return '';
  return `<p>强度数据来自 <a href="https://boardgamers.space" target="_blank" rel="noopener">boardgamers.space</a>（盖亚计划在线对战站）的公开对局：
    基础版 ${S.games.base} 局（${S.span.base?.join(' 至 ')}），带《失落的舰队》${S.games.lf} 局（${S.span.lf?.join(' 至 ')}）。
    只算打满 6 轮、没人掉线或退出、用标准种族、没有竞拍的 2–4 人局。</p>
    <p>强度指数 = 这个种族的胜率 ÷ 平均胜率 × 100（2 人局平均胜率 50%，3 人 33%，4 人 25%）。100 是平均，150 表示赢得比平均多一半。
    样本不到 ${MIN_GAMES} 局的不给指数。在线对局里老手更常选强种族，数据会把强弱拉得更开；线下新手局差距通常小一些。</p>`;
}
