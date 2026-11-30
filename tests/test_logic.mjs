// Rules logic, no browser: node tests/test_logic.mjs
import assert from 'node:assert/strict';
import { initialState, reduce, results, rankTile, researchPts, neutralOf, finalKeys, turnOrder, gameRecord } from '../public/logic.js';

let S = initialState();
const go = a => { const n = reduce(S, a); assert.ok(n, 'rejected: ' + JSON.stringify(a)); S = n; return S; };
const no = a => assert.equal(reduce(S, a), null, 'should reject: ' + JSON.stringify(a));

// tiles: 18/12/6/0, ties share, zero scores nothing
assert.deepEqual(rankTile([{ id: 'a', count: 5 }, { id: 'b', count: 5 }, { id: 'c', count: 2 }]), { a: { rank: 1, pts: 15 }, b: { rank: 1, pts: 15 }, c: { rank: 3, pts: 6 } });
assert.deepEqual(rankTile([{ id: 'a', count: 5 }, { id: 'b', count: 3 }, { id: 'c', count: 3 }, { id: 'd', count: 1 }]).b, { rank: 2, pts: 9 });
assert.equal(rankTile([{ id: 'a', count: 4 }, { id: 'b', count: 0 }, { id: 'c', count: 0 }]).b.pts, 0);
assert.equal(rankTile([{ id: 'a', count: 3 }, { id: 'b', count: 3 }, { id: 'c', count: 3 }, { id: 'd', count: 3 }]).a.pts, 9);
assert.equal(researchPts([5, 4, 3, 2, 1, 0]), 12 + 8 + 4);
assert.equal(neutralOf('planetTypes', false), 5);
assert.equal(neutralOf('planetTypes', true), 6);
assert.equal(neutralOf('satellites', true), 8);
assert.deepEqual(finalKeys(false).length, 6);
assert.deepEqual(finalKeys(true).length, 9);

// setup
no({ t: 'setN', n: 1 });
go({ t: 'setN', n: 2 });
go({ t: 'player', i: 0, color: 'proto' });
go({ t: 'player', i: 0, fac: 'giants' });
no({ t: 'player', i: 0, fac: 'terrans' });          // not this colour's faction
no({ t: 'player', i: 1, color: 'proto' });           // taken
go({ t: 'final', slot: 0, k: 'asteroids' });
go({ t: 'final', slot: 1, k: 'satellites' });
no({ t: 'final', slot: 1, k: 'asteroids' });         // same tile twice
go({ t: 'opt', key: 'lf', on: false });              // expansion colours and tiles leave with the expansion
assert.ok(!['proto', 'asteroid'].includes(S.players[0].id));
assert.equal(S.players[0].fac, '');
assert.deepEqual(S.finals, [null, 'satellites']);
go({ t: 'opt', key: 'lf', on: true });
go({ t: 'final', slot: 0, k: 'planetTypes' });
go({ t: 'player', i: 0, name: 'Ann' });
go({ t: 'player', i: 1, name: 'Bo' });
const [a, b] = S.players.slice(0, 2).map(p => p.id);
go({ t: 'first', id: b });
go({ t: 'begin' });
assert.deepEqual(turnOrder(S), [b, a]);

// a round: passes are needed in the action phase; the first to pass starts next round
go({ t: 'next', round: 1, phase: 1 });
go({ t: 'next', round: 1, phase: 2 });
no({ t: 'next', round: 1, phase: 3 });
go({ t: 'pass', round: 1, id: a });
no({ t: 'pass', round: 1, id: a });
go({ t: 'pass', round: 1, id: b });
go({ t: 'next', round: 1, phase: 3 });
go({ t: 'next', round: 1, phase: 4 });
assert.equal(S.round, 2);
assert.deepEqual(turnOrder(S), [a, b]);
go({ t: 'undo' });
assert.equal(S.round, 1); assert.equal(S.phase, 4);
go({ t: 'next', round: 1, phase: 4 });
for (let r = 2; r <= 6; r++) {
  go({ t: 'next', round: r, phase: 1 }); go({ t: 'next', round: r, phase: 2 });
  if (r < 6) { go({ t: 'pass', round: r, id: b }); go({ t: 'pass', round: r, id: a }); }
  go({ t: 'next', round: r, phase: 3 });
  if (r < 6) go({ t: 'next', round: r, phase: 4 });
}
assert.equal(S.stage, 'over');

// scoring, 2 players: neutral 6 on planet types (expansion tile), 8 on satellites
go({ t: 'score', id: a, key: 'vp', value: '120' });
go({ t: 'score', id: a, key: 't0', value: '6' });     // ties neutral at 6: (18+12)/2
go({ t: 'score', id: a, key: 't1', value: '9' });     // first: 18
go({ t: 'score', id: a, key: 'r', value: [5, 3, 0, 0, 2, 4] });
go({ t: 'score', id: a, key: 'cr', value: '10' });
go({ t: 'score', id: a, key: 'ore', value: '4' });
go({ t: 'score', id: a, key: 'kn', value: '3' });
no({ t: 'score', id: a, key: 'r', value: [6, 0, 0, 0, 0, 0] });
go({ t: 'score', id: b, key: 'vp', value: '140' });
go({ t: 'score', id: b, key: 't0', value: '0' });     // zero scores nothing
go({ t: 'score', id: b, key: 't1', value: '8' });     // ties neutral at 8 for second: (12+6)/2
let R = results(S);
const ra = R.rows.find(r => r.id === a), rb = R.rows.find(r => r.id === b);
assert.deepEqual(ra.fin, [15, 18]);
assert.deepEqual(rb.fin, [0, 9]);
assert.equal(ra.research, 12 + 4 + 8);
assert.equal(ra.res, 5);
assert.equal(ra.total, 120 + 33 + 24 + 5);
assert.equal(rb.total, 149);
assert.equal(R.rows[0].id, a);
const rec = gameRecord(S);
assert.equal(rec.players.length, 2); assert.equal(rec.lf, true);

// changing a final tile clears its counts; invalid numbers block the results
go({ t: 'final', slot: 1, k: 'gaia' });
assert.equal(S.score[a].t1, undefined);
go({ t: 'score', id: a, key: 'vp', value: 'x' });
assert.equal(results(S).error, 'num');
console.log('test_logic: all passed');
