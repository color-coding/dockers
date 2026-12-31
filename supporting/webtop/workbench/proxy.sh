#!/bin/bash
set -eu
case "${1:-status}" in
    import)
        read -rsp 'Clash 订阅 HTTPS 地址 > ' url
        echo
        printf '%s' "$url" | node /opt/workbench/proxy.mjs import
        ;;
    status|select|host|refresh|remove)
        exec node /opt/workbench/proxy.mjs "$@"
        ;;
    *)
        echo 'webtop-proxy [status | select "节点名" | host http://主机:端口 | import | refresh | remove]'
        exit 1
        ;;
esac
