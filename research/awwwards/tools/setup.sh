#!/bin/bash
# One-shot setup for a fresh Vercel Sandbox (Ubuntu, node22). Run from /vercel.
set -e
mkdir -p /vercel/w/out && cd /vercel/w
cp /vercel/alt/research/awwwards/tools/*.js /vercel/alt/research/awwwards/tools/*.sh . 2>/dev/null || true
chmod +x *.sh
npm init -y >/dev/null && npm i playwright@1.49 >/tmp/npm.log 2>&1
sudo npx -y playwright@1.49 install-deps chromium >/tmp/deps.log 2>&1
npx playwright install chromium >/tmp/pw.log 2>&1
sudo apt-get update -qq >/dev/null 2>&1; sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ffmpeg >/tmp/ff.log 2>&1
echo SETUP_OK
