import { drift, moment, picture } from "./food.js";
import { sections } from "./menus.js";

const $ = (id) => document.getElementById(id);
// Vero, VERO and Véro are the same person.
const keyOf = (name) =>
  name.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr-FR");
const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => escapes[c]);

let state = { already: [], extras: [], bringing: [] };
let loaded = false;
let busy = 0;
let me = "";
try {
  me = localStorage.getItem("prenom") || "";
} catch {
  // Private browsing: the name is simply asked again next time.
}

const rowsFor = (item) => state.bringing.filter((row) => row.item === item);
const isThere = (item) => state.already.includes(item);
const isFound = (item) => isThere(item) || rowsFor(item).length > 0;
const isMe = (name) => me && keyOf(name) === keyOf(me);

const colors = [
  "#b8440f", "#17664f", "#2c5ca8", "#8a3a7a", "#855600", "#b03052",
  "#3d6b1f", "#56489e", "#0f6f83", "#7a4a34", "#4f5b6e", "#9c2f2f",
];

// Short marks that tell people apart: V alone, but Ve, Vi, Va and Vn when four names share the V.
function marksFor(names) {
  const marks = new Map();
  const taken = new Set();
  const initial = (name) => keyOf([...name.normalize("NFC")][0]);
  for (const name of names) {
    const letters = [...keyOf(name)];
    const same = names.filter((other) => initial(other) === initial(name));
    const first = [...name.normalize("NFC")][0].toLocaleUpperCase("fr-FR");
    const options = same.length < 2 ? [first] : [...letters.slice(1).map((letter) => (letter.trim() && letter !== "-" && letter !== "'" ? first + letter : first)), first];
    // Prefer a letter that the others do not have at the same place.
    const clear = options.find(
      (mark, at) => !taken.has(mark) && same.every((other) => other === name || [...keyOf(other)][at + 1] !== letters[at + 1]),
    );
    let mark = clear || options.find((option) => !taken.has(option));
    for (let n = 2; !mark; n++) if (!taken.has(first + n)) mark = first + n;
    taken.add(mark);
    marks.set(keyOf(name), mark);
  }
  return marks;
}

// Everyone's colour and mark, worked out together so that they differ.
let cachedPeople = new Map();
let cachedFor = "";
function identities() {
  const names = [...new Map([...state.bringing.map((row) => row.name), ...(me ? [me] : [])].map((name) => [keyOf(name), name])).values()];
  const signature = names.join("\n");
  if (signature === cachedFor) return cachedPeople;
  cachedFor = signature;
  cachedPeople = new Map();
  const marks = marksFor(names);
  const used = new Set();
  for (const name of names) {
    let sum = 0;
    for (const letter of keyOf(name)) sum = (sum * 31 + letter.codePointAt(0)) % 9973;
    let color = sum % colors.length;
    for (let tries = 0; tries < colors.length && used.has(color); tries++) color = (color + 1) % colors.length;
    used.add(color);
    if (used.size === colors.length) used.clear();
    cachedPeople.set(keyOf(name), {
      color: colors[color],
      mark: marks.get(keyOf(name)),
    });
  }
  return cachedPeople;
}
function bubble(name) {
  const { color, mark } = identities().get(keyOf(name)) || { color: colors[0], mark: [...name][0] };
  return `<span class="bubble" style="background:${color}" aria-hidden="true">${esc(mark)}</span>`;
}

const shown = (name) => (isMe(name) ? "Toi" : name);

// Up to two names are written out; beyond that a pile of bubbles is enough.
function people(rows) {
  if (rows.length < 3)
    return rows
      .map(
        ({ name, note }) =>
          `<span class="person">${bubble(name)}${esc(shown(name))}${note ? ", " + esc(note) : ""}</span>`,
      )
      .join(" ");
  const ordered = [...rows].sort((a, b) => isMe(b.name) - isMe(a.name));
  const others = rows.length - 1;
  return `<span class="person"><span class="pile">${ordered.slice(0, 3).map(({ name }) => bubble(name)).join("")}</span>${esc(shown(ordered[0].name))} et ${others} autres</span>`;
}

function line([id, label]) {
  const rows = rowsFor(id);
  const mine = rows.some((row) => isMe(row.name));
  const there = isThere(id);
  return `<li><button type="button" class="line${mine ? " mine" : there ? " there" : rows.length ? " taken" : ""}"
      data-item="${esc(id)}" aria-pressed="${mine || there}" ${loaded ? "" : "disabled"}>
    <span class="food">${picture(id)}</span>
    <span class="what"><span class="label">${esc(label)}</span>${rows.length || there ? `<span class="people">${there ? '<span class="person">On l’a déjà</span>' : ""}${people(rows)}</span>` : ""}</span>
    <span class="tap" aria-hidden="true"></span><span class="hidden">${mine ? "Tu l’apportes, modifier" : rows.length || there ? "Modifier" : "Personne pour l’instant, choisir"}</span>
  </button></li>`;
}

function itemsOf(section) {
  return [
    ...section.items,
    ...state.extras
      .filter((extra) => extra.section === section.id)
      .map((extra) => [extra.id, extra.label]),
  ];
}

