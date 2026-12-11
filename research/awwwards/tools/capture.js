// capture.js <url> <slug> <outdir>  -> writes raw.json, phases.json, video.webm
const {chromium,devices}=require('playwright');const fs=require('fs');const path=require('path');
const [URL0,slug,OD]=process.argv.slice(2);fs.mkdirSync(OD,{recursive:true});
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const R={slug,url:URL0,err:[]};const T0=Date.now();const phases=[];const save=()=>{try{R.bundle=H;R.phases=phases;fs.writeFileSync(path.join(OD,'raw.json'),JSON.stringify(R))}catch(e){}};const ph=n=>{phases.push([n,(Date.now()-T0)/1000]);console.log('phase',n,(Date.now()-T0)/1000);save()};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const withTO=(p,ms,lab)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout '+lab)),ms))]);
const INIT=`(()=>{window.__lcp=0;window.__cls=0;window.__lt=0;
try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true})}catch(e){}
try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch(e){}
try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lt+=Math.max(0,e.duration-50)}).observe({type:'longtask',buffered:true})}catch(e){}
})()`;
// ---- bundle text analysis
const H={ease:{},bez:{},dur:{},lerp:{},custom:[],libs:{},rm:0,bytes:{script:0,stylesheet:0,image:0,media:0,font:0,other:0},req:0};
const LIBS={gsap:/\bgsap\b|GreenSock/,scrolltrigger:/ScrollTrigger/,splittext:/SplitText|split-type|SplitType/,lenis:/\blenis\b|Lenis/,locomotive:/locomotive-scroll|LocomotiveScroll/,three:/WebGLRenderer|THREE\./,ogl:/\bOGL\b|ogl\/|new Renderer\(\{[^}]*dpr/,pixi:/PIXI\b|pixi\.js/,r3f:/@react-three|react-three-fiber/,barba:/@barba|barba\.init|\bbarba\b/,swup:/\bSwup\b|swup/,taxi:/@unseenco\/taxi|taxi\.js/,highway:/@dogstudio\/highway/,framer_motion:/framer-motion|motion\.div|useAnimation/,lottie:/lottie|bodymovin/,rive:/@rive-app|rive\.wasm/,theatre:/@theatre\/core/,howler:/howler|Howl\(/,webflow:/Webflow|webflow\.js/,shopify:/Shopify\b|cdn\.shopify/,next:/__NEXT_DATA__|next\/router|_next\//,nuxt:/__NUXT__|nuxt/,svelte:/svelte/,vue:/__vue|createApp\(|Vue\./,react:/react-dom|__REACT|createElement\(/,anime:/animejs|anime\.timeline/,matter:/matter-js|Matter\.Engine/,curtains:/curtainsjs|Curtains\(/,spline:/@splinetool/,motionone:/@motionone|\bmotion\/dom/};
function scanText(t,type){const cnt=(o,k)=>o[k]=(o[k]||0)+1;
 for(const m of t.matchAll(/\b(power[0-4]|expo|circ|sine|quad|cubic|quart|quint|back|elastic|bounce)\.(inOut|in|out)\b/g))cnt(H.ease,m[0]);
 for(const m of t.matchAll(/cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/g))cnt(H.bez,[1,2,3,4].map(i=>+(+m[i]).toFixed(2)).join(','));
 for(const m of t.matchAll(/CustomEase\.create\(\s*["'][^"']*["']\s*,\s*["']([^"']{4,80})["']/g))if(H.custom.length<5)H.custom.push(m[1]);
 for(const m of t.matchAll(/\blerp\s*:\s*([\d.]+)/g))cnt(H.lerp,'lerp:'+m[1]);
 if(H.libs.lenis||/lenis/i.test(t))for(const m of t.matchAll(/\b(duration|wheelMultiplier|touchMultiplier)\s*:\s*([\d.]+)\s*,[^}]{0,120}(smoothWheel|lerp|wheelMultiplier|orientation)/g))cnt(H.lerp,m[1]+':'+m[2]);
 if(type==='stylesheet'||type==='document'){for(const m of t.matchAll(/(?:transition|animation)(?:-duration)?\s*:([^;}{]{1,200})/g))for(const d of m[1].matchAll(/(?:^|[\s,])(\d*\.?\d+)(ms|s)\b/g)){const v=d[2]==='s'?Math.round(+d[1]*1000):Math.round(+d[1]);if(v>0&&v<10000)cnt(H.dur,v)}
  H.rm+=(t.match(/prefers-reduced-motion/g)||[]).length;}
 else H.rm+=(t.match(/prefers-reduced-motion/g)||[]).length;
 for(const [k,re] of Object.entries(LIBS))if(re.test(t))H.libs[k]=1;}
// ---- in-page collectors
const COLLECT_STATIC=()=>{const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>2&&r.height>2&&s.visibility!=='hidden'&&+s.opacity>0.05&&s.display!=='none'};
 const txt=[...document.querySelectorAll('h1,h2,h3,h4,p,a,button,li,span,div')].filter(e=>{for(const n of e.childNodes)if(n.nodeType===3&&n.textContent.trim().length>1)return true;return false}).filter(vis).slice(0,1500);
 const fam={},size={};for(const e of txt){const s=getComputedStyle(e);const f=s.fontFamily.split(',')[0].replace(/["']/g,'').trim();const n=(e.textContent||'').trim().length;fam[f]=(fam[f]||0)+n;const k=Math.round(parseFloat(s.fontSize));size[k]=(size[k]||0)+n}
 const sty=sel=>{const e=[...document.querySelectorAll(sel)].find(vis);if(!e)return null;const s=getComputedStyle(e);return [s.fontFamily.split(',')[0].replace(/["']/g,''),parseFloat(s.fontSize),s.fontWeight,(parseFloat(s.lineHeight)/parseFloat(s.fontSize)||0).toFixed(2),s.letterSpacing,s.textTransform].join(' ')};
 // palette weighted by area (viewport-ish sampling over whole page via elementsFromPoint is costly; use bg of large elements + text colors)
 const col={};const add=(c,w)=>{if(!c||c==='rgba(0, 0, 0, 0)'||c==='transparent')return;col[c]=(col[c]||0)+w};
 for(const e of [...document.querySelectorAll('body *')].slice(0,4000)){const r=e.getBoundingClientRect();if(r.width<20||r.height<20)continue;const s=getComputedStyle(e);add(s.backgroundColor,r.width*r.height/1e4)}
 add(getComputedStyle(document.body).backgroundColor,500);add(getComputedStyle(document.documentElement).backgroundColor,500);
 for(const e of txt)add(getComputedStyle(e).color,(e.textContent||'').trim().length/50);
 const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]);
 // contrast of body text
 const lum=c=>{const m=c.match(/[\d.]+/g);if(!m)return null;const [r,g,b]=m.slice(0,3).map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*r+0.7152*g+0.0722*b};
 const bgOf=e=>{while(e){const c=getComputedStyle(e).backgroundColor;if(c&&c!=='rgba(0, 0, 0, 0)'&&c!=='transparent')return c;e=e.parentElement}return 'rgb(255, 255, 255)'};
 let low=0,tot=0;for(const e of [...document.querySelectorAll('p,li')].filter(vis).slice(0,60)){const a=lum(getComputedStyle(e).color),b=lum(bgOf(e));if(a==null||b==null)continue;tot++;const cr=(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);if(cr<4.5)low++}
 const imgs=[...document.images];const canv=[...document.querySelectorAll('canvas')].filter(c=>{const r=c.getBoundingClientRect();return r.width*r.height>0.3*innerWidth*innerHeight});
 return {fam:top(fam).slice(0,4).map(([k,v])=>k+':'+v),sizes:top(size).slice(0,10).map(([k,v])=>k+':'+v),h1:sty('h1'),h2:sty('h2'),p:sty('p'),nav:sty('nav a, header a'),btn:sty('button, a[class*=btn], a[class*=button]'),
  pal:top(col).slice(0,7).map(([k])=>k.replace(/rgba?\(|\)| /g,'')),contrastLow:low+'/'+tot,lang:document.documentElement.lang||'',imgs:imgs.length,imgsNoAlt:imgs.filter(i=>!i.hasAttribute('alt')).length,
  bigCanvas:canv.length,videos:document.querySelectorAll('video').length,docH:document.documentElement.scrollHeight,title:document.title.slice(0,80),
  h1text:(document.querySelector('h1')||{}).innerText?.slice(0,80)||'',cursorNone:getComputedStyle(document.body).cursor==='none'||getComputedStyle(document.documentElement).cursor==='none',
  sticky:[...document.querySelectorAll('body *')].slice(0,4000).filter(e=>getComputedStyle(e).position==='sticky').length,
  globals:['gsap','ScrollTrigger','THREE','lenis','Lenis','barba','Swup','PIXI','Webflow','Shopify','__NEXT_DATA__','__NUXT__','LocomotiveScroll','anime','lottie'].filter(k=>k in window)}};
const COLLECT_ANIMS=()=>{const out={};for(const a of document.getAnimations()){try{const t=a.effect.getComputedTiming();const k=a.effect.getKeyframes();const props=[...new Set(k.flatMap(f=>Object.keys(f).filter(x=>!['offset','easing','composite','computedOffset'].includes(x))))].join('+');const key=(a.constructor.name.replace('Animation','')||'W')+'|'+Math.round(t.duration)+'ms|'+(a.effect.getTiming().easing)+'|'+props+'|d'+Math.round(t.delay);out[key]=(out[key]||0)+1}catch(e){}}return out};
const COLLECT_GSAP=()=>{const g=window.gsap;if(!g||!g.globalTimeline)return null;const kids=g.globalTimeline.getChildren(true,true,true);const h={};let n=0;
 for(const c of kids){if(!c.vars||c.getChildren)continue;n++;const e=c.vars.ease;const en=typeof e==='string'?e:(e&&e.name)||(e?'fn':'default');const props=Object.keys(c.vars).filter(k=>!['ease','duration','delay','onComplete','onUpdate','onStart','stagger','scrollTrigger','overwrite','immediateRender','paused','repeat','yoyo','id','data','callbackScope','lazy','runBackwards','startAt','parent','onCompleteParams','onUpdateParams','onReverseComplete','inherit','defaults','keyframes'].includes(k)).slice(0,4).join('+');
  const st=c.vars.stagger?(typeof c.vars.stagger==='object'?JSON.stringify(c.vars.stagger).slice(0,30):c.vars.stagger):'';const key=(+c.duration()).toFixed(2)+'s|'+en+'|'+props+(st?'|st'+st:'')+(c.vars.scrollTrigger?'|ST':'');h[key]=(h[key]||0)+1}
 let st=null;const S=window.ScrollTrigger||(g.core&&g.core.globals&&g.core.globals().ScrollTrigger);if(S&&S.getAll){const all=S.getAll();st={n:all.length,pins:all.filter(t=>t.pin).length,scrub:[...new Set(all.map(t=>String(t.vars.scrub)).filter(x=>x!=='undefined'))].slice(0,5).join(','),ranges:[...new Set(all.map(t=>(t.vars.start||'')+'→'+(t.vars.end||'')))].slice(0,6)}}
 return {v:g.version,n,top:Object.entries(h).sort((a,b)=>b[1]-a[1]).slice(0,14),st}};
setTimeout(()=>{R.err.push('watchdog');save();console.log('watchdog');process.exit(0)},235000);
(async()=>{
 const b=await chromium.launch({args:ARGS});
 // ---------- DESKTOP pass with video
 const ctx=await b.newContext({viewport:{width:1440,height:900},recordVideo:{dir:OD,size:{width:1440,height:900}},deviceScaleFactor:1});
 await ctx.addInitScript(INIT);const p=await ctx.newPage();ph('page');
 p.on('response',async r=>{try{H.req++;const ty=r.request().resourceType();const k=H.bytes[ty]!==undefined?ty:'other';const len=+(r.headers()['content-length']||0);
  if(['script','stylesheet','document'].includes(ty)&&r.status()<400){const body=await r.body();H.bytes[k]+=len||body.length;if(body.length<8e6)scanText(body.toString('utf8'),ty)}else H.bytes[k]+=len}catch(e){}});
 const t0=Date.now();try{await p.goto(URL0,{waitUntil:'load',timeout:45000})}catch(e){R.err.push('goto:'+e.message.slice(0,60))}R.loadMs=Date.now()-t0;ph('loaded');
 await sleep(1000);try{R.anim1=await p.evaluate(COLLECT_ANIMS)}catch(e){}
 await sleep(5000);ph('settle');
 try{R.st=await withTO(p.evaluate(COLLECT_STATIC),20000,'static')}catch(e){R.err.push('static:'+e.message.slice(0,60))}
 try{R.anim6=await withTO(p.evaluate(COLLECT_ANIMS),10000,'a6');R.gsap=await withTO(p.evaluate(COLLECT_GSAP),10000,'g')}catch(e){R.err.push('anim:'+e.message.slice(0,60))}
 try{R.vitals=await p.evaluate(()=>({lcp:Math.round(window.__lcp),cls:+window.__cls.toFixed(3),longTaskMs:Math.round(window.__lt)}))}catch(e){}
 // smooth scroll response: one wheel tick of 400px, sample 1.6s
 await p.mouse.move(720,450);ph('wheel-test');
 try{const pr=p.evaluate(()=>new Promise(res=>{const ref=[...document.querySelectorAll('h1,h2,h3,p,img')].find(e=>{const r=e.getBoundingClientRect();return r.top>0&&r.top<innerHeight&&r.height>10});const y0=ref?ref.getBoundingClientRect().top:0;const a=[];const t0=performance.now();
  (function f(){const t=performance.now()-t0;a.push([Math.round(t),Math.round(scrollY),ref?Math.round(y0-ref.getBoundingClientRect().top):0]);if(t<1600)requestAnimationFrame(f);else res(a)})()}));
  await sleep(80);await p.mouse.wheel(0,400);R.wheel=await pr}catch(e){R.err.push('wheel:'+e.message.slice(0,50))}
 // scroll choreography sampling
 ph('scroll');
 let samples=[];try{await p.evaluate(()=>{window.__els=[...document.querySelectorAll('h1,h2,h3,p,img,video,picture,canvas,figure,section>*,[class*=title],[class*=image],[class*=img],[class*=card]')].filter(e=>{const r=e.getBoundingClientRect();return r.width>40&&r.height>20}).slice(0,160)});
  const step=120;const tScroll=Date.now();for(let i=0;i<60&&Date.now()-tScroll<55000;i++){const s=await withTO(p.evaluate(()=>{const o=e=>{let v=1,n=e;for(let k=0;k<5&&n;k++){v*=+getComputedStyle(n).opacity;n=n.parentElement}return +v.toFixed(2)};
    return {y:Math.round(scrollY),h:document.documentElement.scrollHeight,e:window.__els.map(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);const m=s.transform.match(/matrix\(([^)]+)\)/);const sc=m?+(+m[1].split(',')[0]).toFixed(2):1;return [Math.round(r.top),Math.round(r.left),o(e),sc,s.clipPath!=='none'?1:0,Math.round(r.height)]})}}),8000,'samp');
   samples.push(s);await p.mouse.wheel(0,step);await sleep(170);if(i>6&&samples.length>3){const last=samples.slice(-4).map(x=>JSON.stringify(x.e.map(v=>v[0])));if(new Set(last).size===1)break}}
  R.scroll=analyzeScroll(samples,900);save()}catch(e){try{R.scroll=analyzeScroll(samples,900)}catch(_){}R.err.push('scroll:'+e.message.slice(0,60))}
 try{R.anim_scroll=await withTO(p.evaluate(COLLECT_ANIMS),10000,'as');R.gsap2=await withTO(p.evaluate(COLLECT_GSAP),10000,'g2')}catch(e){}
 // hover / cursor
 ph('hover');
 try{await p.evaluate(()=>window.scrollTo(0,0));await p.mouse.wheel(0,-20000);await sleep(1200);
  const tr=await p.evaluate(()=>{const h={};for(const e of [...document.querySelectorAll('a,button')].slice(0,300)){const s=getComputedStyle(e);const v=s.transition==='all 0s ease 0s'||s.transition===''?'none':s.transition.replace(/\s+/g,' ').slice(0,90);h[v]=(h[v]||0)+1}return Object.entries(h).sort((a,b)=>b[1]-a[1]).slice(0,6)});R.linkTransitions=tr;
  const boxes=await p.evaluate(()=>[...document.querySelectorAll('a,button')].map(e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height]}).filter(([x,y,w,h])=>x>0&&y>0&&x<1440&&y<900&&w>10).slice(0,4));
  const hv=[];for(const [x,y] of boxes){await p.mouse.move(x,y,{steps:4});await sleep(350);hv.push(await p.evaluate(()=>{const o={};for(const a of document.getAnimations()){try{const t=a.effect.getComputedTiming();const k=Math.round(t.duration)+'ms '+a.effect.getTiming().easing;o[k]=(o[k]||0)+1}catch(e){}}return o}))}
  R.hoverAnims=hv;
  // custom cursor follower: move mouse and track small fixed elements
  await p.mouse.move(300,300);await sleep(400);
  const fol=p.evaluate(()=>new Promise(res=>{const c=[...document.querySelectorAll('body *')].filter(e=>{const s=getComputedStyle(e);const r=e.getBoundingClientRect();return (s.position==='fixed'||s.position==='absolute')&&r.width<160&&r.height<160&&r.width>3&&s.pointerEvents==='none'}).slice(0,30);
   const a=[];const t0=performance.now();(function f(){const t=performance.now()-t0;a.push([Math.round(t),c.map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})]);if(t<900)requestAnimationFrame(f);else res(a)})()}));
  await sleep(50);await p.mouse.move(1000,650);const fa=await fol;R.cursor=analyzeCursor(fa,[300,300],[1000,650])}catch(e){R.err.push('hover:'+e.message.slice(0,60))}
 // keyboard focus
 ph('keyboard');
 try{const f=[];for(let i=0;i<12;i++){await p.keyboard.press('Tab');await sleep(120);f.push(await p.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return 'body';const s=getComputedStyle(e);const vis=(s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0)||s.boxShadow!=='none';const r=e.getBoundingClientRect();return e.tagName.toLowerCase()+(vis?'+':'-')+(r.width>0?'':'(hidden)')}))}
  R.keyboard=f.join(' ')}catch(e){}
 // page transition
 ph('transition');
 try{const href=await p.evaluate(()=>{const a=[...document.querySelectorAll('a[href]')].find(a=>{const u=new URL(a.href,location.href);const r=a.getBoundingClientRect();return u.origin===location.origin&&u.pathname!==location.pathname&&!u.hash&&r.width>0&&r.top>=0&&r.top<innerHeight&&!/\.(pdf|jpg|png|zip)$/.test(u.pathname)});return a?a.href:null});
  if(href){await p.evaluate(()=>window.__m=1);const u0=p.url();const tc=Date.now();await p.evaluate(h=>{const a=[...document.querySelectorAll('a[href]')].find(a=>a.href===h);a&&a.click()},href);
   let tu=null;for(let i=0;i<80;i++){await sleep(100);if(p.url()!==u0){tu=Date.now()-tc;break}}await sleep(3000);let spa=false;try{spa=await p.evaluate(()=>window.__m===1)}catch(e){}
   R.transition={href:href.replace(/^https?:\/\/[^/]+/,''),urlChangeMs:tu,spa}}else R.transition={none:true}}catch(e){R.err.push('trans:'+e.message.slice(0,50))}
 ph('end');await p.close();const vpath=await p.video().path();await ctx.close();fs.renameSync(vpath,path.join(OD,'video.webm'));
 // ---------- REDUCED MOTION pass
 try{const c2=await b.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});await c2.addInitScript(INIT);const p2=await c2.newPage();await p2.goto(URL0,{waitUntil:'load',timeout:45000}).catch(()=>{});await sleep(6000);
  const a=await p2.evaluate(COLLECT_ANIMS).catch(()=>({}));const g=await p2.evaluate(COLLECT_GSAP).catch(()=>null);
  const sh=await p2.screenshot({type:'jpeg',quality:40}).catch(()=>null);if(sh)fs.writeFileSync(path.join(OD,'rm.jpg'),sh);
  R.reduced={waapi:Object.values(a).reduce((x,y)=>x+y,0),gsapTweens:g?g.n:null};await c2.close()}catch(e){R.err.push('rm:'+e.message.slice(0,50))}
 // ---------- MOBILE pass
 try{const c3=await b.newContext({...devices['iPhone 13']});await c3.addInitScript(INIT);const p3=await c3.newPage();const t1=Date.now();await p3.goto(URL0,{waitUntil:'load',timeout:45000}).catch(()=>{});const lm=Date.now()-t1;await sleep(5000);
  R.mobile=await p3.evaluate(()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};const t=[...document.querySelectorAll('p,li,a,span')].filter(vis).filter(e=>e.textContent.trim().length>2);
   const small=t.filter(e=>parseFloat(getComputedStyle(e).fontSize)<12).length;const taps=[...document.querySelectorAll('a,button')].filter(vis);const tiny=taps.filter(e=>{const r=e.getBoundingClientRect();return r.width<44&&r.height<44}).length;
   return {overflowX:document.documentElement.scrollWidth>innerWidth+2,smallText:small+'/'+t.length,tinyTaps:tiny+'/'+taps.length,canvas:document.querySelectorAll('canvas').length,lcp:Math.round(window.__lcp),cls:+window.__cls.toFixed(3),docH:document.documentElement.scrollHeight}});R.mobile.loadMs=lm;
  await c3.close()}catch(e){R.err.push('mob:'+e.message.slice(0,50))}
 await b.close();R.bundle=H;R.phases=phases;fs.writeFileSync(path.join(OD,'raw.json'),JSON.stringify(R));console.log('ok',slug,(Date.now()-T0)/1000);process.exit(0)})().catch(e=>{R.err.push('fatal:'+e.message);fs.writeFileSync(path.join(OD,'raw.json'),JSON.stringify(R));console.log('fatal',slug,e.message)});
