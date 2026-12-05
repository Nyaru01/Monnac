import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { readFile, unlink, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { DatabaseSync } from "node:sqlite";
import { promised, sections } from "./public/menus.js";

const port = Number(process.env.PORT) || 3000;
const folder = process.env.RAILWAY_VOLUME_MOUNT_PATH || "data";
const photoFolder = join(folder, "photos");
const backupFolder = join(folder, "sauvegardes");
for (const path of [folder, photoFolder, backupFolder]) mkdirSync(path, { recursive: true });
const db = new DatabaseSync(join(folder, "noel.sqlite"));
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS extras (id TEXT PRIMARY KEY, section TEXT NOT NULL, label TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS already (item TEXT PRIMARY KEY);
  CREATE TABLE IF NOT EXISTS bringing (
    item TEXT NOT NULL, person TEXT NOT NULL, name TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '', PRIMARY KEY (item, person)
  );
  CREATE TABLE IF NOT EXISTS history (
    at INTEGER NOT NULL, who TEXT NOT NULL, action TEXT NOT NULL,
    item TEXT NOT NULL, label TEXT NOT NULL, target TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS photos (
    id TEXT PRIMARY KEY, person TEXT NOT NULL, name TEXT NOT NULL,
    at INTEGER NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL
  );
`);

// Vero, VERO and Véro are the same person.
const keyOf = (name) =>
  name.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr-FR");
const addPerson = db.prepare(
  "INSERT INTO bringing (item, person, name) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
);
// Lists created before notes existed.
if (!db.prepare("PRAGMA table_info(bringing)").all().some((column) => column.name === "note"))
  db.exec("ALTER TABLE bringing ADD COLUMN note TEXT NOT NULL DEFAULT ''");
// Seed once: user_version remembers it even if the promise is withdrawn later.
if (db.prepare("PRAGMA user_version").get().user_version === 0) {
  for (const [item, name] of promised) addPerson.run(item, keyOf(name), name);
  db.exec("PRAGMA user_version = 1");
}

const fixedLabels = new Map(sections.flatMap((s) => s.items));
const sectionIds = new Set(sections.map((s) => s.id));
const count = (table) => db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n;

// A copy of the list every night, the last two weeks kept, so a bad day can be undone.
function backUp() {
  const day = new Date().toISOString().slice(0, 10);
  const file = join(backupFolder, "noel-" + day + ".sqlite");
  if (existsSync(file)) return;
  try {
    db.exec(`VACUUM INTO '${file.replaceAll("'", "''")}'`);
    const copies = readdirSync(backupFolder).filter((name) => name.endsWith(".sqlite")).sort();
    for (const old of copies.slice(0, -14)) rmSync(join(backupFolder, old));
    console.log("Sauvegarde " + day);
  } catch (error) {
    console.error("Sauvegarde impossible", error.message);
  }
}
backUp();
setInterval(backUp, 3600000).unref();

// Who has the page open: each device sends a random id with its regular check (every 10 s while visible).
const seen = new Map();
function online(id) {
  const now = Date.now();
  if (id && /^[a-z0-9]{8,32}$/.test(id) && (seen.has(id) || seen.size < 1000)) seen.set(id, now);
  for (const [one, at] of seen) if (now - at > 30000) seen.delete(one);
  return seen.size;
}

function state(id) {
  return {
    release,
    online: online(id),
    already: db.prepare("SELECT item FROM already").all().map((row) => row.item),
    extras: db.prepare("SELECT id, section, label FROM extras ORDER BY rowid").all(),
    bringing: db.prepare("SELECT item, name, note FROM bringing ORDER BY rowid").all(),
  };
}

function clean(value, max) {
  if (typeof value !== "string") return "";
  const text = value.replace(/\s+/g, " ").trim();
  return text.length <= max ? text : "";
}

class Refusal extends Error {}

const labelOf = (item) =>
  fixedLabels.get(item) ||
  (typeof item === "string" && db.prepare("SELECT label FROM extras WHERE id = ?").get(item)?.label) ||
  "";
const isKnown = (item) => Boolean(labelOf(item));

// Who changed what, so that a mistake can be put back. The newest 2000 lines are kept.
function remember(who, action, item, target = "") {
  db.prepare("INSERT INTO history (at, who, action, item, label, target) VALUES (?, ?, ?, ?, ?, ?)").run(
    Date.now(),
    clean(who, 24),
    action,
    item,
    labelOf(item),
    target,
  );
  db.exec("DELETE FROM history WHERE rowid <= (SELECT max(rowid) - 2000 FROM history)");
}

// An added line disappears once nobody brings it and it is not there either.
function dropUnusedExtra(item) {
  db.prepare(
    `DELETE FROM extras WHERE id = ?
      AND NOT EXISTS (SELECT 1 FROM bringing WHERE item = extras.id)
      AND NOT EXISTS (SELECT 1 FROM already WHERE item = extras.id)`,
  ).run(item);
}

const actions = {
  // What is already there needs nobody's name.
  "/api/already"({ item, on, by }) {
    if (!isKnown(item)) throw new Refusal("Cette ligne n’existe plus.");
    const present = Boolean(db.prepare("SELECT 1 FROM already WHERE item = ?").get(item));
    if (on === present) return;
    remember(by, on ? "already" : "unalready", item);
    if (on) db.prepare("INSERT INTO already (item) VALUES (?)").run(item);
    else {
      db.prepare("DELETE FROM already WHERE item = ?").run(item);
      dropUnusedExtra(item);
    }
  },
  "/api/toggle"({ item, name, on, by }) {
    const person = clean(name, 24);
    if (!isKnown(item) || !person) throw new Refusal("Cette ligne n’existe plus.");
    const row = db.prepare("SELECT name FROM bringing WHERE item = ? AND person = ?").get(item, keyOf(person));
    if (on) {
      if (row) return;
      if (count("bringing") >= 1000) throw new Refusal("La liste est pleine.");
      remember(by || person, "bring", item, person);
      addPerson.run(item, keyOf(person), person);
      return;
    }
    if (!row) return;
    remember(by || person, "unbring", item, row.name);
    db.prepare("DELETE FROM bringing WHERE item = ? AND person = ?").run(item, keyOf(person));
    dropUnusedExtra(item);
  },
  "/api/note"({ item, name, note }) {
    const text = clean(note, 40);
    if (note && typeof note === "string" && note.trim() && !text)
      throw new Refusal("40 lettres maximum pour la précision.");
    db.prepare("UPDATE bringing SET note = ? WHERE item = ? AND person = ?").run(
      text,
      String(item),
      keyOf(clean(name, 24)),
    );
  },
  "/api/add"({ section, label, name }) {
    const text = clean(label, 60);
    const person = clean(name, 24);
    if (!sectionIds.has(section) || !text || !person)
      throw new Refusal("Écris ce que tu apportes, en 60 lettres maximum.");
    if (count("extras") >= 200) throw new Refusal("La liste est pleine.");
    const id = randomUUID();
    db.prepare("INSERT INTO extras (id, section, label) VALUES (?, ?, ?)").run(id, section, text);
    addPerson.run(id, keyOf(person), person);
    remember(person, "add", id, person);
  },
  async "/api/photo-delete"({ id, name }) {
    const person = clean(name, 24);
    const photo = typeof id === "string" && db.prepare("SELECT person FROM photos WHERE id = ?").get(id);
    if (!photo || !person || photo.person !== keyOf(person))
      throw new Refusal("Seule la personne qui l’a ajoutée peut retirer cette photo.");
    db.prepare("DELETE FROM photos WHERE id = ?").run(id);
    await unlink(join(photoFolder, id + ".jpg")).catch(() => {});
  },
};

// A plain-ASCII word for file names: "Véro" becomes "vero".
const fileWord = (name = "") => name.normalize("NFD").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "photo";

// Every photo of the album in one zip, written as it goes so memory stays small.
// The photos are already compressed, so they are stored as they are.
const crcTable = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
async function sendZip(response, headOnly) {
  const rows = photoList().slice().reverse();
  response.writeHead(200, {
    "Content-Type": "application/zip",
    "Content-Disposition": 'attachment; filename="monnac-noel-2026.zip"',
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  if (headOnly) return response.end();
  const write = (chunk) => (response.write(chunk) ? null : new Promise((resolve) => response.once("drain", resolve)));
  const central = [];
  let offset = 0;
  for (const [index, row] of rows.entries()) {
    const data = await readFile(join(photoFolder, row.id + ".jpg")).catch(() => null);
    if (!data) continue;
    const name = Buffer.from(`${String(index + 1).padStart(3, "0")}-${fileWord(row.name)}.jpg`);
    const crc = crc32(data);
    const when = new Date(row.at);
    const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1);
    const date = ((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(10, 4); local.writeUInt16LE(time, 10); local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(10, 4); entry.writeUInt16LE(10, 6); entry.writeUInt16LE(time, 12); entry.writeUInt16LE(date, 14);
    entry.writeUInt32LE(crc, 16); entry.writeUInt32LE(data.length, 20); entry.writeUInt32LE(data.length, 24); entry.writeUInt16LE(name.length, 28); entry.writeUInt32LE(offset, 42);
    central.push(entry, name);
    await write(Buffer.concat([local, name]));
    await write(data);
    offset += 30 + name.length + data.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10);
  end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  await write(directory);
  response.end(end);
}

const photoList = () =>
  db.prepare("SELECT id, name, at, width, height FROM photos ORDER BY at DESC").all();
const historyList = () =>
  db.prepare("SELECT at, who, action, item, label, target FROM history ORDER BY rowid DESC LIMIT 60").all();

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};
const files = [
  "index.html", "style.css", "app.js", "menus.js", "food.js", "landscape.js", "bauble.js", "sw.js", "manifest.webmanifest",
  "monnac-hiver.jpg", "fonts/dm-sans.woff2", "fonts/OFL-DM-Sans.txt",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png",
];
const assets = new Map(
  files.map((file) => {
    const body = readFileSync(new URL("public/" + file, import.meta.url));
    const tag = '"' + createHash("sha256").update(body).digest("hex").slice(0, 20) + '"';
    const type = types[extname(file)];
    // Pictures and fonts are compressed already.
    const small = /text|manifest/.test(type) ? gzipSync(body) : null;
    return ["/" + file, { type, body, small, tag }];
  }),
);
assets.set("/", assets.get("/index.html"));
// Changes whenever a file of the site changes: open pages compare it with their own.
const release = createHash("sha256").update([...assets.values()].map((asset) => asset.tag).join()).digest("hex").slice(0, 12);

async function readBody(request, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const server = createServer(async (request, response) => {
  const send = (status, body, type = "application/json", cache) => {
    response.writeHead(status, {
      "Content-Type": type,
      "Cache-Control": cache || (type === "application/json" ? "no-store" : "no-cache"),
      "X-Content-Type-Options": "nosniff",
    });
    response.end(request.method === "HEAD" ? undefined : body);
  };
  const json = (status, data) => send(status, JSON.stringify(data));
  try {
    const path = request.url.split("?")[0];
    if (request.method === "GET" || request.method === "HEAD") {
      if (path === "/api/state") return json(200, state(new URL(request.url, "http://x").searchParams.get("vu")));
      if (path === "/api/history") return json(200, historyList());
      if (path === "/api/photos") return json(200, photoList());
      if (path === "/photos/monnac-noel-2026.zip") return await sendZip(response, request.method === "HEAD");
      const picture = path.match(/^\/photos\/([0-9a-f-]{36})\.jpg$/);
      if (picture) {
        const body = await readFile(join(photoFolder, picture[1] + ".jpg")).catch(() => null);
        if (!body) return json(404, { message: "Photo introuvable." });
        if (request.url.includes("?telecharger")) {
          const row = photoList().find((one) => one.id === picture[1]);
          response.setHeader("Content-Disposition", `attachment; filename="monnac-${fileWord(row?.name)}-${picture[1].slice(0, 8)}.jpg"`);
        }
        return send(200, body, "image/jpeg", "public, max-age=31536000, immutable");
      }
      const asset = assets.get(path);
      if (!asset) return json(404, { message: "Page introuvable." });
      if (asset.type.startsWith("text/html")) {
        // Message apps need absolute addresses to show a preview of the link.
        const host = /^[\w.:-]+$/.test(request.headers.host || "") ? request.headers.host : "localhost";
        const scheme = request.headers["x-forwarded-proto"] === "https" ? "https" : "http";
        return send(200, asset.body.toString().replaceAll("__ORIGIN__", scheme + "://" + host).replace("__RELEASE__", release), asset.type);
      }
      response.setHeader("ETag", asset.tag);
      if (request.headers["if-none-match"] === asset.tag) {
        response.writeHead(304, { "Cache-Control": "no-cache" });
        return response.end();
      }
      if (asset.small) {
        response.setHeader("Vary", "Accept-Encoding");
        if (/\bgzip\b/.test(request.headers["accept-encoding"] || "")) {
          response.setHeader("Content-Encoding", "gzip");
          return send(200, asset.small, asset.type);
        }
      }
      return send(200, asset.body, asset.type);
    }
    const origin = request.headers.origin;
    if (request.method !== "POST" || !origin || new URL(origin).host !== request.headers.host)
      return json(403, { message: "Origine non autorisée." });
    const kind = request.headers["content-type"] || "";

    // Photos arrive already shrunk by the phone: one JPEG per request.
    if (path === "/api/photo") {
      const name = clean(decodeURIComponent(request.headers["x-name"] || ""), 24);
      const width = Number(request.headers["x-width"]);
      const height = Number(request.headers["x-height"]);
      if (!/^image\/jpeg\b/.test(kind) || !name || !(width > 0 && width <= 4000 && height > 0 && height <= 4000))
        return json(400, { message: "Cette image n’a pas pu être lue." });
      if (count("photos") >= 800) return json(400, { message: "L’album est plein." });
      const body = await readBody(request, 4 * 1024 * 1024);
      if (!body) return json(413, { message: "Cette photo est trop lourde." });
      if (body[0] !== 0xff || body[1] !== 0xd8 || body[2] !== 0xff)
        return json(400, { message: "Cette image n’a pas pu être lue." });
      const id = randomUUID();
      await writeFile(join(photoFolder, id + ".jpg"), body);
      db.prepare("INSERT INTO photos (id, person, name, at, width, height) VALUES (?, ?, ?, ?, ?, ?)").run(
        id, keyOf(name), name, Date.now(), Math.round(width), Math.round(height),
      );
      return json(200, photoList());
    }

    const action = Object.hasOwn(actions, path) && actions[path];
    if (!action) return json(404, { message: "Action inconnue." });
    if (!/^application\/json\b/.test(kind)) return json(403, { message: "Origine non autorisée." });
    const body = await readBody(request, 2000);
    if (!body) return json(413, { message: "Texte trop long." });
    await action(Object(JSON.parse(body.toString("utf8"))));
    json(200, path === "/api/photo-delete" ? photoList() : state());
  } catch (error) {
    if (error instanceof Refusal || error instanceof SyntaxError)
      return json(400, { message: error instanceof Refusal ? error.message : "Demande illisible." });
    console.error(error);
    json(500, { message: "Petit souci, réessaie dans un instant." });
  }
});
server.listen(port, () => console.log("Noël à Monnac sur le port " + port));
process.on("SIGTERM", () => {
  db.close();
  process.exit(0);
});
