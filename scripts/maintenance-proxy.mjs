import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { extname, join } from "node:path";

const APP_HOST = process.env.PHOENIX_APP_HOST || "127.0.0.1";
const APP_PORT = Number(process.env.PHOENIX_APP_PORT || 3010);
const PROXY_PORT = Number(process.env.PHOENIX_MAINTENANCE_PROXY_PORT || 3012);
const STATE_FILE = process.env.PHOENIX_UPDATE_STATE_FILE || "/var/lib/phoenix-rp-updater/status.json";
const LOGO_FILE = process.env.PHOENIX_UPDATE_LOGO_FILE || "/var/lib/phoenix-rp-updater/site-logo";
const LOGO_TYPE_FILE = process.env.PHOENIX_UPDATE_LOGO_TYPE_FILE || "/var/lib/phoenix-rp-updater/site-logo.type";
const SITE_NAME_FILE = process.env.PHOENIX_UPDATE_SITE_NAME_FILE || "/var/lib/phoenix-rp-updater/site-name.txt";
const PAGE_FILE = process.env.PHOENIX_MAINTENANCE_PAGE || "/opt/phoenix-rp/scripts/maintenance-screen.html";

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
async function maintenancePage() {
  let html;
  try { html = await readFile(PAGE_FILE, "utf8"); }
  catch { html = "<!doctype html><title>Phoenix RP update</title><h1>Service update in progress</h1><p>Please check back shortly.</p>"; }
  let siteName = "Phoenix RP";
  try { siteName = (await readFile(SITE_NAME_FILE, "utf8")).trim() || siteName; } catch {}
  return Buffer.from(html.replaceAll("__PHOENIX_SITE_NAME__", escapeHtml(siteName)));
}
async function status() {
  try { return JSON.parse(await readFile(STATE_FILE, "utf8")); }
  catch { return { state: "idle" }; }
}
function sendMaintenance(res) {
  void maintenancePage().then((html) => {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store, no-cache, must-revalidate, max-age=0", "x-phoenix-maintenance": "active" });
    res.end(html);
  });
}
async function sendBrand(res) {
  let siteName = "Phoenix RP";
  try { siteName = (await readFile(SITE_NAME_FILE, "utf8")).trim() || siteName; } catch {}
  res.writeHead(200, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify({ siteName }));
}
async function sendLogo(res) {
  try {
    const [type, info] = await Promise.all([readFile(LOGO_TYPE_FILE, "utf8"), stat(LOGO_FILE)]);
    res.writeHead(200, { "content-type": type.trim() || "image/png", "content-length": info.size, "cache-control": "no-store, max-age=0" });
    createReadStream(LOGO_FILE).pipe(res);
  } catch {
    res.writeHead(404, { "content-type": "text/plain", "cache-control": "no-store" });
    res.end("Site logo is not cached yet.");
  }
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://localhost");
  if (url.pathname === "/__phoenix-maintenance-logo") return void sendLogo(res);
  if (url.pathname === "/__phoenix-maintenance-brand") return void sendBrand(res);

  const current = await status();
  if (["queued", "running"].includes(current.state)) return sendMaintenance(res);

  const upstream = http.request({
    hostname: APP_HOST,
    port: APP_PORT,
    method: req.method,
    path: req.url,
    headers: {
      ...req.headers,
      host: `${APP_HOST}:${APP_PORT}`,
      // Preserve the visitor-facing host for same-origin/CSRF checks in Next.js.
      "x-forwarded-host": req.headers.host || `${APP_HOST}:${APP_PORT}`,
      "x-forwarded-proto": req.headers["x-forwarded-proto"] || (req.socket.encrypted ? "https" : "http"),
    },
  }, (response) => {
    res.writeHead(response.statusCode || 502, response.headers);
    response.pipe(res);
  });
  upstream.on("error", () => sendMaintenance(res));
  req.pipe(upstream);
});
server.listen(PROXY_PORT, "127.0.0.1", () => {
  process.stdout.write(`Phoenix maintenance proxy listening on 127.0.0.1:${PROXY_PORT}; upstream ${APP_HOST}:${APP_PORT}\n`);
});
