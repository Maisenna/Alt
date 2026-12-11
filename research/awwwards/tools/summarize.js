// summarize.js <dir>  -> prints compact text summary; expects raw.json and ydif.txt (t ydif yavg per line)
const fs=require('fs');const d=process.argv[2];const R=JSON.parse(fs.readFileSync(d+'/raw.json'));
const kb=b=>b>1e6?(b/1e6).toFixed(1)+'MB':Math.round(b/1e3)+'KB';const top=(o,n)=>Object.entries(o||{}).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>k+(v>1?'×'+v:'')).join('; ');
const P=Object.fromEntries((R.phases||[]).map(([n,t])=>[n,t]));const off=P.page||0;
let V=[];try{V=fs.readFileSync(d+'/ydif.txt','utf8').trim().split('\n').map(l=>l.split(' ').map(Number)).filter(a=>a.length>=3&&!isNaN(a[0]))}catch(e){}
const seg=(a,b)=>V.filter(([t])=>t+off>=a&&t+off<b);
let intro='n/a';if(V.length){const y0=V[0][2];const first=V.find(([t,,y])=>Math.abs(y-y0)>3);const w=seg(P.page||0,P['wheel-test']||12);let last=null;for(const [t,yd] of w)if(yd>0.6)last=t;
 const e=w.length?(w.reduce((s,v)=>s+v[1],0)/w.length).toFixed(2):'?';intro=`first visual change ${first?(first[0]).toFixed(1)+'s':'?'}, motion until ${last!=null?last.toFixed(1)+'s':'none'} (load event ${(P.loaded-off).toFixed(1)}s), mean energy ${e}`}
let scrollE='';const sw=seg(P.scroll||0,P.hover||0);if(sw.length)scrollE=` energy ${(sw.reduce((s,v)=>s+v[1],0)/sw.length).toFixed(2)}`;
let trans='';if(R.transition&&!R.transition.none){const tw=seg(P.transition,P.end);let last=null;for(const [t,yd] of tw)if(yd>0.6)last=t;trans=`${R.transition.href} spa=${R.transition.spa} urlΔ=${R.transition.urlChangeMs}ms motion-settle≈${last!=null?(last+off-P.transition).toFixed(1)+'s':'?'}`}else trans='no internal link found';
let wheel='';if(R.wheel&&R.wheel.length){const useY=R.wheel[R.wheel.length-1][1]>5;const idx=useY?1:2;const fin=R.wheel[R.wheel.length-1][idx];if(fin>20){const st=R.wheel.find(v=>v[idx]>2);const t50=R.wheel.find(v=>v[idx]>=0.5*fin),t90=R.wheel.find(v=>v[idx]>=0.9*fin);const s0=st?st[0]:0;
 const fr=R.wheel.length/((R.wheel[R.wheel.length-1][0])/1000);wheel=`400px tick → ${fin}px via ${useY?'scrollY':'transform'}; start ${s0}ms, 50% +${t50?t50[0]-s0:'?'}ms, 90% +${t90?t90[0]-s0:'?'}ms (${fr.toFixed(0)}fps sampled)`}else wheel='no movement from wheel (scroll-jacked/blocked?)'}
const B=R.bundle||{};const S=R.st||{};const sc=R.scroll||{};const g=R.gsap2||R.gsap;const v=R.vitals||{};const m=R.mobile||{};
const L=[];
L.push(`## ${R.slug} ${R.url}`);
L.push(`perf: load ${(R.loadMs/1000).toFixed(1)}s LCP ${v.lcp}ms CLS ${v.cls} longtasks ${v.longTaskMs}ms | req ${B.req} JS ${kb(B.bytes.script)} CSS ${kb(B.bytes.stylesheet)} img ${kb(B.bytes.image)} media ${kb(B.bytes.media)} font ${kb(B.bytes.font)}`);
L.push(`libs: ${Object.keys(B.libs||{}).join(',')} | globals: ${(S.globals||[]).join(',')} | canvas>30%vp:${S.bigCanvas} video:${S.videos} docH:${S.docH} sticky:${S.sticky} cursorNone:${S.cursorNone}`);
L.push(`h1text: ${S.h1text||S.title} | type: ${(S.fam||[]).join(', ')} | h1 ${S.h1} | h2 ${S.h2} | p ${S.p} | nav ${S.nav} | btn ${S.btn}`);
L.push(`sizes(px:chars): ${(S.sizes||[]).join(' ')}`);
L.push(`palette: ${(S.pal||[]).join(' ')}`);
L.push(`intro: ${intro}`);
if(g)L.push(`gsap ${g.v}: ${g.n} tweens; ${g.top.map(([k,n])=>k+(n>1?'×'+n:'')).join('; ').slice(0,330)}${g.st?` | ST n=${g.st.n} pins=${g.st.pins} scrub=${g.st.scrub} ${g.st.ranges.join(' ').slice(0,120)}`:''}`);
L.push(`waapi@1s: ${top(R.anim1,3).slice(0,150)} | @6s: ${top(R.anim6,3).slice(0,150)} | scroll: ${top(R.anim_scroll,3).slice(0,150)}`);
L.push(`bundle eases: ${top(B.ease,7)} | bezier: ${top(B.bez,5)} | css dur ms: ${top(B.dur,8)} | smooth: ${top(B.lerp,3)} | custom: ${(B.custom||[]).slice(0,2).join(' ').slice(0,120)}`);
L.push(`wheel: ${wheel}`);
L.push(`scroll: ${sc.steps} steps travel ${sc.travel}px native=${sc.native} tracked ${sc.tracked} | parallax ${JSON.stringify(sc.parallax)} pinned ${sc.pinned} horiz ${sc.horizontal} | fadeReveals ${sc.fadeReveals} dist~${sc.revealDistMed}px start@${sc.revealStartPctMed}%vh | scaleAnim ${sc.scaleAnimated} clip ${sc.clipPath}${scrollE}`);
L.push(`links transition: ${(R.linkTransitions||[]).map(([k,n])=>k+'×'+n).join(' | ').slice(0,170)}`);
const ha={};for(const h of R.hoverAnims||[])for(const [k,n] of Object.entries(h))ha[k]=(ha[k]||0)+n;L.push(`hover anims: ${top(ha,5)} | cursor: ${JSON.stringify(R.cursor)}`);
L.push(`keyboard(12 tabs): ${R.keyboard}`);
L.push(`transition: ${trans}`);
L.push(`reduced-motion: waapi ${R.reduced?R.reduced.waapi:'?'} vs ${Object.values(R.anim6||{}).reduce((a,b)=>a+b,0)} normal; gsap ${R.reduced?R.reduced.gsapTweens:'?'} vs ${g?g.n:'-'}; rm-rules in code ${B.rm}`);
L.push(`mobile(iPhone13): load ${(m.loadMs/1000).toFixed(1)}s LCP ${m.lcp} CLS ${m.cls} overflowX ${m.overflowX} small<12px ${m.smallText} tinyTaps ${m.tinyTaps} canvas ${m.canvas} docH ${m.docH}`);
L.push(`a11y: lowContrastText ${S.contrastLow} lang=${S.lang} imgs ${S.imgs} noAlt ${S.imgsNoAlt}${R.err.length?' | err: '+R.err.join('; ').slice(0,200):''}`);
console.log(L.join('\n').replace(/cubic-bezier/g,'cb').replace(/CSSTransition/g,'CSST').replace(/CSSAnimation/g,'CSSA'));
