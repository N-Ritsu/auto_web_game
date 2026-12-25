#!/bin/sh
# 使い方: ./bake.sh 01 03 06   （春・冬・位置の情報を焼いて ../img に出す）
cd "$(dirname "$0")"
for n in "$@"; do for k in spring winter; do python3 -W ignore garden.py ../levels/$n.json $k ${PPU:-108} 1 ${SPP:-22}; done; python3 -W ignore garden.py ../levels/$n.json data_spring 60 .6; cp ../img/${n}_*.webp ../../../game/art/levels/; done
