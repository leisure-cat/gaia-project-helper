// Faction guide page (/factions): every faction's ability, planetary institute, play tips and strength.
// Mode (with The Lost Fleet / base only) and sort order are remembered on this phone; #<faction> opens that one.
import { FACTIONS, PLANET_ZH } from './logic.js';
import { loadStats, badge, detail, method, strength } from './factions-view.js';

const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
let lf = store.get('gaia-fac-mode') !== 'b', sort = store.get('gaia-fac-sort') || 'color', S = null, open = decodeURIComponent(location.hash.slice(1));

function render() {
  let keys = Object.keys(FACTIONS).filter(k => lf || !FACTIONS[k].lfOnly);
  if (sort === 'strength') keys = keys.slice().sort((a, b) => (strength(S, b, lf)?.idx ?? -1) - (strength(S, a, lf)?.idx ?? -1));
  document.getElementById('fg').innerHTML = `
  <div class="tmode" role="group" aria-label="这局怎么玩"><span>这局</span>
    <button type="button" data-mode="l" aria-pressed="${lf}">带失落的舰队</button><button type="button" data-mode="b" aria-pressed="${!lf}">只玩基础</button></div>
  <div class="tmode" role="group" aria-label="排序"><span>排序</span>
    <button type="button" data-sort="color" aria-pressed="${sort === 'color'}">按颜色</button><button type="button" data-sort="strength" aria-pressed="${sort === 'strength'}">按强度</button></div>
  <p class="tlead">${lf ? '18' : '14'} 个种族，点开看能力、打法建议和强度。强度指数 100 是平均水平，越高越容易赢${lf ? '；带扩展的对局还少，暂时先看基础版的数据' : ''}。</p>
  <div class="list flist">${keys.map(k => { const f = FACTIONS[k]; return `<details class="card fcard" id="${k}" ${open === k ? 'open' : ''}>
    <summary><span class="por sm" style="--c:var(--p-${f.p})"><img src="img/planet/${f.p}.png" alt=""></span>
      <span class="fn"><b>${f.zh}</b><small>${f.en} · ${PLANET_ZH[f.p]}${f.lfOnly ? ' · 扩展' : ''}</small></span>${S ? badge(S, k, lf) : ''}</summary>
    ${detail(S, k, lf)}</details>`; }).join('')}</div>
  <div class="card fmeth"><h3>强度怎么算的</h3>${S ? method(S) : '<p>数据加载中…</p>'}</div>
  <a class="btn tgo" href="/">去建房间</a>
  <footer>种族能力依据 Feuerland Spiele / Capstone Games 官方规则书，用自己的话写 · 打法建议整理自注明来源的社区文章 · 非官方玩家工具</footer>`;
  if (open) document.getElementById(open)?.scrollIntoView();
}

document.addEventListener('click', e => {
  const m = e.target.closest('[data-mode]'), so = e.target.closest('[data-sort]');
  if (m) { lf = m.dataset.mode === 'l'; store.set('gaia-fac-mode', m.dataset.mode); open = ''; render(); }
  if (so) { sort = so.dataset.sort; store.set('gaia-fac-sort', sort); open = ''; render(); }
});
addEventListener('hashchange', () => { open = decodeURIComponent(location.hash.slice(1)); render(); });
render();
loadStats().then(s => { S = s; render(); }, () => { document.querySelector('.fmeth').innerHTML = '<h3>强度怎么算的</h3><p class="err">强度数据加载失败，请刷新重试。</p>'; });
