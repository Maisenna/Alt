#!/bin/bash
# usage: chunk.sh file index  -> prints bytes [i*1900,(i+1)*1900)
f=$1; i=${2:-0}; tail -c +$((i*1900+1)) "$f" | head -c 1900; echo; echo "[[chunk $i of $(( ($(stat -c%s "$f")+1899)/1900 ))]]"