let lightWindows = () => {};
let onlyLeft = false;
let painted = "";
// Lines only celebrate changes once the list has been shown with real data.
let settled = false;
function render() {
  const html = sections
    .map((section) => {
      const items = itemsOf(section);
      const left = items.filter(([id]) => !isFound(id)).length;
      const tally = !loaded ? "" : left ? (left > 1 ? "Il manque " + left + " choses" : "Il manque une chose") : "Tout est trouvé ✓";
      return `<section id="${section.id}" aria-labelledby="t-${section.id}">
      <header>${moment(section.id)}${drift}<p class="when">${section.when}</p>
      <h2 id="t-${section.id}">${section.title}</h2><p class="tally${left ? "" : " full"}">${tally}</p></header>
      ${onlyLeft && !left ? "<p class=\"all-found\">Tout est trouvé pour ce repas.</p>" : `<ul>${items.filter(([id]) => !onlyLeft || !isFound(id)).map(line).join("")}</ul>`}
      <button type="button" class="more" data-add="${section.id}" ${loaded ? "" : "disabled"}>+ Ajouter autre chose</button>
    </section>`;
    })
    .join("");
  if (html !== painted) {
    const focused = document.activeElement?.dataset?.item;
    // Remember how each line and tally looked, so whatever just changed can celebrate.
    const before = new Map([...document.querySelectorAll("#sections [data-item]")].map((one) => [one.dataset.item, one.className + one.querySelector(".people")?.textContent]));
    const tallies = new Map([...document.querySelectorAll("#sections section")].map((one) => [one.id, one.querySelector(".tally").textContent]));
    $("sections").innerHTML = painted = html;
    if (before.size && settled && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const one of document.querySelectorAll("#sections [data-item]")) {
        const was = before.get(one.dataset.item);
        if (was === undefined) one.classList.add("arrived");
        else if (was !== one.className + one.querySelector(".people")?.textContent) one.classList.add(/mine|there|taken/.test(one.className) ? "won" : "lost");
      }
      for (const one of document.querySelectorAll("#sections section")) {
        const was = tallies.get(one.id);
        if (was && was !== one.querySelector(".tally").textContent) one.querySelector(".tally").classList.add("bump");
      }
    }
    if (focused)
      document
        .querySelector(`[data-item="${CSS.escape(focused)}"]`)
        ?.focus({ preventScroll: true });
  }
  if (loaded) settled = true;
  const all = sections.flatMap(itemsOf);
  const done = all.filter(([id]) => isFound(id)).length;
  const text = !loaded
    ? ""
    : done === all.length
      ? "Tout est trouvé, vivement Noël !"
      : `${done} sur ${all.length}`;
  if ($("progress-text").textContent !== text) $("progress-text").textContent = text;
  $("progress").max = all.length;
  $("progress").value = done;
  hangString(all.map(([id]) => isFound(id)));
  greet();
  renderNow();
  lightWindows(loaded ? done / all.length : 0);
  renderFamily();
  $("only-left").hidden = !loaded;
  for (const button of $("only-left").children) {
    const left = Boolean(button.dataset.left);
    button.setAttribute("aria-pressed", left === onlyLeft);
    if (left) button.lastElementChild.textContent = all.length - done;
  }
  $("me").hidden = !me;
  const mine = state.bringing.filter((row) => isMe(row.name)).length;
  $("me").innerHTML = me ? bubble(me) + "<span>Ma liste</span><b>" + mine + "</b>" : "";
}

function familyLists() {
  const lists = new Map();
  for (const row of state.bringing) {
    const key = keyOf(row.name);
    if (!lists.has(key)) lists.set(key, { name: row.name, rows: [] });
    lists.get(key).rows.push(row);
  }
  return [...lists.values()].sort(
    (a, b) => isMe(b.name) - isMe(a.name) || a.name.localeCompare(b.name, "fr"),
  );
}

function renderFamily() {
  $("family").hidden = !loaded || !state.bringing.length;
}
const labels = () => new Map(sections.flatMap(itemsOf).map(([id, label]) => [id, { label }]));
$("family").addEventListener("click", () => {
  const known = labels();
  const left = [...known.keys()].filter((id) => !isFound(id)).length;
  $("mine-title").textContent = "Qui apporte quoi";
  $("mine-list").innerHTML =
    '<ul class="everyone">' +
    familyLists()
      .map(
        ({ name, rows }) =>
          `<li><p>${bubble(name)}${esc(shown(name))}</p><ul>${rows
            .filter(({ item }) => known.has(item))
            .map(({ item, note }) => `<li><span class="food">${picture(item)}</span><span>${esc(known.get(item).label)}${note ? "<small>" + esc(note) + "</small>" : ""}</span></li>`)
            .join("")}</ul></li>`,
      )
      .join("") +
    "</ul>";
  $("change-name").hidden = true;
  $("share-mine").hidden = true;
  $("mine-main").hidden = !left;
  $("mine-main").textContent = left > 1 ? "Voir les " + left + " choses à prendre" : "Voir ce qui reste à prendre";
  $("mine-main").dataset.left = "1";
  $("mine-close").hidden = false;
  $("open-history").hidden = false;
  $("mine").showModal();
  $("mine").focus();
  $("mine").scrollTop = 0;
});
$("mine-main").addEventListener("click", () => {
  if (!$("mine-main").dataset.left) return;
  onlyLeft = true;
  render();
  // Once the sheet has closed and given the focus back.
  $("mine").addEventListener("close", () => setTimeout(() => $(sections[0].id).scrollIntoView(), 60), { once: true });
});
$("only-left").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  onlyLeft = Boolean(button.dataset.left);
  render();
});

function greet() {
  const asked = Number(new URLSearchParams(location.search).get("heure") ?? NaN);
  const hour = asked >= 0 ? asked : new Date().getHours();
  const word = hour < 5 || hour >= 18 ? "Bonsoir" : "Bonjour";
  const text = me ? word + " " + me[0].toLocaleUpperCase("fr-FR") + me.slice(1) : word + " la famille";
  if ($("hello").textContent !== text) $("hello").textContent = text;
}

