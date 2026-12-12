// rebuild.js OUTDIR — rebuild 3 signature motions from the values in patterns.md and diff them
// against the live sites, frame by frame.
// For each case: record the live element's state (rect + opacity) on every animation frame after a
// trigger, rebuild the motion on a blank page from the documented values only, then compare:
//   timing: the frame at which each trajectory crosses 10/50/90 % of its travel (pass: |Δ| <= 1 frame)
//   SSIM: frames rendered at 60 fps from both trajectories with the element's own snapshot (pass: >= 0.9)
const {chromium} = require('playwright'); const fs = require('fs');
const OUT = process.argv[2] || '/vercel/w/out/rebuild'; fs.mkdirSync(OUT, {recursive: true});
const FR = 1000 / 60;

// Rebuild specs: ONLY values written in patterns.md / teardowns.
const SPECS = {
  outfit: {url: 'https://outfit.hellohello.is/', css: 'opacity 2000ms cubic-bezier(0.19, 1, 0.22, 1) 500ms, transform 2000ms cubic-bezier(0.19, 1, 0.22, 1) 500ms'},
  renaissance: {url: 'https://www.shopify.com/editions/winter2026', css: 'transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)'},
  oddritual: {url: 'https://oddritualgolf.com/', tween: {ms: 500, ease: 'power3.out'}},
};

// local testing: RB_ONLY=name RB_URL=file:///... overrides one case
if (process.env.RB_ONLY) { for (const k of Object.keys(SPECS)) if (k !== process.env.RB_ONLY) delete SPECS[k]; if (process.env.RB_URL) SPECS[process.env.RB_ONLY].url = process.env.RB_URL; }

const SAMPLE = `window.__samp=(el,ms,tag)=>new Promise(res=>{const out=[];const t0=performance.now();
 function f(){const r=el.getBoundingClientRect();out.push([performance.now(),r.x,r.y,r.width,r.height,parseFloat(getComputedStyle(el).opacity)]);
 if(performance.now()-t0<ms)requestAnimationFrame(f);else res(out)}requestAnimationFrame(f)});`;

