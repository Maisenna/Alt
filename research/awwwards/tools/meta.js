const {chromium}=require('playwright');const fs=require('fs');
const slugs=fs.readFileSync(process.argv[2],'utf8').trim().split(/\s+/);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:900}});const out=[];
for(const s of slugs){const p=await ctx.newPage();try{
await p.goto('https://www.awwwards.com/sites/'+s,{timeout:60000,waitUntil:'domcontentloaded'});await p.waitForTimeout(2500);
const r=await p.evaluate(()=>{const t=document.body.innerText;
const g=(re)=>{const m=t.match(re);return m?m[1].trim():''};
const subs=(t.split('Content\n10%')[1]||'').match(/[\d.]+ \/ 10/g)||[];
const tags=(t.split('Technologies & Tools')[1]||'').split('Description')[0].trim().split('\n').join(',');
const pal=(t.match(/HEX #[0-9a-fA-F]{6}/g)||[]).map(x=>x.slice(4)).join(',');
const awards=(t.match(/(Site of the Month|Site of the Day|Developer Award|Honorable Mention)[^\n]*/g)||[]).slice(0,4).join(';');
const ext=[...document.querySelectorAll('a[href^="http"]')].map(a=>[a.href,(a.innerText||'').trim().toLowerCase()]).filter(([h])=>!/awwwards|facebook|twitter|x\.com|instagram|linkedin|pinterest|youtube|google|apple\.com|behance|dribbble/.test(h));
const visit=(ext.find(([h,x])=>x.includes('visit'))||ext[0]||[''])[0];
return {o:g(/SCORE\n→ ([\d.]+)/),subs:subs.slice(0,4).map(x=>x.split(' ')[0]).join('/'),tags,pal,awards,visit,desc:g(/Description\n([^\n]+)/).slice(0,160)}});
out.push([s,r.o,r.subs,r.visit,r.awards,r.tags,r.pal,r.desc].join(' | '));}catch(e){out.push(s+' | ERR '+e.message.slice(0,80))}await p.close()}
fs.writeFileSync(process.argv[3],out.join('\n')+'\n');await b.close()})();