// One bulb per dish, in the order of the page: it lights up when the dish is found.
let strung = [];
let strungWidth = 0;
function hangString(found) {
  const width = $("string").clientWidth;
  if (!width || (width === strungWidth && found.join() === strung.join())) return;
  const before = width === strungWidth && strung.length ? strung : null;
  const tints = ["#ffd27d", "#ff9a5c", "#fff0c4", "#86d8b5", "#ffaa98"];
  const swags = width > 420 ? 3 : 2;
  const span = width / swags;
  const dip = 20;
  let wire = "M0 8";
  for (let s = 0; s < swags; s++) wire += `Q${(s + 0.5) * span} ${8 + dip * 2} ${(s + 1) * span} 8`;
  const size = Math.min(1.25, width / found.length / 10.4);
  const bulbs = found
    .map((lit, i) => {
      const x = ((i + 0.5) / found.length) * width;
      const t = (x % span) / span;
      const y = 8 + dip * 4 * t * (1 - t);
      const fresh = lit && before && !before[i];
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size.toFixed(2)})"><g class="bulb${lit ? " lit" : ""}${fresh ? " fresh" : ""}" ${lit ? `style="color:${tints[i % tints.length]}"` : ""}><circle r="10" cy="10" class="halo"/><path d="M0 2c5 4 5.500 12 0 16-5.500-4-5-12 0-16Z" class="glass"/><rect x="-2" y="-1.500" width="4" height="4.500" rx="1" class="cap"/></g></g>`;
    })
    .join("");
  $("string").innerHTML = `<svg width="${width}" height="58"><path d="${wire}" class="wire"/>${bulbs}</svg>`;
  strung = found;
  strungWidth = width;
}
new ResizeObserver(() => {
  if ($("string").clientWidth !== strungWidth) render();
}).observe($("string"));

function toast(text, undo) {
  const box = $("toast");
  box.firstElementChild.textContent = text;
  box.lastElementChild.hidden = !undo;
  box.lastElementChild.onclick = () => {
    box.hidden = true;
    undo();
  };
  box.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (box.hidden = true), undo ? 6000 : 3500);
}

// A random id for this device, only to count how many people have the page open.
let device = "";
try {
  device = localStorage.getItem("appareil") || "";
  if (!/^[a-z0-9]{8,32}$/.test(device)) localStorage.setItem("appareil", (device = Math.random().toString(36).slice(2, 12) + Date.now().toString(36)));
} catch {
  device = Math.random().toString(36).slice(2, 12);
}
function showOnline(count) {
  if (!count) return;
  const text = count + " en ligne";
  $("online").hidden = false;
  if ($("online-text").textContent !== text) $("online-text").textContent = text;
  $("online").title = count > 1 ? count + " personnes ont la page ouverte en ce moment" : "Tu es seul sur la page en ce moment";
}

