#!/bin/bash
# Puts the pictures of roblox/textures on Roblox (Open Cloud, the key's network secret adds itself) and writes their numbers to
# roblox/textures/ids.json. Only what changed since the last time goes up.   CREATOR=<number of the account> roblox/tools/upload.sh
cd "$(dirname "$0")/../textures" || exit 1; [ "$CREATOR" ] || { echo "CREATOR?"; exit 1; }; [ -f ids.json ] || echo '{}' > ids.json
one() { f=$1; n=${f%.*}; sum=$(sha1sum "$f" | cut -c1-12); [ "$(python3 -c "import json;print(json.load(open('ids.json')).get('$n',['',''])[1])")" = "$sum" ] && return
  op=$(curl -sS -m 90 -X POST https://apis.roblox.com/assets/v1/assets -F "request={\"assetType\":\"Image\",\"displayName\":\"surface $n\",\"description\":\"drawn for the game\",\"creationContext\":{\"creator\":{\"userId\":\"$CREATOR\"}}}" -F "fileContent=@$f;type=image/$([ "${f##*.}" = png ] && echo png || echo jpeg)" | python3 -c "import json,sys;d=json.load(sys.stdin);print(d.get('operationId') or 'ERR '+json.dumps(d)[:200])")
  case $op in ERR*) echo "$n $op"; return;; esac
  for _ in 1 2 3 4 5 6 7 8; do sleep 2; id=$(curl -sS -m 30 "https://apis.roblox.com/assets/v1/operations/$op" | python3 -c "import json,sys;d=json.load(sys.stdin).get('response',{});print(d.get('assetId',''),d.get('moderationResult',{}).get('moderationState',''))"); [ "${id% *}" ] && [ "$id" != " " ] && break; done
  echo "$n $id"; echo "$n ${id%% *} $sum" >> /tmp/ids.$$; }
for f in *.jpg *.png; do one "$f" & while [ "$(jobs -rp | wc -l)" -ge 4 ]; do sleep 0.3; done; done; wait
[ -f /tmp/ids.$$ ] && python3 -c "
import json; d=json.load(open('ids.json'))
for l in open('/tmp/ids.$$'): n,i,s=l.split(); d[n]=[i,s]
json.dump(d,open('ids.json','w'),indent=0,sort_keys=True)" && rm /tmp/ids.$$
