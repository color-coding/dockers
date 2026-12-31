#!/bin/bash
set -eu
if [ "$#" -ne 1 ] || [ "$1" != hapi ]; then
    exec "$@"
fi

: "${CLI_API_TOKEN:?Set CLI_API_TOKEN}"
export HAPI_HOME="${HAPI_HOME:-$HOME/.hapi}"
mkdir -p "$HAPI_HOME"
# 每个主目录仅运行一个 Hub。跨 Pod 保留数据库和登录信息，不复用旧进程的 PID 和端口。
exec 9>"$HAPI_HOME/webtop.lock"
flock -n 9 || { echo "HAPI home is in use" >&2; exit 1; }
rm -f "$HAPI_HOME/runner.state.json" "$HAPI_HOME/runner.state.json.lock"

install -d -m 700 "$XDG_RUNTIME_DIR"
mkdir -p "$HOME/.local/bin" "$HOME/.agents/skills"
if [ ! -x "$VIRTUAL_ENV/bin/pip" ]; then
    /usr/bin/python3 -m venv "$VIRTUAL_ENV"
fi
if [ ! -L "$HOME/.agents/skills/playwright-cli" ] && [ ! -e "$HOME/.agents/skills/playwright-cli" ]; then
    ln -s /usr/local/lib/node_modules/@playwright/cli/skills/playwright-cli "$HOME/.agents/skills/"
fi

node /opt/workbench/proxy.mjs --init
env -u HTTP_PROXY -u HTTPS_PROXY -u http_proxy -u https_proxy -u ALL_PROXY -u all_proxy \
    mihomo -d "$HOME/.config/webtop-proxy" -ext-ctl-unix "$XDG_RUNTIME_DIR/mihomo.sock" >/dev/null &

export HAPI_API_URL=http://127.0.0.1:3006
hapi hub --host 0.0.0.0 --port 3006 &
hub=$!
trap 'kill "$hub" ${runner:+"$runner"} 2>/dev/null || true; wait "$hub" ${runner:+"$runner"} 2>/dev/null || true' EXIT
trap 'exit 0' TERM INT
until curl -fsS "$HAPI_API_URL/" -o /dev/null 2>/dev/null; do
    kill -0 "$hub"
    sleep 1
done
hapi runner start-sync --workspace-root /workspace &
runner=$!
wait -n "$hub" "$runner"