async function call(path, data) {
  const response = await fetch("/api/" + path, {
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
    ...(data && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  }).catch(() => {
    throw new Error("Pas de connexion, réessaie dans un instant.");
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message);
  return result;
}

let latest = 0;
async function refresh(back = false) {
  if (busy || document.hidden) return;
  // Only the newest answer counts: an older one must not undo it.
  const turn = ++latest;
  try {
    const next = await call("state?vu=" + device);
    showOnline(next.online);
    if (busy || turn !== latest) return;
    const news = loaded ? newsIn(next) : [];
    state = next;
    const first = !loaded;
    loaded = true;
    if (first) setTimeout(greetVisitor, 600);
    $("offline").hidden = true;
    render();
    tell(news);
    updateIfQuiet(back);
  } catch {
    $("offline").hidden = false;
  }
  render();
}

// A newer version of the site is online: reload, but never under someone's fingers.
const release = document.querySelector('meta[name="release"]').content;
let lastTouch = Date.now();
for (const type of ["pointerdown", "keydown", "scroll"])
  addEventListener(type, () => (lastTouch = Date.now()), { passive: true });
function updateIfQuiet(back) {
  if (!state.release || state.release === release) return;
  if (busy || document.hidden || document.querySelector("dialog[open]") || !$("toast").hidden) return;
  if (!back && Date.now() - lastTouch < 20000) return;
  try {
    // Once per version, so that a reload can never loop.
    if (sessionStorage.getItem("release") === state.release) return;
    sessionStorage.setItem("release", state.release);
  } catch {
    return;
  }
  location.reload();
}

// What the others have just noted, told once and shown on the line itself.
function newsIn(next) {
  const seen = new Set(state.bringing.map((row) => row.item + " " + keyOf(row.name)));
  return [
    ...next.bringing
      .filter((row) => !isMe(row.name) && !seen.has(row.item + " " + keyOf(row.name)))
      .map((row) => ({ item: row.item, who: row.name + " apporte : " })),
    ...next.already
      .filter((item) => !state.already.includes(item))
      .map((item) => ({ item, who: "On a déjà : " })),
  ];
}
function tell(news) {
  const known = labels();
  const fresh = news.filter(({ item }) => known.has(item));
  if (!fresh.length) return;
  for (const { item } of fresh)
    document
      .querySelector(`[data-item="${CSS.escape(item)}"]`)
      ?.animate([{ backgroundColor: "#ffc98f99" }, { backgroundColor: "#ffc98f00" }], { duration: 2600, easing: "ease-in" });
  if (!$("toast").hidden || document.querySelector("dialog[open]")) return;
  toast(fresh.length === 1 ? fresh[0].who + known.get(fresh[0].item).label : fresh.length + " nouveautés dans la liste");
}

async function send(path, data) {
  busy++;
  latest++;
  try {
    const next = await call(path, data);
    if (busy === 1) state = next;
  } catch (error) {
    toast(error.message);
  } finally {
    busy--;
  }
  render();
  refresh();
}

// mode "welcome": first visit, a name is required. "check": a name is stored but was never confirmed.
let nameLocked = false;
$("who").addEventListener("cancel", (event) => {
  if (nameLocked) event.preventDefault();
});
function askName(mode = "") {
  nameLocked = Boolean(mode);
  $("who-title").textContent = mode === "welcome" ? "Qui es-tu ?" : mode === "check" ? "Tu es bien " + me + " ?" : "C’est qui ?";
  $("who-help").textContent = mode === "check" ? "Ce téléphone est enregistré à ce prénom." : "Pour que la famille sache qui apporte quoi.";
  $("who-yes").hidden = mode !== "check";
  $("who-yes").textContent = "Oui, je suis " + me;
  $("who-cancel").hidden = Boolean(mode);
  $("known").hidden = mode === "check";
  $("who-label").textContent = mode === "check" ? "Non ? Écris ton prénom" : mode === "welcome" && state.bringing.length ? "Ou écris ton prénom" : "Ton prénom";
  const known = [...new Map(state.bringing.map((row) => [keyOf(row.name), row.name])).values()];
  $("known").innerHTML = known
    .sort((a, b) => a.localeCompare(b, "fr"))
    .map((name) => `<button type="button" data-name="${esc(name)}">${bubble(name)}${esc(name)}</button>`)
    .join("");
  $("who-name").value = "";
  $("who").showModal();
  return new Promise((resolve) => {
    $("who").addEventListener("close", () => resolve($("who").returnValue), { once: true });
  });
}

async function ensureName(force, mode = "") {
  if (me && !force) return true;
  $("who").returnValue = "";
  const name = await askName(mode);
  if (!name) return false;
  // Keep the spelling already in the list.
  const known = state.bringing.filter((row) => keyOf(row.name) === keyOf(name));
  me = known[0]?.name || name;
  try {
    localStorage.setItem("prenom", me);
    localStorage.setItem("prenom-ok", "1");
  } catch {
    // Nothing else to do: the name lasts until the page is closed.
  }
  render();
  if (known.length)
    toast("Te voilà, " + me + ". Tu apportes déjà " + known.length + (known.length > 1 ? " choses." : " chose."));
  return true;
}

$("who-yes").addEventListener("click", () => $("who").close(me));
// Ask once who is holding this phone, before anything else.
function greetVisitor() {
  let confirmed = false;
  try {
    confirmed = localStorage.getItem("prenom-ok") === "1";
  } catch {
    confirmed = true;
  }
  if (confirmed || document.querySelector("dialog[open]")) return;
  ensureName(true, me ? "check" : "welcome");
}
$("known").addEventListener("click", (event) => {
  const name = event.target.closest("button")?.dataset.name;
  if (name) $("who").close(name);
});
$("who-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("who-name").value.replace(/\s+/g, " ").trim();
  if (name) $("who").close(name[0].toLocaleUpperCase("fr-FR") + name.slice(1));
});
document.querySelectorAll("[data-close]").forEach((button) =>
  button.addEventListener("click", () => button.closest("dialog").close("")),
);
function openMine() {
  const known = labels();
  const rows = state.bringing.filter((row) => isMe(row.name) && known.has(row.item));
  $("mine-list").innerHTML = rows.length
    ? "<ul>" +
      rows
        .map(({ item, note }) => {
          const { label } = known.get(item);
          return `<li><span class="food">${picture(item)}</span><label>${esc(label)}
            <input data-note="${esc(item)}" maxlength="40" value="${esc(note || "")}" placeholder="Combien ?" autocomplete="off" enterkeyhint="done" /></label><button type="button" data-drop="${esc(item)}" aria-label="Retirer ${esc(label)}">Retirer</button></li>`;
        })
        .join("") +
      "</ul>"
    : "<p>Tu n’as encore rien choisi. Touche un plat dans la liste.</p>";
  $("mine-title").textContent = "Ma liste";
  $("mine-main").hidden = false;
  $("mine-main").textContent = "D’accord";
  delete $("mine-main").dataset.left;
  $("mine-close").hidden = true;
  $("open-history").hidden = true;
  $("share-mine").hidden = !rows.length;
  $("change-name").hidden = false;
  $("change-name").textContent = "Je ne suis pas " + me;
  $("mine").showModal();
  $("mine").focus();
}
$("me").addEventListener("click", openMine);
$("mine-list").addEventListener("change", (event) => {
  const { note } = event.target.dataset;
  if (note) send("note", { item: note, name: me, note: event.target.value });
});
$("mine-list").addEventListener("click", (event) => {
  const { drop } = event.target.closest("[data-drop]")?.dataset || {};
  if (!drop) return;
  const { label } = labels().get(drop);
  $("mine").close();
  setBringing(drop, label, false, me);
});
$("share-mine").addEventListener("click", async () => {
  const known = labels();
  const text =
    "J’apporte à Monnac :\n" +
    state.bringing
      .filter((row) => isMe(row.name) && known.has(row.item))
      .map(({ item, note }) => "• " + known.get(item).label + (note ? " (" + note + ")" : ""))
      .join("\n");
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      $("mine").close();
      toast("Ta liste est copiée.");
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      $("mine").close();
      toast("La liste n’a pas pu être partagée.");
    }
  }
});
$("change-name").addEventListener("click", () => {
  $("mine").close();
  ensureName(true);
});

