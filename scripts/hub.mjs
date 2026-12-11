// Village hub for the simulation: serves the built app (./out) and a tiny SOS API.
// Run on the laptop: `npm run hub`, then open http://<laptop-ip>:8080/en/control/
// Phones on the same Wi-Fi open http://<laptop-ip>:8080/en/sos/ (the Wi-Fi stands in for LoRa).
// Records are kept in hub-data/sos.json so a restart keeps the queue.
import { createServer } from "node:http";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { networkInterfaces } from "node:os";

const root = join(process.cwd(), "out");
const dataDir = join(process.cwd(), "hub-data");
const dataFile = join(dataDir, "sos.json");
const port = Number(process.env.PORT ?? 8080);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json", ".txt": "text/plain",
};
const PACKET = /^SL1\|[SDT]\|[A-Z0-9]{1,12}\|-?\d{1,3}\.\d{6}\|-?\d{1,3}\.\d{6}\|\d+\|\d{8}T\d{6}Z\|\d{1,2}\|[01]\|(\d{1,3}|-)\|[\w-]{1,8}$/;
const REPLY = /^SLR\|[A-Z0-9]{1,12}\|[\d,]*\|\d{8}T\d{6}Z$/;
const CHANNELS = new Set(["navic", "satellite", "lora", "beacon", "phone"]);

let records = [];
try {
  records = JSON.parse(await readFile(dataFile, "utf8"));
} catch {
  records = [];
}
const save = async () => {
  await mkdir(dataDir, { recursive: true });
  await writeFile(dataFile, JSON.stringify(records.slice(-500), null, 1));
};
const idOf = (p) => p.split("|")[2];

// The app's dev server (another port) uses this hub too, so the API allows other origins.
// It holds simulation data only and runs on the laptop's own network.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
const json = (res, status, body) => res.writeHead(status, { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" }).end(JSON.stringify(body));
const readBody = (req) =>
  new Promise((resolve) => {
    let s = "";
    req.on("data", (c) => (s.length < 4096 ? (s += c) : req.destroy()));
    req.on("end", () => {
      try {
        resolve(JSON.parse(s));
      } catch {
        resolve(null);
      }
    });
  });

async function api(req, res, url) {
  const path = url.pathname.slice("/hub/api/".length);
  if (req.method === "OPTIONS") return void res.writeHead(204, CORS).end();
  if (path === "ping") return json(res, 200, { hub: true });
  if (path === "sos" && req.method === "GET") return json(res, 200, records);
  if (path === "sos" && req.method === "POST") {
    const b = await readBody(req);
    if (!b || !PACKET.test(b.packet ?? "") || !CHANNELS.has(b.channel)) return json(res, 400, { ok: false });
    records = records.filter((r) => idOf(r.packet) !== idOf(b.packet));
    records.push({ packet: b.packet, channel: b.channel, receivedAt: Date.now() });
    await save();
    console.log(`SOS received: ${b.packet}`);
    return json(res, 200, { ok: true });
  }
  if (path === "reply" && req.method === "POST") {
    const b = await readBody(req);
    if (!b || !REPLY.test(b.reply ?? "") || b.reply.split("|")[1] !== b.sosId) return json(res, 400, { ok: false });
    records = records.map((r) => (idOf(r.packet) === b.sosId ? { ...r, reply: b.reply } : r));
    await save();
    console.log(`Reply sent: ${b.reply}`);
    return json(res, 200, { ok: true });
  }
  if (path === "reply" && req.method === "GET") {
    const id = url.searchParams.get("id");
    return json(res, 200, { reply: records.find((r) => idOf(r.packet) === id)?.reply ?? null });
  }
  return json(res, 404, { ok: false });
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (url.pathname.startsWith("/hub/api/")) {
    // Log calls from other devices, so a phone that cannot reach the hub is easy to spot.
    const from = req.socket.remoteAddress ?? "";
    if (!/^(::1|127\.|::ffff:127\.)/.test(from)) console.log(`${new Date().toLocaleTimeString()} ${req.method} ${url.pathname} from ${from}`);
    return api(req, res, url).catch(() => json(res, 500, { ok: false }));
  }
  let path = normalize(join(root, decodeURIComponent(url.pathname)));
  if (!path.startsWith(root)) return void res.writeHead(403).end();
  let status = 200;
  try {
    if ((await stat(path)).isDirectory()) path = join(path, "index.html");
  } catch {
    path = join(root, "404.html");
    status = 404;
  }
  try {
    const body = await readFile(path);
    res.writeHead(status, { "Content-Type": TYPES[extname(path)] ?? "application/octet-stream", "Cache-Control": path.endsWith("sw.js") ? "no-cache" : "public, max-age=0" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, "0.0.0.0", () => {
  console.log(`Village hub (simulation) on http://localhost:${port}/en/control/`);
  // The address to type into the Android app ("Village hub address"), one per network card.
  for (const list of Object.values(networkInterfaces()))
    for (const a of list ?? []) if (a.family === "IPv4" && !a.internal) console.log(`  On the phone, hub address: ${a.address}:${port}`);
});
