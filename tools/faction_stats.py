"""Faction strength from finished online games on boardgamers.space (BGS), for public/faction-stats.json.

Usage:
  python3 tools/faction_stats.py fetch games.jsonl [max_games]   # download finished games (public API, 100 per page; it stops at about 10,000)
  python3 tools/faction_stats.py stats games.jsonl public/faction-stats.json

Which games count: not cancelled; reached round 6; nobody dropped or quit; standard factions (no "more-balanced"
variant, no faction auction or bidding); 2–4 players; every score at least 60 (leaves out abandoned games).
Lost Fleet and base games are counted apart. For each faction and player count:
  win  = share of its games it won (ties: a tied first place counts as a shared win, 1 / number tied)
  idx  = win ÷ (1 / players) × 100 — 100 is an average faction; 150 wins half again as often as average
  avg  = average final score
idx over all player counts weights each game by 1 / expected win rate, so 2- and 4-player games count alike.
"""
import json, sys, time, urllib.request
from collections import defaultdict


def fetch(path, max_games=None):
    out, skip, n = open(path, 'w'), 0, 0
    while max_games is None or n < max_games:
        url = f'https://boardgamers.space/api/game/status/ended?boardgame=gaia-project&count=100&skip={skip}'
        for _ in range(5):
            try:
                req = urllib.request.Request(url, headers={'User-Agent': 'boardgame-stats-script'})
                data = json.load(urllib.request.urlopen(req, timeout=60)); break
            except Exception as e:
                print('retry', skip, e, flush=True); time.sleep(5)
        else:
            break
        if not data:
            break
        for g in data:
            out.write(json.dumps({
                'id': g.get('_id'), 'ended': g.get('endedAt') or g.get('lastMove'), 'cancelled': g.get('cancelled'),
                'round': (g.get('data') or {}).get('round'), 'exp': (g.get('game') or {}).get('expansions'),
                'opts': (g.get('game') or {}).get('options'), 'n': ((g.get('options') or {}).get('setup') or {}).get('nbPlayers'),
                'players': [{k: p.get(k) for k in ('faction', 'score', 'ranking', 'dropped', 'quit', 'elo')} for p in g.get('players', [])]}) + '\n')
            n += 1
        skip += 100
        time.sleep(0.4)
    print('fetched', n)


def counted(g):
    o = g.get('opts') or {}
    ps = g.get('players') or []
    return (not g.get('cancelled') and g.get('round') == 6 and 2 <= len(ps) <= 4 and len(ps) == (g.get('n') or len(ps))
            and o.get('factionVariant', 'standard') == 'standard' and o.get('auction', '$none') in ('$none', None)
            and all(p.get('faction') and isinstance(p.get('score'), (int, float)) and p['score'] >= 60 and p.get('ranking')
                    and not p.get('dropped') and not p.get('quit') for p in ps))


def stats(src, dst):
    games = [json.loads(l) for l in open(src)]
    use = [g for g in games if counted(g)]
    out = {'source': 'boardgamers.space', 'fetched': time.strftime('%Y-%m-%d'), 'games': {}, 'span': {}, 'factions': {}}
    for lf in (False, True):
        key = 'lf' if lf else 'base'
        part = [g for g in use if ('lost-fleet' in (g.get('exp') or [])) == lf]
        out['games'][key] = len(part)
        if part:
            out['span'][key] = [min(g['ended'] for g in part)[:10], max(g['ended'] for g in part)[:10]]
        acc = defaultdict(lambda: defaultdict(lambda: {'g': 0, 'w': 0.0, 's': 0}))
        for g in part:
            n = len(g['players'])
            firsts = [p for p in g['players'] if p['ranking'] == 1]
            for p in g['players']:
                for slot in (str(n), 'all'):
                    a = acc[p['faction']][slot]
                    a['g'] += 1; a['s'] += p['score']
                    a['w'] += (1 / len(firsts) if p['ranking'] == 1 else 0) * (n if slot == 'all' else 1)   # 'all': win ÷ expected
        for f, slots in acc.items():
            row = {}
            for slot, a in slots.items():
                if slot == 'all':
                    row['all'] = {'games': a['g'], 'idx': round(a['w'] / a['g'] * 100), 'avg': round(a['s'] / a['g'])}
                else:
                    win = a['w'] / a['g']
                    row[slot] = {'games': a['g'], 'win': round(win * 100, 1), 'idx': round(win * int(slot) * 100), 'avg': round(a['s'] / a['g'])}
            out['factions'].setdefault(f, {})[key] = row
    json.dump(out, open(dst, 'w'), ensure_ascii=False, indent=1)
    print(json.dumps(out['games']), json.dumps(out['span']))
    for key in ('base', 'lf'):
        rows = sorted(((f, d[key]['all']) for f, d in out['factions'].items() if key in d), key=lambda x: -x[1]['idx'])
        print(key, ' '.join(f"{f}:{r['idx']}({r['games']})" for f, r in rows))


if __name__ == '__main__':
    if sys.argv[1] == 'fetch':
        fetch(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else None)
    else:
        stats(sys.argv[2], sys.argv[3])
