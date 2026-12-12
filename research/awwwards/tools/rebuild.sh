#!/bin/bash
# rebuild.sh — fresh sandbox: run the 3-motion rebuild check
cd /vercel && [ -d alt ] || git clone -q --depth 1 -b claude/laughing-knuth-ood9vx https://github.com/Maisenna/Alt alt
[ -f /vercel/w/node_modules/playwright/package.json ] || bash /vercel/alt/research/awwwards/tools/setup.sh > /tmp/setup.log 2>&1
cp /vercel/alt/research/awwwards/tools/*.js /vercel/alt/research/awwwards/tools/*.sh /vercel/w/; chmod +x /vercel/w/*.sh
cd /vercel/w && node rebuild.js /vercel/w/out/rebuild > out/rebuild_log.txt 2>&1; echo REBUILD_DONE >> out/progress.txt
