#!/bin/sh
# usage: ./bump.sh 2026-12-08z  - sets BUILD, version.json and every pf-core.js cache-buster together (a stale pf-core.js makes the "new version" banner reappear after every refresh)
B=$1; sed -i "s/const BUILD='[^']*'/const BUILD='$B'/" pf-core.js; sed -i "s/\"build\": \"[^\"]*\"/\"build\": \"$B\"/" version.json; sed -i "s/pf-core\.js?v=[0-9A-Za-z-]*/pf-core.js?v=$B/g" *.html client-scan.js; sed -i "s/const CVB='[^']*'/const CVB='$B'/; s/\(\.js?v=[0-9]*\)&b=[0-9A-Za-z-]*/\1\&b=$B/g" client.html; echo "build $B"