$("sections").addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { item, add } = button.dataset;
  if (!item && !add) return;
  const label = item && button.querySelector(".label").textContent;
  if (item) return choose(item, label);
  if (!(await ensureName())) return;
  {
    const section = sections.find(({ id }) => id === add);
    $("add-form").dataset.section = add;
    $("add-where").textContent = section.title + ", " + section.when.toLocaleLowerCase("fr-FR");
    $("add-label").value = "";
    return $("add").showModal();
  }
});

// One sheet per line: who brings it, a way out for each, and what can be added.
async function choose(item, label) {
  const rows = rowsFor(item);
  const mine = rows.some((row) => isMe(row.name));
  const there = isThere(item);
  $("choice-title").textContent = label;
  const meal = sections.find((section) => itemsOf(section).some(([id]) => id === item));
  $("choice-where").textContent = meal ? meal.title + " · " + meal.when.toLocaleLowerCase("fr-FR") : "";
  // The sky of the meal, as on its card: same colours, same moon or sun, same snow.
  const card = meal && document.getElementById(meal.id);
  $("choice-scene").style.setProperty("--scene", card ? getComputedStyle(card).getPropertyValue("--scene") : "linear-gradient(112deg, #15224a, #34497f)");
  $("choice-scene").innerHTML = (meal ? moment(meal.id) : "") + drift;
  $("choice-status").textContent = rows.length || there ? "" : "Personne ne l’apporte encore";
  $("choice-people").innerHTML =
    (there ? '<li><span>On l’a déjà</span><button type="button" data-choice="not-already">Retirer</button></li>' : "") +
    rows
      .map(
        ({ name, note }) =>
          `<li>${bubble(name)}<span>${esc(shown(name))}${note ? ", " + esc(note) : ""}</span><button type="button" data-remove="${esc(name)}" aria-label="Retirer ${esc(shown(name))}">Retirer</button></li>`,
      )
      .join("");
  $("choice-food").innerHTML = picture(item);
  const own = rows.find((row) => isMe(row.name));
  $("choice-note").hidden = !mine;
  $("choice-amount").value = own?.note || "";
  $("choice-amount").onchange = () => send("note", { item, name: me, note: $("choice-amount").value });
  $("choice-bring").hidden = mine;
  $("choice-bring-label").textContent = rows.length || there ? "J’en apporte aussi" : "Je l’apporte";
  $("choice-already").hidden = there || mine;
  const answer = await new Promise((resolve) => {
    $("choice").returnValue = "";
    $("choice").addEventListener("close", () => resolve($("choice").returnValue), { once: true });
    $("choice").showModal();
  });
  if (answer === "already") return setAlready(item, label, true);
  if (answer === "not-already") return setAlready(item, label, false);
  if (answer.startsWith("remove:")) return setBringing(item, label, false, answer.slice(7));
  if (answer !== "bring" || !(await ensureName())) return;
  // Choosing a name may reveal that this person already brings it.
  if (rowsFor(item).some((row) => isMe(row.name))) return toast("C’est déjà dans ta liste.");
  setBringing(item, label, true, me);
}
$("choice").addEventListener("click", (event) => {
  const { choice, remove } = event.target.closest("[data-choice], [data-remove]")?.dataset || {};
  if (remove) $("choice").close("remove:" + remove);
  else if (choice) $("choice").close(choice);
});

// When this was the last thing missing, say so and let it snow.
function completes(item) {
  const section = sections.find((one) => itemsOf(one).some(([id]) => id === item));
  if (!section || itemsOf(section).some(([id]) => !isFound(id))) return "";
  if (!calm.matches) confetti();
  return section.title + ", c’est complet ! Dernier trouvé : ";
}
function confetti() {
  for (let i = 0; i < 60; i++) {
    const flake = document.createElement("i");
    flake.className = "bit";
    flake.style.cssText = `left:${Math.random() * 100}vw;top:-12px;width:${5 + Math.random() * 8}px;height:auto;aspect-ratio:1;background:${i % 3 ? "#fff" : colors[i % colors.length]};box-shadow:0 0 3px #22304a40`;
    document.body.append(flake);
    flake.animate(
      [{ translate: "0 0" }, { translate: `${Math.random() * 120 - 60}px 105vh` }],
      { duration: 1800 + Math.random() * 1800, delay: Math.random() * 500, easing: "ease-in", fill: "backwards" },
    ).onfinish = () => flake.remove();
  }
}

function setAlready(item, label, on, undone) {
  state.already = on ? [...state.already, item] : state.already.filter((id) => id !== item);
  const fixed = sections.some((section) => section.items.some(([id]) => id === item));
  render();
  if (on) celebrate(item);
  if (undone) toast("C’est annulé.");
  else
    toast(
      (on ? (completes(item) || "Déjà là : ") : "Remis dans la liste : ") + label,
      (on || fixed) && (() => setAlready(item, label, !on, true)),
    );
  send("already", { item, on, by: me });
}

function setBringing(item, label, on, name, undone, note = "") {
  const same = (row) => row.item === item && keyOf(row.name) === keyOf(name);
  const before = state.bringing.find(same);
  // Show the change at once; the server's answer then confirms it.
  state.bringing = on
    ? [...state.bringing, { item, name, note }]
    : state.bringing.filter((row) => !same(row));
  render();
  if (on) celebrate(item);
  const fixed = sections.some((section) => section.items.some(([id]) => id === item));
  // Removing an added line deletes it, so only fixed lines can be taken back.
  if (undone) toast("C’est annulé.");
  else
    toast(
      on ? (completes(item) || "Merci " + name + " ! Tu apportes : ") + label : "Retiré : " + label,
      (on || fixed) && (() => setBringing(item, label, !on, name, true, before?.note)),
    );
  send("toggle", { item, name, on, by: me }).then(() => {
    if (on && note) send("note", { item, name, note });
  });
}

