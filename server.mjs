import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { DatabaseSync } from "node:sqlite";
import { promised, sections } from "./public/menus.js";

const port = Number(process.env.PORT) || 3000;
const folder = process.env.RAILWAY_VOLUME_MOUNT_PATH || "data";
mkdirSync(folder, { recursive: true });
const db = new DatabaseSync(join(folder, "noel.sqlite"));
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS extras (id TEXT PRIMARY KEY, section TEXT NOT NULL, label TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS already (item TEXT PRIMARY KEY);
  CREATE TABLE IF NOT EXISTS bringing (
    item TEXT NOT NULL, person TEXT NOT NULL, name TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '', PRIMARY KEY (item, person)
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

const fixedItems = new Set(sections.flatMap((s) => s.items.map(([id]) => id)));
const sectionIds = new Set(sections.map((s) => s.id));
const count = (table) => db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n;

function state() {
  return {
    release,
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

const isKnown = (item) =>
  fixedItems.has(item) ||
  (typeof item === "string" && Boolean(db.prepare("SELECT 1 FROM extras WHERE id = ?").get(item)));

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
  "/api/already"({ item, on }) {
    if (!isKnown(item)) throw new Refusal("Cette ligne n’existe plus.");
    if (on) db.prepare("INSERT INTO already (item) VALUES (?) ON CONFLICT DO NOTHING").run(item);
    else {
      db.prepare("DELETE FROM already WHERE item = ?").run(item);
      dropUnusedExtra(item);
    }
  },
  "/api/toggle"({ item, name, on }) {
    const person = clean(name, 24);
    if (!isKnown(item) || !person) throw new Refusal("Cette ligne n’existe plus.");
    if (on) {
      if (count("bringing") >= 1000) throw new Refusal("La liste est pleine.");
      addPerson.run(item, keyOf(person), person);
      return;
    }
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
  },
};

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

const server = createServer(async (request, response) => {
  const send = (status, body, type = "application/json") => {
    response.writeHead(status, {
      "Content-Type": type,
      "Cache-Control": type === "application/json" ? "no-store" : "no-cache",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(request.method === "HEAD" ? undefined : body);
  };
  const json = (status, data) => send(status, JSON.stringify(data));
  try {
    const path = request.url.split("?")[0];
    if (request.method === "GET" || request.method === "HEAD") {
      if (path === "/api/state") return json(200, state());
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
    const action = Object.hasOwn(actions, path) && request.method === "POST" && actions[path];
    if (!action) return json(404, { message: "Action inconnue." });
    const origin = request.headers.origin;
    if (
      !origin ||
      new URL(origin).host !== request.headers.host ||
      !/^application\/json\b/.test(request.headers["content-type"] || "")
    )
      return json(403, { message: "Origine non autorisée." });
    request.setEncoding("utf8");
    let body = "";
    for await (const chunk of request) {
      body += chunk;
      if (body.length > 2000) return json(413, { message: "Texte trop long." });
    }
    action(Object(JSON.parse(body)));
    json(200, state());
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