async function live(ctx, name) {
  const p = await ctx.newPage(); const S = SPECS[name]; const r = {name};
  if (name === 'outfit') {
    await p.addInitScript(() => {
      window.__traj = null; const t0 = performance.now();
      function poll() {
        if (performance.now() - t0 > 25000) return;
        const a = document.getAnimations().find(a => { const t = a.effect && a.effect.getTiming && a.effect.getTiming(); return t && t.duration === 2000 && a.effect.target && a.transitionProperty === 'transform' && a.startTime != null; });
        if (!a) return requestAnimationFrame(poll);
        const el = a.effect.target, tm = a.effect.getTiming(), st = a.startTime, out = [];
        const all = document.getAnimations().filter(b => b.effect && b.effect.target === el).map(b => ({p: b.transitionProperty, k: b.effect.getKeyframes(), t: b.effect.getTiming()}));
        const cs = getComputedStyle(el); const origin = cs.transformOrigin;
        (function s() {
          const now = document.timeline.currentTime, rc = el.getBoundingClientRect();
          out.push([now, rc.x, rc.y, rc.width, rc.height, parseFloat(getComputedStyle(el).opacity)]);
          if (now - st < tm.delay + tm.duration + 250) requestAnimationFrame(s);
          else { el.setAttribute('data-rb', '1'); window.__traj = {trigger: st, out, all, origin, tag: el.tagName + '.' + String(el.className).slice(0, 60)}; }
        })();
      }
      requestAnimationFrame(poll);
    });
    await p.goto(S.url, {timeout: 60000, waitUntil: 'commit'});
    await p.waitForFunction(() => window.__traj, null, {timeout: 40000});
    const t = await p.evaluate(() => window.__traj);
    Object.assign(r, {trigger: t.trigger, traj: t.out, info: {tag: t.tag, anims: t.all, origin: t.origin}});
    r.snap = (await (await p.$('[data-rb]')).screenshot({timeout: 10000})).toString('base64');
  }
  if (name === 'renaissance') {
    await p.goto(S.url, {timeout: 60000, waitUntil: 'domcontentloaded'}); await p.waitForTimeout(6000);
    const ok = await p.evaluate(() => {
      const els = [...document.querySelectorAll('a,button')].filter(e => { const c = getComputedStyle(e).transition; const b = e.getBoundingClientRect(); return /transform 0\.5s cubic-bezier\(0\.34, 1\.56, 0\.64, 1\)/.test(c) && b.width > 20 && b.height > 10; });
      if (!els.length) return false; els[0].setAttribute('data-rb', '1'); els[0].scrollIntoView({block: 'center'}); return true;
    });
    if (!ok) { r.err = 'no element with the documented transition'; await p.close(); return r; }
    await p.mouse.move(5, 5); await p.waitForTimeout(1500);
    const el = await p.$('[data-rb]'); r.snap = (await el.screenshot()).toString('base64');
    const pre = await p.evaluate(() => { const e = document.querySelector('[data-rb]'), c = getComputedStyle(e), b = e.getBoundingClientRect(); return {x: b.x, y: b.y, w: b.width, h: b.height, tf: c.transform, origin: c.transformOrigin}; });
    await p.evaluate(SAMPLE);
    await p.evaluate(() => { const e = document.querySelector('[data-rb]'); e.addEventListener('pointerenter', ev => { window.__trig = performance.now(); }, {once: true}); window.__pr = window.__samp(e, 1200); });
    await p.mouse.move(pre.x + pre.w / 2, pre.y + pre.h / 2);
    const traj = await p.evaluate(() => window.__pr); const trig = await p.evaluate(() => window.__trig);
    const post = await p.evaluate(() => getComputedStyle(document.querySelector('[data-rb]')).transform);
    Object.assign(r, {trigger: trig, traj, info: {pre, post}});
  }
  if (name === 'oddritual') {
    await p.goto(S.url, {timeout: 60000, waitUntil: 'domcontentloaded'}); await p.waitForTimeout(7000);
    await p.mouse.move(200, 300); await p.waitForTimeout(1500);
    await p.evaluate(() => {
      const c = [...document.querySelectorAll('body *')].filter(e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return (s.position === 'fixed' || s.position === 'absolute') && s.pointerEvents === 'none' && b.width > 4 && b.width < 160 && b.height < 160 && Math.hypot(b.x + b.width / 2 - 200, b.y + b.height / 2 - 300) < 120; });
      c.forEach((e, i) => e.setAttribute('data-cand', i)); window.__nc = c.length;
    });
    const nc = await p.evaluate(() => window.__nc); if (!nc) { r.err = 'no follower candidate'; await p.close(); return r; }
    await p.evaluate(SAMPLE);
    await p.evaluate(() => { window.__trig = null; addEventListener('mousemove', e => { window.__trig = e.timeStamp; }); window.__pr = Promise.all([...document.querySelectorAll('[data-cand]')].map(e => window.__samp(e, 1200))); });
    await p.waitForTimeout(50); await p.mouse.move(983, 300);
    const all = await p.evaluate(() => window.__pr); const trig = await p.evaluate(() => window.__trig);
    let best = 0, bi = -1; all.forEach((tr, i) => { const d = tr[tr.length - 1][1] - tr[0][1]; if (d > best) { best = d; bi = i; } });
    if (bi < 0) { r.err = 'follower did not move'; await p.close(); return r; }
    await p.evaluate(i => document.querySelector(`[data-cand="${i}"]`).setAttribute('data-rb', '1'), bi);
    r.snap = (await (await p.$('[data-rb]')).screenshot()).toString('base64');
    Object.assign(r, {trigger: trig, traj: all[bi], info: {candidates: nc, travel: best}});
  }
  await p.close(); return r;
}

