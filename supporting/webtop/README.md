# Webtop

## HAPI 编程工作台
手机或电脑通过浏览器访问，Codex、Git 和 Playwright 都在容器内运行。

### 启动
在 `supporting/webtop` 目录执行。已有镜像可跳过构建。

默认仅限本机访问。远程使用时，先将 `HAPI_PUBLIC_URL` 改为实际地址（如 `https://code.example.com`），并在同一台服务器上配置反向代理，转发到 `http://127.0.0.1:3006`，启用 WebSocket。

```sh
docker build -f dockerfile-workbench -t colorcoding/webtop:hapi-0.37.5 .
docker run -d --name webtop-hapi --restart unless-stopped --shm-size=1g \
    -p 127.0.0.1:3006:3006 -e HAPI_PUBLIC_URL=http://127.0.0.1:3006 \
    -e CLI_API_TOKEN="$(openssl rand -hex 32)" \
    -v webtop-hapi-home:/home/agent -v webtop-hapi-work:/workspace \
    colorcoding/webtop:hapi-0.37.5
docker exec webtop-hapi printenv CLI_API_TOKEN
```

### 首次使用
1. 打开 <http://127.0.0.1:3006/> 或配置的 HTTPS 地址，输入最后一条命令显示的令牌。持有令牌即可操作终端，请妥善保管。
2. 选择 `/workspace`，创建 Codex 会话，权限选 `Default`，打开会话终端。
3. 默认直连。如需代理，执行 `webtop-proxy import`，按提示粘贴 Clash 兼容的 HTTPS 订阅地址，再执行 `webtop-proxy select "节点名"`。用 `webtop-proxy status` 查看当前节点。
4. 执行 `codex login --device-auth`，按提示在浏览器完成授权，返回会话发送任务。

终端默认使用 Python 3.11 虚拟环境。用 `python script.py` 运行脚本，缺少依赖时用 `python -m pip install 包名` 安装，无需 root 权限。

`/home/agent` 保存登录信息、代理配置和 Python 虚拟环境，`/workspace` 保存项目。重建容器时复用这两个卷。已停止的容器用 `docker start webtop-hapi` 启动。

## Ubuntu 桌面
```sh
docker build -f dockerfile-ubuntu -t colorcoding/webtop:ubuntu .
docker run --rm -d -p 80:5901 colorcoding/webtop:ubuntu
```

## 鸣谢 | thanks
[牛加人等于朱](http://baike.baidu.com/view/1769.htm "NiurenZhu")<br>
[Color-Coding](http://colorcoding.org/ "咔啦工作室")<br>
