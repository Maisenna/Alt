#!/bin/bash
# batch.sh listfile  (lines: slug url)
while read s u; do [ -z "$s" ] && continue; [ -s /vercel/w/out/$s/summary.txt ] && continue; /vercel/w/run_one.sh $s $u; echo "$s $(date +%T)" >> /vercel/w/out/progress.txt; done < $1
echo DONE >> /vercel/w/out/progress.txt
