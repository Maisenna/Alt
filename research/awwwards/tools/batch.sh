#!/bin/bash
# batch.sh listfile  (lines: slug url). List read on fd 3 so ffmpeg/node can't eat stdin.
while read -u 3 s u; do [ -z "$s" ] && continue; [ -s /vercel/w/out/$s/summary.txt ] && continue; /vercel/w/run_one.sh $s $u < /dev/null; echo "$s $(date +%T)" >> /vercel/w/out/progress.txt; done 3< $1
echo DONE >> /vercel/w/out/progress.txt