$("add-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const label = $("add-label").value.trim();
  if (!label) return;
  $("add").close();
  send("add", { section: event.currentTarget.dataset.section, label, name: me });
});

$("jump").innerHTML = sections
  .map(({ id, short, title, when }) => {
    const [top, bottom] = short.split("|");
    return `<a href="#${id}" aria-label="${title}, ${when}"><b>${Number(top) ? top : picture(top)}</b>${bottom}</a>`;
  })
  .join("");

// Highlight the meal being read.
let current = "";
function followScroll() {
  const reached = sections.filter(({ id }) => $(id).getBoundingClientRect().top < 160);
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  // Two columns show several meals at once, so nothing is singled out there.
  const id = innerWidth >= 860 ? "" : atEnd && reached.length ? sections.at(-1).id : reached.at(-1)?.id || "";
  if (id === current) return;
  current = id;
  for (const link of $("jump").children) {
    const on = link.hash === "#" + id;
    link.toggleAttribute("aria-current", on);
  }
}
// "Ma liste" steps aside while reading down, and returns on the way up.
let lastScroll = 0;
addEventListener(
  "scroll",
  () => {
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 40;
    const atTop = scrollY < 90;
    $("cue").classList.toggle("gone", !atTop);
    if (Math.abs(scrollY - lastScroll) < 8 && !atEnd && !atTop) return;
    // At the very top the invitation to scroll takes its place.
    $("me").classList.toggle("aside", atTop || (scrollY > lastScroll && !atEnd));
    lastScroll = scrollY;
  },
  { passive: true },
);
addEventListener("scroll", followScroll, { passive: true });
addEventListener("resize", followScroll);

const calm = matchMedia("(prefers-reduced-motion: reduce)");
function celebrate(item) {
  if (calm.matches) return;
  const line = document.querySelector(`[data-item="${CSS.escape(item)}"]`);
  if (!line) return;
  line.querySelector(".food").animate(
    [{ scale: 1 }, { scale: 1.6, rotate: "-12deg" }, { scale: 0.95, rotate: "6deg" }, { scale: 1 }],
    { duration: 520, easing: "ease-out" },
  );
  const box = line.querySelector(".tap").getBoundingClientRect();
  for (let i = 0; i < 12; i++) {
    const bit = document.createElement("i");
    bit.className = "bit";
    bit.style.cssText = `left:${box.left + box.width / 2}px;top:${box.top + box.height / 2}px;background:${colors[i % colors.length]}`;
    document.body.append(bit);
    const angle = (i / 12) * 6.28;
    const reach = 34 + Math.random() * 30;
    bit.animate(
      [
        { translate: "0 0", opacity: 1 },
        { translate: `${Math.cos(angle) * reach}px ${Math.sin(angle) * reach + 14}px`, opacity: 0 },
      ],
      { duration: 650, easing: "cubic-bezier(.1,.7,.3,1)" },
    ).onfinish = () => bit.remove();
  }
}

// The living landscape is an extra: the photo alone is fine too.
{
  const hero = document.querySelector(".hero");
  const image = hero.querySelector("img");
  import("./landscape.js")
    .then(async ({ startLandscape, setProgress }) => {
      lightWindows = setProgress;
      render();
      await image.decode();
      startLandscape(hero, image, $("orb"), $("sleeps"));
    })
    .catch(() => {});
}

