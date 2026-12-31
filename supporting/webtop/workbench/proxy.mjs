import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";

const dir = process.env.HOME + "/.config/webtop-proxy";
const file = dir + "/config.yaml";
const socketPath = process.env.XDG_RUNTIME_DIR + "/mihomo.sock";
const selector = "/proxies/Webtop";
const upstream = "Clash Verge";

// 只从订阅读取节点。监听地址、管理接口、路由和文件路径均由 Webtop 控制。
function config(host, provider) {
    const address = new URL(host);
    if (address.protocol !== "http:" || address.username || address.password || address.pathname !== "/" || address.search || address.hash) {
        throw new Error("Invalid HTTP proxy");
    }
    return {
        "mixed-port": 17890,
        "allow-lan": false,
        "log-level": "silent",
        profile: { "store-selected": true },
        proxies: [{ name: upstream, type: "http", server: address.hostname, port: Number(address.port || 80) }],
        "proxy-providers": provider ? { Subscription: provider } : {},
        "proxy-groups": [{
            name: "Webtop", type: "select", proxies: ["DIRECT", upstream],
            use: provider ? ["Subscription"] : []
        }],
        rules: ["MATCH,Webtop"]
    };
}

function save(value) {
    writeFileSync(file + ".tmp", JSON.stringify(value), { mode: 0o600 });
    renameSync(file + ".tmp", file);
}

// 控制接口仅使用 Unix 套接字，订阅内容通过标准输入传递。
function control(path, data) {
    const args = ["-qfsS", "--max-time", "30", "--unix-socket", socketPath, "http://localhost" + path];
    if (data) args.push("-X", "PUT", "--data-binary", "@-");
    const result = execFileSync("curl", args, { input: JSON.stringify(data), encoding: "utf8" });
    return result ? JSON.parse(result) : null;
}

function change(op, value) {
    let current = JSON.parse(readFileSync(file, "utf8"));
    let provider = current["proxy-providers"].Subscription;
    const { server, port } = current.proxies[0];
    const host = "http://" + server + ":" + port;
    const group = control(selector);
    if (op === "select") {
        if (!group.all.includes(value)) throw new Error("Unknown proxy");
        control(selector, { name: value });
    } else if (op === "refresh") {
        control("/providers/proxies/Subscription", {});
    } else if (["host", "import", "remove"].includes(op)) {
        const old = provider;
        if (op === "import") {
            const url = new URL(value);
            if (url.protocol !== "https:" || url.username || url.password) throw new Error("Expected HTTPS subscription");
            provider = {
                type: "http", url: url.href, proxy: "DIRECT", interval: 86400, path: "nodes-" + randomUUID() + ".yaml",
                header: { "User-Agent": ["clash.meta"] }
            };
        }
        if (op === "remove") provider = undefined;
        const next = config(op === "host" ? value : host, provider);
        const reload = cfg => control("/configs?force=true", { payload: JSON.stringify(cfg) });
        try {
            reload(next);
            const updated = control(selector);
            if (op === "import" && updated.all.length <= 2) throw new Error("Empty subscription");
            control(selector, { name: updated.all.includes(group.now) ? group.now : "DIRECT" });
            save(next);
            current = next;
        } catch (error) {
            reload(current);
            control(selector, { name: group.now });
            throw error;
        } finally {
            const unused = current === next ? old : provider;
            if (old !== provider && unused && /^nodes-[a-f0-9-]+\.yaml$/.test(unused.path)) {
                rmSync(dir + "/" + unused.path, { force: true });
            }
        }
    }
    const { all, now } = control(selector);
    const proxy = current.proxies[0];
    return { all, now, host: "http://" + proxy.server + ":" + proxy.port };
}

if (process.argv[2] === "--init") {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    if (!existsSync(file)) save(config("http://host.docker.internal:7897"));
} else {
    const [, , op = "status", arg] = process.argv;
    try {
        const value = op === "import" ? readFileSync(0, "utf8").trim() : arg;
        const { all, now, host } = change(op, value);
        console.log(upstream, host);
        for (const name of all) console.log(name === now ? "*" : " ", name.replace(/[\x00-\x1f\x7f-\x9f]/g, ""));
    } catch {
        console.error("配置失败，请检查代理地址、节点名称、订阅格式或网络。");
        process.exitCode = 1;
    }
}
