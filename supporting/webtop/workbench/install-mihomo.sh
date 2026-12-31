#!/bin/sh
set -eu
case "$(dpkg --print-architecture)" in
    amd64) arch=amd64-compatible; sha=fd5dffb1d8b3a9428fc63b42dc31c7620165cb46a76e0fe313eb1d41ef4d0f69 ;;
    arm64) arch=arm64; sha=8ded8c0519e8c10cecdc0e41f1317e798c47947f7337c91a562600ab3ce60925 ;;
    *) exit 1 ;;
esac
curl --retry 3 -fsSL "https://github.com/MetaCubeX/mihomo/releases/download/v1.19.36/mihomo-linux-${arch}-v1.19.36.gz" -o /tmp/mihomo.gz
echo "$sha  /tmp/mihomo.gz" | sha256sum -c -
gzip -dc /tmp/mihomo.gz > /usr/local/bin/mihomo
chmod 755 /usr/local/bin/mihomo
rm /tmp/mihomo.gz
mihomo -v
