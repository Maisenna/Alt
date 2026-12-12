#!/usr/bin/env python3
"""spearman.py scores.tsv meta.tsv [column]  -> Spearman rho of rubric 'award' vs jury column, valid rows only."""
import csv, sys
def rank(v):
    s = sorted(range(len(v)), key=lambda i: v[i]); r = [0.0] * len(v); i = 0
    while i < len(s):
        j = i
        while j + 1 < len(s) and v[s[j + 1]] == v[s[i]]: j += 1
        for k in range(i, j + 1): r[s[k]] = (i + j) / 2
        i = j + 1
    return r
def rho(a, b):
    ra, rb = rank(a), rank(b); n = len(a); ma, mb = sum(ra) / n, sum(rb) / n
    num = sum((x - ma) * (y - mb) for x, y in zip(ra, rb))
    den = (sum((x - ma) ** 2 for x in ra) * sum((y - mb) ** 2 for y in rb)) ** .5
    return num / den
if __name__ == '__main__':
    S = {r['slug']: r for r in csv.DictReader(open(sys.argv[1]), delimiter='\t')}
    M = {r['slug']: r for r in csv.DictReader(open(sys.argv[2]), delimiter='\t')}
    col = sys.argv[3] if len(sys.argv) > 3 else 'overall'
    sc = sys.argv[4] if len(sys.argv) > 4 else 'award'
    keys = [k for k in S if k in M and 'not reachable' not in S[k]['flags']]
    a = [float(S[k][sc]) for k in keys]; b = [float(M[k][col]) for k in keys]
    print(f"n={len(keys)} rho({sc},{col})={rho(a, b):+.3f}")
    import random; random.seed(0); n = 0
    for _ in range(10000):
        c = b[:]; random.shuffle(c); n += abs(rho(a, c)) >= abs(rho(a, b))
    print(f"permutation p={n/10000:.4f}")
