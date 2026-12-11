#!/bin/bash
# run_one.sh slug url
s=$1; u=$2; o=/vercel/w/out/$s; mkdir -p $o
timeout 300 node /vercel/w/capture.js "$u" "$s" "$o" > $o/log.txt 2>&1
if [ -f $o/video.webm ]; then
ffmpeg -v error -i $o/video.webm -vf "scale=160:-1,signalstats,metadata=print:file=-" -f null - 2>/dev/null | awk '/pts_time/{split($0,a,"pts_time:");t=a[2]+0} /YAVG=/{split($0,c,"=");ya=c[2]} /YDIF=/{split($0,b,"=");print t, b[2], ya}' > $o/ydif.txt
fi
node /vercel/w/summarize.js $o > $o/summary.txt 2>$o/sumerr.txt