let bauble = null;
let shownSleeps = [];
function sleeps() {
  const now = new Date();
  const nights = Math.round(
    (new Date(2026, 11, 24) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000,
  );
  const [big, small] =
    nights > 0
      ? [nights, nights > 1 ? "dodos" : "dodo"]
      : nights >= -3
        ? ["🎄", "on y est !"]
        : ["👋", "à bientôt"];
  const html = `<b>${big}</b>${small}`;
  if ($("sleeps-count").innerHTML !== html) {
    $("sleeps-count").innerHTML = html;
    shownSleeps = [String(big), small];
    bauble?.setText(...shownSleeps);
    $("sleeps").setAttribute("aria-label", nights > 0 ? big + " " + small + " avant le réveillon" : small);
  }
}

// Pushing the bauble makes it swing hard and lets a few z escape.
$("sleeps").addEventListener("click", () => {
  if (calm.matches || bauble?.wasDragged()) return;
  bauble?.push();
  $("sleeps").animate(
    [24, -19, 14, -10, 7, -4, 2, 0].reduce((frames, angle) => [...frames, { rotate: angle + "deg" }], [{ rotate: "0deg" }]),
    { duration: 2600, easing: "ease-in-out" },
  );
  for (const [i, zed] of $("sleeps").querySelectorAll(".zed").entries())
    zed.animate(
      [
        { opacity: 0, translate: "0 0", scale: 0.6 },
        { opacity: 1, offset: 0.25 },
        { opacity: 0, translate: `${6 + i * 8}px ${-70 - i * 16}px`, scale: 2.2 },
      ],
      { duration: 1700, delay: i * 220, easing: "ease-out" },
    );
});

import("./bauble.js")
  .then(({ startBauble }) => startBauble($("sleeps").querySelector(".globe"), $("sleeps")))
  .then((ready) => {
    bauble = ready;
    bauble?.setText(...shownSleeps);
  })
  .catch(() => {});

// String lights: three swags, hung again whenever the width changes.
function hangLights() {
  const width = $("lights").clientWidth;
  const swags = Math.max(2, Math.round(width / 260));
  const span = width / swags;
  const dip = Math.min(46, span * 0.17);
  const bulbs = ["#ffd98a", "#ff9d5c", "#fff1cf", "#8fd6b8", "#ffb3a0"];
  let wire = `M0 6`;
  let lamps = "";
  let n = 0;
  for (let s = 0; s < swags; s++) {
    wire += `Q${(s + 0.5) * span} ${6 + dip * 2} ${(s + 1) * span} 6`;
    const each = Math.max(5, Math.round(span / 40));
    for (let k = 0; k < each; k++) {
      const t = (k + 0.5) / each;
      const x = (s + t) * span;
      const y = 6 + dip * 4 * t * (1 - t);
      const color = bulbs[n % bulbs.length];
      lamps += `<g style="color:${color};animation-delay:-${((n * 1.7) % 4).toFixed(1)}s"><circle cx="${x}" cy="${y + 12}" r="11" opacity=".28"/><path d="M${x} ${y + 3}c5 4 6 14 0 18c-6-4-5-14 0-18Z"/><rect x="${x - 2}" y="${y - 1}" width="4" height="5" fill="#26334d"/></g>`;
      n++;
    }
  }
  $("lights").innerHTML = `<svg width="${width}" height="${dip + 40}" fill="currentColor"><path d="${wire}" fill="none" stroke="#54658a" stroke-width="1.6"/>${lamps}</svg>`;
}
new ResizeObserver(hangLights).observe($("lights"));

sleeps();
render();
refresh();
setInterval(() => {
  sleeps();
  refresh();
}, 10000);
document.addEventListener("visibilitychange", () => refresh(true));
// Some phones bring a page back from memory without any other signal.
addEventListener("pageshow", (event) => event.persisted && refresh(true));
addEventListener("online", () => refresh());

// Remove the offline cache left by the first version of the site.
navigator.serviceWorker
  ?.getRegistrations()
  .then((registrations) => registrations.forEach((registration) => registration.unregister()))
  .catch(() => {});

// ---------- What changed, and a way back ----------
function ago(at) {
  const minutes = Math.round((Date.now() - at) / 60000);
  if (minutes < 1) return "à l’instant";
  if (minutes < 60) return "il y a " + minutes + " min";
  const hours = Math.round(minutes / 60);
  if (hours < 24) return "il y a " + hours + " h";
  return new Date(at).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" });
}
const historyRows = [];
function historyLine(row, index) {
  const who = row.who ? esc(shown(row.who)) : "Quelqu’un";
  const label = "<b>" + esc(row.label) + "</b>";
  const target = esc(shown(row.target));
  const sentence = {
    bring: row.who && keyOf(row.who) !== keyOf(row.target) ? who + " a noté " + target + " pour " + label : who + " apporte " + label,
    unbring: row.who && keyOf(row.who) !== keyOf(row.target) ? who + " a retiré " + target + " de " + label : who + " n’apporte plus " + label,
    already: who + " a noté qu’on a déjà " + label,
    unalready: who + " a remis " + label + " dans la liste",
    add: who + " a ajouté " + label,
  }[row.action];
  if (!sentence) return "";
  const known = labels().has(row.item);
  const back =
    known &&
    ((row.action === "unbring" && !rowsFor(row.item).some((one) => keyOf(one.name) === keyOf(row.target))) ||
      (row.action === "unalready" && !isThere(row.item)));
  return `<li><span class="food">${picture(known ? row.item : "autre")}</span><p>${sentence}<small>${ago(row.at)}</small></p>${
    back ? `<button type="button" data-back="${index}">${row.action === "unalready" ? "Annuler" : "Remettre"}</button>` : ""
  }</li>`;
}
async function openHistory() {
  try {
    historyRows.splice(0, historyRows.length, ...(await call("history")));
  } catch (error) {
    return toast(error.message);
  }
  const lines = historyRows.map(historyLine).join("");
  $("history-list").innerHTML = lines || "<li><p>Rien n’a encore changé.</p></li>";
  $("history").showModal();
  $("history").focus();
}
$("open-history").addEventListener("click", () => {
  $("mine").close();
  openHistory();
});
$("history-list").addEventListener("click", async (event) => {
  const index = event.target.closest("[data-back]")?.dataset.back;
  if (index === undefined) return;
  const row = historyRows[Number(index)];
  if (!(await ensureName())) return;
  event.target.disabled = true;
  event.target.textContent = "Remis ✓";
  if (row.action === "unbring") await send("toggle", { item: row.item, name: row.target, on: true, by: me });
  else await send("already", { item: row.item, on: true, by: me });
  toast("C’est remis : " + row.label);
});

// ---------- During the stay: the meal of the moment ----------
// ?jour=2026-12-25T13:00 previews another moment.
function today() {
  const asked = new URLSearchParams(location.search).get("jour");
  const when = asked ? new Date(asked) : new Date();
  return isNaN(when) ? new Date() : when;
}
function renderNow() {
  const meals = [
    ["24-soir", "2026-12-24T14:00", "2026-12-25T10:00", "Ce soir"],
    ["25-midi", "2026-12-25T10:00", "2026-12-25T16:00", "Ce midi"],
    ["25-soir", "2026-12-25T16:00", "2026-12-26T10:00", "Ce soir"],
    ["26-midi", "2026-12-26T10:00", "2026-12-26T17:00", "Ce midi"],
  ];
  const now = today();
  const meal = meals.find(([, from, to]) => now >= new Date(from) && now < new Date(to));
  const after = now >= new Date("2026-12-26T17:00");
  const link = $("now");
  link.hidden = !meal && !after;
  $("album").hidden = now < new Date("2026-12-24T00:00");
  if (meal) {
    const section = sections.find(({ id }) => id === meal[0]);
    const left = itemsOf(section).filter(([id]) => !isFound(id)).length;
    link.href = "#" + section.id;
    const html = `<span class="now-when">${meal[3]}</span><b>${esc(section.title)}</b><span>${
      left ? (left > 1 ? "Il manque " + left + " choses" : "Il manque une chose") : "Tout est prêt ✓"
    }</span>`;
    if (link.innerHTML !== html) link.innerHTML = html;
  } else if (after) {
    link.href = "#album";
    const html = '<span class="now-when">Merci pour ce Noël !</span><b>Déposez vos photos</b><span>Dans l’album du séjour</span>';
    if (link.innerHTML !== html) link.innerHTML = html;
  }
}
renderNow();
setInterval(renderNow, 30000);
addEventListener("focus", renderNow);

// ---------- The album ----------
let photos = [];
let painting = "";
async function loadPhotos() {
  if ($("album").hidden || document.hidden) return;
  try {
    photos = await call("photos");
  } catch {
    return;
  }
  paintPhotos();
}
function paintPhotos() {
  const html = photos
    .map(
      (photo, index) =>
        `<li><button type="button" data-photo="${index}" style="aspect-ratio:${photo.width}/${photo.height}" aria-label="Photo de ${esc(shown(photo.name))}"><img src="/photos/${photo.id}.jpg" alt="" loading="lazy" decoding="async" /></button></li>`,
    )
    .join("");
  if (html !== painting) {
    const seen = new Set([...$("album-grid").querySelectorAll("img")].map((one) => one.getAttribute("src")));
    $("album-grid").innerHTML = painting = html;
    let order = 0;
    for (const image of $("album-grid").querySelectorAll("img")) {
      if (seen.has(image.getAttribute("src"))) continue;
      const tile = image.closest("li");
      tile.classList.add("appear");
      tile.style.setProperty("--order", Math.min(order++, 12));
      const show = () => tile.classList.add("ready");
      if (image.complete) show();
      else image.addEventListener("load", show, { once: true });
    }
  }
  $("album").classList.toggle("filled", photos.length > 0);
  $("album-zip").hidden = photos.length < 2;
  $("album-count").textContent = photos.length ? photos.length + (photos.length > 1 ? " photos" : " photo") : "Encore aucune photo";
}
loadPhotos();
setInterval(loadPhotos, 30000);

// Phones take huge pictures: shrink them before sending.
async function shrink(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.84));
  return { blob, width: canvas.width, height: canvas.height };
}
$("photo-input").addEventListener("change", async (event) => {
  const files = [...event.target.files];
  event.target.value = "";
  if (!files.length || !(await ensureName())) return;
  let sent = 0;
  for (const [index, file] of files.entries()) {
    toast("Envoi de la photo " + (index + 1) + " sur " + files.length + "…");
    try {
      const { blob, width, height } = await shrink(file);
      const response = await fetch("/api/photo", {
        method: "POST",
        headers: { "Content-Type": "image/jpeg", "X-Name": encodeURIComponent(me), "X-Width": width, "X-Height": height },
        body: blob,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      photos = result;
      sent++;
      paintPhotos();
    } catch (error) {
      toast(error.message && !/createImageBitmap|decode/i.test(error.message) ? error.message : "Une photo n’a pas pu être lue.");
      await new Promise((resolve) => setTimeout(resolve, 1600));
    }
  }
  if (sent) {
    toast(sent > 1 ? "Merci ! " + sent + " photos ajoutées." : "Merci ! Ta photo est dans l’album.");
    if (!calm.matches) confetti();
  }
});

let viewing = 0;
function showPhoto(index) {
  if (!photos.length) return $("viewer").close();
  viewing = (index + photos.length) % photos.length;
  const photo = photos[viewing];
  $("viewer-img").src = "/photos/" + photo.id + ".jpg";
  $("viewer-img").alt = "Photo de " + shown(photo.name);
  $("viewer-caption").innerHTML = bubble(photo.name) + "<span>" + esc(shown(photo.name)) + "<small>" + ago(photo.at) + "</small></span>";
  $("viewer-delete").hidden = !isMe(photo.name);
  $("viewer-save").href = "/photos/" + photo.id + ".jpg?telecharger";
  $("viewer-prev").hidden = $("viewer-next").hidden = photos.length < 2;
}
$("album-grid").addEventListener("click", (event) => {
  const index = event.target.closest("[data-photo]")?.dataset.photo;
  if (index === undefined) return;
  showPhoto(Number(index));
  $("viewer").showModal();
});
$("viewer-prev").addEventListener("click", () => showPhoto(viewing - 1));
$("viewer-next").addEventListener("click", () => showPhoto(viewing + 1));
$("viewer").addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") showPhoto(viewing - 1);
  if (event.key === "ArrowRight") showPhoto(viewing + 1);
});
let swipeFrom = null;
$("viewer-img").addEventListener("pointerdown", (event) => (swipeFrom = event.clientX));
$("viewer-img").addEventListener("pointerup", (event) => {
  if (swipeFrom === null) return;
  const shift = event.clientX - swipeFrom;
  swipeFrom = null;
  if (Math.abs(shift) > 40) showPhoto(viewing + (shift < 0 ? 1 : -1));
});
$("viewer-delete").addEventListener("click", async () => {
  try {
    photos = await call("photo-delete", { id: photos[viewing].id, name: me });
    paintPhotos();
    toast("Ta photo est retirée.");
    showPhoto(viewing);
  } catch (error) {
    toast(error.message);
  }
});
