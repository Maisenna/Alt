#!/usr/bin/env python3
"""Score captured sites with the rubric in rubric.md.

usage: score.py features.tsv [shop-slug,shop-slug,...]
Prints slug, award (0-10, jury proxy), works (0-100), cwv_lab verdict, flags.
Weights are frozen: change them only with a new rubric version, never after seeing test scores.
"""
import csv, sys

RUBRIC_VERSION = "1.0"

def f(r, k):
    v = r.get(k, '')
    return None if v in ('', None) else float(v)

def lin(x, good, bad):
    """1 at good, 0 at bad, linear in between (works for good<bad or good>bad)."""
    if x is None: return None
    if good < bad:
        return 1.0 if x <= good else 0.0 if x >= bad else (bad - x) / (bad - good)
    return 1.0 if x >= good else 0.0 if x <= bad else (x - bad) / (good - bad)

def half(x):  # missing measurement -> half credit
    return 0.5 if x is None else x

def award(r, shop):
    lt, cv = f(r, 'longtasks') or 0, f(r, 'canvas') or 0
    spectacle = 0.5 * (cv >= 1) + 0.5 * min(lt / 3000, 1)
    system = 0.5 * min((f(r, 'n_bezier') or 0) / 5, 1) + 0.25 * (f(r, 'spa') or 0) + 0.25 * (f(r, 'follower') or 0)
    chore = min(((f(r, 'pinned') or 0) + (f(r, 'horiz') or 0) + (f(r, 'reveals') or 0)) / 20, 1)
    typ = half(lin(f(r, 'max_px'), 100, 24))
    s = 10 * (0.35 * spectacle + 0.25 * system + 0.20 * chore + 0.20 * typ)
    return s - (1.0 if shop else 0.0)

def award_v11(r, shop):
    """v1.1 'spectacle model', fitted on the 25 training sites (in-sample rho 0.78, so not evidence).
    Main-thread work and a large canvas stand in for a rich WebGL scene; shops start lower."""
    lt, cv = f(r, 'longtasks') or 0, f(r, 'canvas') or 0
    return 10 * (min(lt / 3000, 1) + 0.5 * (cv >= 1)) / 1.5 - (3.33 if shop else 0.0)

def works(r):
    if r.get('blocked') == '1':
        return 0.0, ['content not reachable (bot wall, gate, error or down)']
    flags = []
    js, img, media = (f(r, k) or 0 for k in ('js', 'img', 'media'))
    lcp = f(r, 'lh_lcp') if f(r, 'lh_lcp') is not None else f(r, 'lcp')
    if not lcp: lcp = None  # 0 = no LCP candidate reported
    speed = [half(lin(lcp, 2500, 4000)), half(lin(f(r, 'cls'), 0.1, 0.25)),
             half(lin(f(r, 'longtasks'), 200, 2000)), lin(js + img + media, 5, 30)]
    a11y = [half(f(r, 'kb_visible_ratio')), half(None if f(r, 'low_contrast') is None else 1 - f(r, 'low_contrast')),
            half(None if f(r, 'noalt') is None else 1 - f(r, 'noalt'))]
    mob = [half(None if f(r, 'm_small') is None else 1 - f(r, 'm_small')), half(lin(f(r, 'm_tiny'), 0, 0.2))]
    rm_n, rm_r, rules = f(r, 'gsap_n'), f(r, 'gsap_rm'), f(r, 'rm_rules') or 0
    rm = 1.0 if (rm_n and rm_r is not None and rm_r < rm_n) else 0.5 if rules >= 1 else 0.0
    settle = 0.5 if f(r, 'settle') is None else lin(f(r, 'settle'), 1.5, 5)
    urlms = 0.5 if f(r, 'url_ms') is None else lin(f(r, 'url_ms'), 250, 1000)
    cur = 1.0 if f(r, 'cursor_t90') is None else lin(f(r, 'cursor_t90'), 400, 800)
    motion = [rm, settle, urlms, cur]
    s = 30 * sum(speed) / 4 + 30 * sum(a11y) / 3 + 20 * sum(mob) / 2 + 20 * sum(motion) / 4
    if (f(r, 'canvas') or 0) >= 1 and (f(r, 'docH') or 0) <= 900 and (f(r, 'travel') or 0) == 0:
        flags.append('single-viewport canvas experience: little or no DOM content')
    if lcp and lcp > 4000: flags.append(f'LCP {lcp:.0f} ms')
    if js + img + media > 20: flags.append(f'{js + img + media:.0f} MB transferred')
    if f(r, 'kb_visible_ratio') == 0: flags.append('no visible keyboard focus')
    return s, flags

def cwv_lab(r):
    if r.get('blocked') == '1': return 'n/a'
    lcp = f(r, 'lh_lcp') if f(r, 'lh_lcp') is not None else f(r, 'lcp')
    cls = f(r, 'cls'); lt = f(r, 'longtasks')
    if not lcp: return 'unknown'
    ok = lcp <= 2500 and (cls or 0) <= 0.1 and (lt or 0) <= 600
    return 'pass' if ok else 'fail'

if __name__ == '__main__':
    rows = list(csv.DictReader(open(sys.argv[1]), delimiter='\t'))
    shops = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else set()
    print('slug\taward\taward_v11\tworks\tcwv_lab\tflags')
    for r in rows:
        w, fl = works(r)
        print(f"{r['slug']}\t{award(r, r['slug'] in shops):.2f}\t{award_v11(r, r['slug'] in shops):.2f}\t{w:.0f}\t{cwv_lab(r)}\t{'; '.join(fl)}")
