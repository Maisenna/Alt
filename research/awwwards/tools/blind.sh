#!/bin/bash
# blind.sh — fresh sandbox: pick 10 unseen award sites, fetch their meta (scores stay in the file), capture them.
cd /vercel && [ -d alt ] || git clone -q --depth 1 -b claude/laughing-knuth-ood9vx https://github.com/Maisenna/Alt alt
[ -f /vercel/w/node_modules/playwright/package.json ] || bash /vercel/alt/research/awwwards/tools/setup.sh > /tmp/setup.log 2>&1
cp /vercel/alt/research/awwwards/tools/*.js /vercel/alt/research/awwwards/tools/*.sh /vercel/w/; chmod +x /vercel/w/*.sh
cd /vercel/w && node listing.js /vercel/alt/research/awwwards/data/awwwards_meta.tsv > out/blind_slugs.txt 2> out/listing_err.txt
node meta.js out/blind_slugs.txt out/blind_meta.txt
awk -F' [|] ' '$4 ~ /^http/ {print $1, $4}' out/blind_meta.txt > out/blind_list.txt
echo LIST_OK >> out/progress.txt
/vercel/w/batch.sh out/blind_list.txt
