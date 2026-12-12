// listing.js train_meta.tsv -> prints 10 award-listed slugs not in the training set (no scores printed)
const {chromium} = require('playwright'); const fs = require('fs');
const train = new Set(fs.readFileSync(process.argv[2], 'utf8').split('\n').map(l => l.split('\t')[0]));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport: {width: 1440, height: 900}});
  const pick = [], pools = [];
  for (const [url, n] of [['https://www.awwwards.com/websites/sites_of_the_day/', 6], ['https://www.awwwards.com/websites/honorable/', 4]]) {
    try {
      await p.goto(url, {timeout: 60000, waitUntil: 'domcontentloaded'}); await p.waitForTimeout(3000);
      for (let i = 0; i < 5; i++) { await p.mouse.wheel(0, 3000); await p.waitForTimeout(800); }
      const s = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="/sites/"]')].map(a => a.getAttribute('href').split('/sites/')[1].replace(/[/?#].*$/, '')).filter(Boolean))]);
      const fresh = s.filter(x => !train.has(x) && !pick.includes(x)); console.error(url, 'links', s.length, 'fresh', fresh.length);
      let k = 0; for (let i = 0; i < fresh.length && k < n; i += 3) { pick.push(fresh[i]); k++; }
      pools.push(fresh);
    } catch (e) { console.error('ERR', url, e.message); }
  }
  for (const f of pools) for (let i = 1; i < f.length && pick.length < 10; i += 3) if (!pick.includes(f[i])) pick.push(f[i]);
  console.log(pick.slice(0, 10).join('\n')); await b.close();
})();
