# Debug only: prints the shortest retainer path from a GC root to each detached DOM node.
import json, sys, collections
snap = json.load(open(sys.argv[1]))
meta = snap['snapshot']['meta']; nf = meta['node_fields']; ef = meta['edge_fields']
N = len(nf); E = len(ef); nodes = snap['nodes']; edges = snap['edges']; s = snap['strings']
nt = meta['node_types'][0]; et = meta['edge_types'][0]
count = len(nodes) // N
idet = nf.index('detachedness')
rev = collections.defaultdict(list)
ei = 0
for n in range(count):
    for _ in range(nodes[n * N + 4]):
        t = et[edges[ei]]; nm = edges[ei + 1]; to = edges[ei + 2] // N
        if t != 'weak' and 'FrozenArray' not in s[nodes[n * N + 1]]:
            rev[to].append((n, s[nm] if t not in ('element', 'hidden') else str(nm)))
        ei += E
def name(n): return s[nodes[n * N + 1]]
def typ(n): return nt[nodes[n * N]]
targets = [n for n in range(count) if nodes[n * N + idet] == 2 and name(n).startswith('<')]
print('detached DOM nodes:', len(targets))
groups = collections.Counter(); examples = {}
for t in targets:
    seen = {t}; q = collections.deque([(t, [])]); res = None
    while q and res is None:
        n, path = q.popleft()
        for src, label in rev[n]:
            if src in seen: continue
            seen.add(src)
            p = path + [f"{name(src)[:70]}  --{label}-->"]
            if typ(src) == 'synthetic': res = p; break
            q.append((src, p))
    sig = ' | '.join(x for x in (res or ['NO ROOT']) if not x.startswith(('<', 'system / Context')))
    groups[sig[:900]] += 1
    examples.setdefault(sig[:900], (name(t)[:90], res))
for sig, c in groups.most_common(6):
    ex, res = examples[sig]
    print(f'\n=== {c} nodes, e.g. {ex}')
    for step in (res or [])[:45]: print('   ', step)