function analyzeScroll(S,VH){if(S.length<3)return {steps:S.length};const n=S[0].e.length;const res={steps:S.length,docH:S[S.length-1].h,native:S[S.length-1].y>0};
 // baseline: median displacement of elements vs first sample
 const base=S.map(s=>{const d=s.e.map((v,i)=>S[0].e[i][0]-v[0]).sort((a,b)=>a-b);return d[Math.floor(d.length/2)]});res.travel=base[base.length-1];
 const par=[],reveal=[],ty=[],pin=0,horiz=[];let pins=0,scaleCh=0,clips=0,fadeIn=0,revealStartPct=[];
 for(let i=0;i<n;i++){let inv=[];for(let k=0;k<S.length;k++){const v=S[k].e[i];if(v[0]<VH&&v[0]+v[5]>0)inv.push(k)}if(inv.length<3)continue;
  const k0=inv[0],k1=inv[inv.length-1];const db=base[k1]-base[k0];if(db>200){const f=-(S[k1].e[i][0]-S[k0].e[i][0])/db;par.push(+f.toFixed(2));if(Math.abs(f)<0.15&&db>300)pins++}
  const dl=Math.abs(S[k1].e[i][1]-S[k0].e[i][1]);if(dl>150)horiz.push(dl);
  // opacity reveal
  let kLow=-1;for(const k of inv){const o=S[k].e[i][2];if(o<0.3&&kLow<0)kLow=k;if(kLow>=0&&o>0.9){fadeIn++;reveal.push(base[k]-base[kLow]);revealStartPct.push(Math.round(100*S[kLow].e[i][0]/VH));break}}
  const scs=inv.map(k=>S[k].e[i][3]);if(Math.max(...scs)-Math.min(...scs)>0.08)scaleCh++;if(inv.some(k=>S[k].e[i][4]))clips++}
 const med=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)]};const hist=a=>{const o={};for(const v of a){const b=v<0.5?'<0.5':v<0.9?'0.5-0.9':v<=1.1?'~1':v<1.5?'1.1-1.5':'>1.5';o[b]=(o[b]||0)+1}return o};
 Object.assign(res,{tracked:n,parallax:hist(par),pinned:pins,horizontal:horiz.length,fadeReveals:fadeIn,revealDistMed:med(reveal),revealStartPctMed:med(revealStartPct),scaleAnimated:scaleCh,clipPath:clips});return res}
function analyzeCursor(A,a,b){if(!A.length||!A[0][1].length)return {followers:0};const m=A[0][1].length;let best=null;
 for(let j=0;j<m;j++){const s=A[0][1][j];const e=A[A.length-1][1][j];const dist=Math.hypot(e[0]-s[0],e[1]-s[1]);if(dist<300)continue;let t50=null,t90=null;for(const [t,pos] of A){const d=Math.hypot(pos[j][0]-s[0],pos[j][1]-s[1])/dist;if(t50==null&&d>=0.5)t50=t;if(t90==null&&d>=0.9)t90=t}const endErr=Math.round(Math.hypot(e[0]-b[0],e[1]-b[1]));if(endErr<120&&(!best||dist>best.dist))best={dist:Math.round(dist),t50,t90,endErr}}
 return best?{followers:1,...best}:{followers:0}}
