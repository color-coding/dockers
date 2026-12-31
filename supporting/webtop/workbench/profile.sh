# 登录 shell 会重设 PATH，恢复用户安装的 Python 和 npm 工具。
if [ "$(id -un)" = agent ]; then
    export PATH="$VIRTUAL_ENV/bin:$NPM_CONFIG_PREFIX/bin:$PATH"
fi
