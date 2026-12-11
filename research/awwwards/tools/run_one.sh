#!/bin/bash
# run_one.sh slug url   (LH=1 adds a Lighthouse lab pass)
s=$1; u=$2; o=/vercel/w/out/$s; mkdir -p $o
timeout 300 node /vercel/w/capture.js "$u" "$s" "$o" > $o/log.txt 2>&1 < /dev/null
if [ -f $o/video.webm ]; then
ffmpeg -nostdin -v error -i $o/video.webm -vf "scale=160:-1,signalstats,metadata=print:file=-" -f null - 2>/dev/null | awk '/pts_time/{split($0,a,"pts_time:");t=a[2]+0} /YAVG=/{split($0,c,"=");ya=c[2]} /YDIF=/{split($0,b,"=");print t, b[2], ya}' > $o/ydif.txt
fi
node /vercel/w/summarize.js $o > $o/summary.txt 2>$o/sumerr.txt
if [ "$LH" = 1 ]; then
  CP=$(cd /vercel/w && node -e "console.log(require('playwright').chromium.executablePath())")
  CHROME_PATH=$CP timeout 150 npx -y lighthouse@12 "$u" --quiet --output=json --output-path=$o/lh.json --only-categories=performance,accessibility,best-practices,seo --form-factor=mobile --chrome-flags="--headless=new --no-sandbox --disable-gpu" < /dev/null > $o/lhlog.txt 2>&1
  [ -s $o/lh.json ] && node -e "const r=require('$o/lh.json'),c=r.categories,a=r.audits,n=k=>a[k]&&a[k].numericValue!=null?Math.round(a[k].numericValue):'-';console.log('lighthouse(mobile lab): perf',Math.round(c.performance.score*100),'a11y',Math.round(c.accessibility.score*100),'bp',Math.round(c['best-practices'].score*100),'seo',Math.round(c.seo.score*100),'| FCP',n('first-contentful-paint'),'LCP',n('largest-contentful-paint'),'TBT',n('total-blocking-time'),'CLS',a['cumulative-layout-shift'].numericValue.toFixed(3),'SI',n('speed-index'),'| bytes',Math.round(n('total-byte-weight')/1024)+'KB')" >> $o/summary.txt 2>>$o/sumerr.txt
fi
