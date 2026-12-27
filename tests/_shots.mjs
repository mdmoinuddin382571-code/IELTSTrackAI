import { chromium } from "playwright-core";
import { existsSync } from "node:fs";
const out = process.argv[2] || "/tmp/shots";
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
const root = "https://shot.test";
for (const [name, path, w, h] of JSON.parse(process.argv[3])) for (const mode of ["Light", "Dark"]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: mode === "Dark" ? "dark" : "light" });
  await p.route("**/*", (r) => { const u = new URL(r.request().url());
    if (u.origin === root) { const f = "dist" + (u.pathname.includes(".") ? u.pathname : "/index.html"); return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 }); }
    if (/\/(work|account)$/.test(u.pathname)) return r.fulfill({ headers: { "Access-Control-Allow-Origin": root }, json: {} });
    return r.abort(); });
  await p.goto(root + path); await p.waitForTimeout(900);
  await p.getByLabel("Theme").selectOption(mode).catch(() => {});
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/${name}-${mode}.png`, fullPage: false });
  await p.close();
}
await b.close();
