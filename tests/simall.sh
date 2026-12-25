#!/bin/sh
# 三路并行跑完全部关卡：tests/simall.sh [等级差] [局数]
cd "$(dirname "$0")/.." || exit 1
O=$(mktemp -d)
for g in 0 1 2; do
  ids=$(node -e 'import("./shared/stages.js").then(m=>console.log(m.STAGES.filter((s,i)=>i%3==process.argv[1]).map(s=>s.id).join(",")))' $g)
  timeout 110 node tests/sim.mjs "$ids" "${1:-0}" "${2:-3}" > "$O/$g" &
done
wait; sort -V "$O"/*; rm -rf "$O"
