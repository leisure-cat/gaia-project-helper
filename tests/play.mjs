// Test helper: plays a whole game in a fresh room over the room WebSocket (6 rounds, everyone passes in seat order),
// then enters the scores. Leaves the game in the archive unless the caller undoes the end.
// players: [{ name, color?, fac?, s: { vp, t0, t1, cr, ore, kn, r: [6 levels] } }]
export async function play(base, { lf = true, finals = ['structures', 'satellites'], players }) {
  const api = p => new URL(p, base).href;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const { code } = await (await fetch(api('/api/room'), { method: 'POST' })).json();
  const ws = new WebSocket(api(`/api/room/${code}/ws`).replace(/^http/, 'ws'));
  const box = { S: null };
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'state') box.S = m.state; };
  await new Promise(r => ws.onopen = r); await wait(300);
  const send = async action => { const v = box.S?.v ?? -1; ws.send(JSON.stringify({ action })); for (let i = 0; i < 100 && !(box.S && box.S.v > v); i++) await wait(20); };
  await send({ t: 'setN', n: players.length });
  if (!lf) await send({ t: 'opt', key: 'lf', on: false });
  for (const [i, p] of players.entries()) {
    if (p.color) await send({ t: 'player', i, color: p.color });
    await send({ t: 'player', i, name: p.name });
    if (p.fac) await send({ t: 'player', i, fac: p.fac });
  }
  await send({ t: 'final', slot: 0, k: finals[0] }); await send({ t: 'final', slot: 1, k: finals[1] });
  await send({ t: 'begin' });
  const ids = box.S.players.slice(0, players.length).map(p => p.id);
  for (let r = 1; r <= 6; r++) {
    await send({ t: 'next', round: r, phase: 1 }); await send({ t: 'next', round: r, phase: 2 });
    if (r < 6) for (const id of ids) await send({ t: 'pass', round: r, id });
    await send({ t: 'next', round: r, phase: 3 });
    if (r < 6) await send({ t: 'next', round: r, phase: 4 });
  }
  for (const [i, p] of players.entries()) for (const [key, value] of Object.entries(p.s || {}))
    await send({ t: 'score', id: ids[i], key, value: key === 'r' ? value : String(value) });
  return { code, ids, send, ws, get S() { return box.S; } };
}
