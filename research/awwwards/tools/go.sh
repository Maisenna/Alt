#!/bin/bash
# go.sh <batchfile-relative-to-data> [reverse]   — fresh sandbox: clone, setup, run batch
cd /vercel && [ -d alt ] || git clone -q --depth 1 -b claude/laughing-knuth-ood9vx https://github.com/Maisenna/Alt alt
[ -f /vercel/w/node_modules/playwright/package.json ] || bash /vercel/alt/research/awwwards/tools/setup.sh > /tmp/setup.log 2>&1
cp /vercel/alt/research/awwwards/tools/*.js /vercel/alt/research/awwwards/tools/*.sh /vercel/w/; chmod +x /vercel/w/*.sh
L=/vercel/alt/research/awwwards/data/$1; [ "$2" = reverse ] && { tac $L > /tmp/list.txt; L=/tmp/list.txt; }
LH=${LH:-0} /vercel/w/batch.sh $L
