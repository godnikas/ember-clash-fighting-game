// Photograph Ember Clash: drive headless Chromium over CDP, open each
// shots.json scene over http://localhost:8080, wait for __shotReady, save
// JPEGs that fit the gate (<=256 KiB, long side <=1280, short side >=480).
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const shots = JSON.parse(readFileSync(join(root, "shots.json"), "utf8"));
const CHROME = process.argv[2] || "/opt/meta-chromium/chrome";
const PORT = 9343;
const domainsFile = "/tmp/emberclash-webgl-domains.txt";
writeFileSync(domainsFile, "hatch-webgl-allowed-domains-v1\nexample.com\n");
const domainsSha = createHash("sha256").update(readFileSync(domainsFile)).digest("hex");
const chrome = spawn(CHROME, [
  "--headless=new", "--no-sandbox", "--disable-dev-shm-usage",
  "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--no-proxy-server",
  "--allow-file-access-from-files",
  `--hatch-webgl-allowed-domains-file=${domainsFile}`,
  `--hatch-webgl-allowed-domains-sha256=${domainsSha}`,
  `--remote-debugging-port=${PORT}`, "--user-data-dir=/tmp/emberclash-chrome",
  "--window-size=1280,720", "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, label) {
  for (let i = 0; i < 120; i++) { const v = await fn().catch(() => null); if (v) return v; await sleep(250); }
  throw new Error("timeout: " + label);
}
const version = await waitFor(async () => {
  const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
  return r.ok ? r.json() : null;
}, "debug port");
console.log("Chrome:", version.Browser);
const pages = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const ws = new WebSocket(pages.find((p) => p.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0; const pending = new Map(); const errors = [];
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.text || "exception");
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
    errors.push(m.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
  }
});
const send = (method, params = {}) => new Promise((res) => {
  const my = ++id; pending.set(my, res);
  ws.send(JSON.stringify({ id: my, method, params }));
});
const evalJs = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true });
  return r.result?.result?.value;
};
await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
mkdirSync(join(root, "screenshots"), { recursive: true });
for (const shot of shots) {
  errors.length = 0;
  await send("Page.navigate", { url: `file://${join(root, "game", "index.html")}${shot.query}` });
  await waitFor(() => evalJs("window.__shotReady === true"), shot.name);
  await sleep(400);
  let saved = null;
  for (const q of [88, 78, 66, 54]) {
    const r = await send("Page.captureScreenshot", { format: "jpeg", quality: q, captureBeyondViewport: false });
    const buf = Buffer.from(r.result.data, "base64");
    if (buf.length <= 262144 || q === 54) { saved = { buf, q }; break; }
  }
  writeFileSync(join(root, "screenshots", shot.name), saved.buf);
  console.log(`${shot.name}: ${saved.buf.length} bytes @q${saved.q}${errors.length ? " EXCEPTIONS " + errors.join(" | ") : ""}`);
}
ws.close(); chrome.kill(); process.exit(0);