async function rebuild(ctx, name, L) {
  const p = await ctx.newPage(); await p.setContent('<html><body style="margin:0;background:#fff"></body></html>');
  await p.evaluate(SAMPLE); const S = SPECS[name]; const s0 = L.traj[0], sN = L.traj[L.traj.length - 1];
  const res = await p.evaluate(async ({name, S, s0, sN, info, snap}) => {
    const d = document.createElement('div'); Object.assign(d.style, {position: 'fixed', left: '0px', top: '0px', backgroundImage: `url(data:image/png;base64,${snap})`, backgroundSize: '100% 100%'});
    document.body.appendChild(d); let trig;
    if (name === 'outfit') {
      // final layout box = last sampled rect (transform at rest); start state = keyframe 'from' of each transition
      Object.assign(d.style, {left: sN[1] + 'px', top: sN[2] + 'px', width: sN[3] + 'px', height: sN[4] + 'px', transformOrigin: info.origin});
      const kf = p => { const a = info.anims.find(a => a.p === p); return a ? a.k : null; };
      const tk = kf('transform'), ok = kf('opacity');
      if (tk) d.style.transform = tk[0].transform; if (ok) d.style.opacity = ok[0].opacity;
      d.getBoundingClientRect(); d.style.transition = S.css; trig = document.timeline.currentTime;
      if (tk) d.style.transform = tk[tk.length - 1].transform; if (ok) d.style.opacity = ok[ok.length - 1].opacity;
      await new Promise(r => requestAnimationFrame(r)); await new Promise(r => requestAnimationFrame(r));
      const an = d.getAnimations().find(a => a.transitionProperty === 'transform') || d.getAnimations()[0]; if (an && an.startTime != null) trig = an.startTime;
    }
    if (name === 'renaissance') {
      Object.assign(d.style, {left: info.pre.x + 'px', top: info.pre.y + 'px', width: info.pre.w + 'px', height: info.pre.h + 'px', transformOrigin: info.pre.origin, transform: info.pre.tf});
      d.getBoundingClientRect(); d.style.transition = S.css; trig = performance.now(); d.style.transform = info.post;
    }
    if (name === 'oddritual') {
      Object.assign(d.style, {left: s0[1] + 'px', top: s0[2] + 'px', width: s0[3] + 'px', height: s0[4] + 'px'});
      const dx = sN[1] - s0[1], dy = sN[2] - s0[2]; trig = performance.now();
      // the follower reacts on the next frame after the mousemove, then runs a 0.5 s power3.out tween
      const go = t0 => { const k = Math.min((performance.now() - t0) / S.tween.ms, 1), e = 1 - Math.pow(1 - k, 3); d.style.transform = `translate(${dx * e}px,${dy * e}px)`; if (k < 1) requestAnimationFrame(() => go(t0)); };
      requestAnimationFrame(() => go(performance.now()));
    }
    const traj = await window.__samp(d, name === 'outfit' ? 2800 : 1200);
    return {trig, traj};
  }, {name, S, s0, sN, info: L.info, snap: L.snap});
  // timeline.currentTime and performance.now share the same origin
  const out = {trigger: res.trig, traj: res.traj, page: p}; return out;
}

function progress(tr, trig) {
  const a = tr[0], z = tr[tr.length - 1];
  const v = s => [s[1], s[2], s[3], s[4], s[5] * 100];
  const A = v(a), Z = v(z), D = Z.map((x, i) => x - A[i]), L2 = D.reduce((s, x) => s + x * x, 0) || 1;
  return tr.map(s => { const V = v(s); return [s[0] - trig, V.reduce((acc, x, i) => acc + (x - A[i]) * D[i], 0) / L2]; });
}
function cross(pr, lv) { for (const [t, p] of pr) if (p >= lv) return t / FR; return null; }

