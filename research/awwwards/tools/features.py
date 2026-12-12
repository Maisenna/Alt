#!/usr/bin/env python3
"""Parse capture summaries (data/summaries/*.txt) into a feature table (TSV on stdout)."""
import re, sys, glob, os

def num(rx, s, default=None, f=float):
    m = re.search(rx, s)
    return f(m.group(1)) if m else default

def size_mb(tok, s):
    m = re.search(tok + r' ([\d.]+)(KB|MB)', s)
    if not m: return None
    v = float(m.group(1)); return v / 1024 if m.group(2) == 'KB' else v

def ratio(rx, s):
    m = re.search(rx, s)
    if not m: return None
    a, b = int(m.group(1)), int(m.group(2))
    return a / b if b else None

def parse(path):
    t = open(path).read()
    slug = os.path.basename(path)[:-4]
    perf = t.split('\n')[1]
    mob = next((l for l in t.split('\n') if l.startswith('mobile(')), '')
    kb = re.search(r'keyboard\(12 tabs\): (.*)', t)
    kb_tokens = kb.group(1).split()[:12] if kb else []
    focusable = [k for k in kb_tokens if k != 'body' and not k.startswith('(')]
    visible = [k for k in focusable if k.endswith('+')]
    lh = re.search(r'lighthouse\(mobile lab\): perf (\d+) a11y (\d+) bp (\d+) seo (\d+) \| FCP (\d+) LCP (\d+) TBT (\d+) CLS ([\d.]+)', t)
    beziers = re.search(r'\| bezier: ([^|]*)', t)
    bz = [b.strip() for b in beziers.group(1).split(';') if b.strip()] if beziers else []
    eases = re.search(r'bundle eases: ([^|]*)', t)
    ez = [e.strip() for e in eases.group(1).split(';') if e.strip()] if eases else []
    blocked = bool(re.search(r'h1text: (Security check|YOUR BROWSER IS NOT SUPPORTED|Unauthorized|nvg8\.io)', t))
    sz = re.search(r'sizes\(px:chars\): (.*)', t)
    sizes = [(float(a), int(b)) for a, b in re.findall(r'([\d.]+):(\d+)', sz.group(1))] if sz else []
    display = [px for px, n in sizes if n >= 10]
    cur = re.search(r'"t50":(\d+),"t90":(\d+)', t)
    return dict(
        slug=slug, blocked=int(blocked),
        lcp=num(r'LCP (\d+)ms', perf), cls=num(r'CLS ([\d.]+)', perf), longtasks=num(r'longtasks (\d+)ms', perf),
        req=num(r'req (\d+)', perf), js=size_mb('JS', perf), img=size_mb('img', perf), media=size_mb('media', perf),
        canvas=num(r'canvas>30%vp:(\d+)', t), video=num(r'video:(\d+)', t), docH=num(r'docH:(\d+)', t),
        intro_end=num(r'motion until ([\d.]+)s', t), first_change=num(r'first visual change ([\d.]+)s', t),
        pinned=num(r'pinned (\d+)', t), horiz=num(r'horiz (\d+)', t), reveals=num(r'fadeReveals (\d+)', t),
        reveal_dist=num(r'dist~(\d+)px', t), reveal_start=num(r'start@(\d+)%vh', t),
        travel=num(r'travel (\d+)px', t),
        cursor_t50=int(cur.group(1)) if cur else None, cursor_t90=int(cur.group(2)) if cur else None,
        url_ms=num(r'urlΔ=(\d+)ms', t), settle=num(r'motion-settle≈([\d.]+)s', t),
        rm_rules=num(r'rm-rules in code (\d+)', t),
        gsap_rm=num(r'gsap (\d+) vs \d+', t), gsap_n=num(r'gsap \d+ vs (\d+)', t),
        kb_focusable=len(focusable), kb_visible=len(visible),
        kb_visible_ratio=(len(visible) / len(focusable)) if focusable else None,
        low_contrast=ratio(r'lowContrastText (\d+)/(\d+)', t), no_alt=ratio(r'imgs (\d+) noAlt (\d+)', t) and None,
        imgs=num(r'imgs (\d+)', t), noalt_n=num(r'noAlt (\d+)', t),
        m_lcp=num(r'LCP (\d+)', mob), m_cls=num(r'CLS ([\d.]+)', mob),
        m_small=ratio(r'small<12px (\d+)/(\d+)', mob), m_tiny=ratio(r'tinyTaps (\d+)/(\d+)', mob),
        max_px=max(display) if display else None, follower=int('"followers":1' in t),
        spa=int('spa=true' in t), cursor_none=int('cursorNone:true' in t),
        n_bezier=len(bz), top_bezier=bz[0].split('×')[0] if bz else '', top_bezier_n=int(bz[0].split('×')[1]) if bz and '×' in bz[0] else (1 if bz else 0),
        top_ease=ez[0].split('×')[0] if ez else '', top_ease_n=int(ez[0].split('×')[1]) if ez and '×' in ez[0] else (1 if ez else 0),
        lh_perf=int(lh.group(1)) if lh else None, lh_a11y=int(lh.group(2)) if lh else None,
        lh_lcp=int(lh.group(6)) if lh else None, lh_tbt=int(lh.group(7)) if lh else None,
    )

if __name__ == '__main__':
    d = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../data/summaries')
    rows = [parse(p) for p in sorted(glob.glob(os.path.join(d, '*.txt')))]
    for r in rows:
        r['noalt'] = (r['noalt_n'] / r['imgs']) if r['imgs'] else None
        del r['no_alt']
    keys = list(rows[0].keys())
    print('\t'.join(keys))
    for r in rows:
        print('\t'.join('' if r[k] is None else (f'{r[k]:.3f}' if isinstance(r[k], float) else str(r[k])) for k in keys))