async function ssim(page, L, R, snap) {
  return page.evaluate(async ({lt, rt, ltrig, rtrig, snap}) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + snap; await img.decode();
    const all = lt.concat(rt); let x0 = Math.min(...all.map(s => s[1])), y0 = Math.min(...all.map(s => s[2]));
    let x1 = Math.max(...all.map(s => s[1] + s[3])), y1 = Math.max(...all.map(s => s[2] + s[4]));
    const sc = Math.min(1, 480 / Math.max(x1 - x0, 1), 480 / Math.max(y1 - y0, 1));
    const W = Math.max(16, Math.ceil((x1 - x0) * sc)), H = Math.max(16, Math.ceil((y1 - y0) * sc));
    const at = (tr, trig, t) => { const T = t + trig; let i = tr.findIndex(s => s[0] >= T); if (i < 0) return tr[tr.length - 1]; if (i === 0) return tr[0];
      const a = tr[i - 1], b = tr[i], k = (T - a[0]) / ((b[0] - a[0]) || 1); return a.map((x, j) => x + (b[j] - x) * k); };
    const draw = s => { const c = new OffscreenCanvas(W, H), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = Math.max(0, Math.min(1, s[5]));
      g.drawImage(img, (s[1] - x0) * sc, (s[2] - y0) * sc, s[3] * sc, s[4] * sc); const d = g.getImageData(0, 0, W, H).data, y = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) y[i] = 0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]; return y; };
    const ss = (a, b) => { const C1 = 6.5025, C2 = 58.5225; let tot = 0, n = 0;
      for (let y = 0; y + 8 <= H; y += 4) for (let x = 0; x + 8 <= W; x += 4) { let ma = 0, mb = 0;
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { ma += a[(y + j) * W + x + i]; mb += b[(y + j) * W + x + i]; } ma /= 64; mb /= 64;
        let va = 0, vb = 0, cv = 0; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const p = a[(y + j) * W + x + i] - ma, q = b[(y + j) * W + x + i] - mb; va += p * p; vb += q * q; cv += p * q; }
        va /= 63; vb /= 63; cv /= 63; tot += ((2 * ma * mb + C1) * (2 * cv + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2)); n++; }
      return n ? tot / n : 1; };
    const end = Math.min(lt[lt.length - 1][0] - ltrig, rt[rt.length - 1][0] - rtrig); const vals = [];
    for (let t = 0; t <= end; t += 1000 / 60) vals.push(ss(draw(at(lt, ltrig, t)), draw(at(rt, rtrig, t))));
    return {frames: vals.length, mean: vals.reduce((a, b) => a + b, 0) / vals.length, min: Math.min(...vals), W, H};
  }, {lt: L.traj, rt: R.traj, ltrig: L.trigger, rtrig: R.trigger, snap});
}

(async () => {
  const b = await chromium.launch(); const summary = [];
  for (const name of Object.keys(SPECS)) {
    const ctx = await b.newContext({viewport: {width: 1440, height: 900}});
    try {
      const L = await live(ctx, name);
      if (L.err) { summary.push(`${name}: LIVE FAILED ${L.err}`); await ctx.close(); continue; }
      const R = await rebuild(ctx, name, L);
      const pl = progress(L.traj, L.trigger), pr = progress(R.traj, R.trigger);
      const c = [0.1, 0.5, 0.9].map(lv => [cross(pl, lv), cross(pr, lv)]);
      const dt = c.map(([a, b]) => (a == null || b == null) ? null : +(b - a).toFixed(2));
      const S = await ssim(R.page, L, R, L.snap);
      const timingPass = dt.every(x => x != null && Math.abs(x) <= 1), ssimPass = S.mean >= 0.9;
      const fr = x => x == null ? '-' : x.toFixed(1);
      summary.push(`${name}: live frames@10/50/90%=${c.map(x => fr(x[0])).join('/')} rebuild=${c.map(x => fr(x[1])).join('/')} Δ=${dt.join('/')} timing=${timingPass ? 'PASS' : 'FAIL'} | SSIM mean ${S.mean.toFixed(3)} min ${S.min.toFixed(3)} over ${S.frames}f ${S.W}x${S.H} ${ssimPass ? 'PASS' : 'FAIL'} | samples ${L.traj.length}/${R.traj.length}`);
      fs.writeFileSync(`${OUT}/${name}.json`, JSON.stringify({live: {trigger: L.trigger, traj: L.traj, info: L.info}, rebuild: {trigger: R.trigger, traj: R.traj}, crossings: c}));
    } catch (e) { summary.push(`${name}: ERROR ${String(e.message).slice(0, 160)}`); }
    await ctx.close();
  }
  fs.writeFileSync(`${OUT}/summary.txt`, summary.join('\n') + '\n'); console.log(summary.join('\n')); await b.close();
})();
