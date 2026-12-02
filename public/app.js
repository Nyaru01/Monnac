import { sections } from "./menus.js";

const $ = (id) => document.getElementById(id);
const keyOf = (name) => name.normalize("NFC").toLocaleLowerCase("fr-FR");
const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => escapes[c]);

let state = { extras: [], bringing: [] };
let loaded = false;
let busy = 0;
let me = "";
try {
  me = localStorage.getItem("prenom") || "";
} catch {
  // Private browsing: the name is simply asked again next time.
}

const namesFor = (item) =>
  state.bringing.filter((row) => row.item === item).map((row) => row.name);
const isMe = (name) => me && keyOf(name) === keyOf(me);

function sentence(names) {
  const others = names.filter((name) => !isMe(name));
  const list =
    others.length < 2
      ? others.join("")
      : others.slice(0, -1).join(", ") + " et " + others.at(-1);
  return others.length < names.length && list ? "avec " + list : list;
}

function line([id, emoji, label]) {
  const names = namesFor(id);
  const mine = names.some(isMe);
  const status = mine ? "Moi" : names.length ? "Moi aussi" : "Je l’apporte";
  return `<li><button type="button" class="line${mine ? " mine" : names.length ? " taken" : ""}"
      data-item="${esc(id)}" aria-pressed="${mine}" ${loaded ? "" : "disabled"}>
    <span class="emoji" aria-hidden="true">${emoji}</span>
    <span class="what">${esc(label)}${sentence(names) ? `<small>${esc(sentence(names))}</small>` : ""}</span>
    <span class="tap">${mine ? '<span aria-hidden="true">✓ </span>' : ""}${status}</span>
  </button></li>`;
}

function itemsOf(section) {
  return [
    ...section.items,
    ...state.extras
      .filter((extra) => extra.section === section.id)
      .map((extra) => [extra.id, "🎁", extra.label]),
  ];
}

let painted = "";
function render() {
  const html = sections
    .map(
      (section) => `<section id="${section.id}" aria-labelledby="t-${section.id}">
      <p class="when">${section.when}</p>
      <h2 id="t-${section.id}">${section.title}</h2>
      <ul>${itemsOf(section).map(line).join("")}</ul>
      <button type="button" class="more" data-add="${section.id}" ${loaded ? "" : "disabled"}>+ Ajouter autre chose</button>
    </section>`,
    )
    .join("");
  if (html !== painted) {
    const focused = document.activeElement?.dataset?.item;
    $("sections").innerHTML = painted = html;
    if (focused)
      document
        .querySelector(`[data-item="${CSS.escape(focused)}"]`)
        ?.focus({ preventScroll: true });
  }
  const all = sections.flatMap(itemsOf);
  const done = all.filter(([id]) => namesFor(id).length).length;
  const text = !loaded
    ? ""
    : done === all.length
      ? "Tout est trouvé, vivement Noël !"
      : `${done} sur ${all.length}, il en reste ${all.length - done}`;
  if ($("progress-text").textContent !== text) $("progress-text").textContent = text;
  $("progress").max = all.length;
  $("progress").value = done;
  $("me").hidden = !me;
  $("me").textContent = me;
}

function toast(text) {
  $("toast").textContent = text;
  $("toast").hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => ($("toast").hidden = true), 3500);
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

async function refresh() {
  if (busy || document.hidden) return;
  try {
    const next = await call("state");
    if (busy) return;
    state = next;
    loaded = true;
    $("offline").hidden = true;
  } catch {
    $("offline").hidden = false;
  }
  render();
}

async function send(path, data) {
  busy++;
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

function askName() {
  const known = [...new Map(state.bringing.map((row) => [keyOf(row.name), row.name])).values()];
  $("known").innerHTML = known
    .sort((a, b) => a.localeCompare(b, "fr"))
    .map((name) => `<button type="button" data-name="${esc(name)}">${esc(name)}</button>`)
    .join("");
  $("who-name").value = "";
  $("who").showModal();
  return new Promise((resolve) => {
    $("who").addEventListener("close", () => resolve($("who").returnValue), { once: true });
  });
}

async function ensureName(force) {
  if (me && !force) return true;
  $("who").returnValue = "";
  const name = await askName();
  if (!name) return false;
  me = name;
  try {
    localStorage.setItem("prenom", name);
  } catch {
    // Nothing else to do: the name lasts until the page is closed.
  }
  render();
  return true;
}

$("known").addEventListener("click", (event) => {
  const name = event.target.closest("button")?.dataset.name;
  if (name) $("who").close(name);
});
$("who-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("who-name").value.replace(/\s+/g, " ").trim();
  if (name) $("who").close(name);
});
document.querySelectorAll("[data-close]").forEach((button) =>
  button.addEventListener("click", () => button.closest("dialog").close("")),
);
$("me").addEventListener("click", () => ensureName(true));

$("sections").addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { item, add } = button.dataset;
  const label = item && button.querySelector(".what").firstChild.textContent;
  if (!(await ensureName())) return;
  if (add) {
    const section = sections.find(({ id }) => id === add);
    $("add-form").dataset.section = add;
    $("add-where").textContent = section.title + ", " + section.when.toLocaleLowerCase("fr-FR");
    $("add-label").value = "";
    return $("add").showModal();
  }
  const on = !namesFor(item).some(isMe);
  // Show the change at once; the server's answer then confirms it.
  state.bringing = on
    ? [...state.bringing, { item, name: me }]
    : state.bringing.filter((row) => row.item !== item || !isMe(row.name));
  render();
  toast(on ? "Merci " + me + " ! Tu apportes : " + label : "Retiré : " + label);
  send("toggle", { item, name: me, on });
});

$("add-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const label = $("add-label").value.trim();
  if (!label) return;
  $("add").close();
  send("add", { section: event.currentTarget.dataset.section, label, name: me });
});

$("jump").innerHTML = sections
  .map(({ id, short }) => `<a href="#${id}">${short}</a>`)
  .join("");

function sleeps() {
  const now = new Date();
  const nights = Math.round(
    (new Date(2026, 11, 24) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000,
  );
  $("sleeps").textContent =
    nights > 1
      ? "Plus que " + nights + " dodos"
      : nights === 1
        ? "Plus qu’un dodo"
        : nights >= -3
          ? "C’est maintenant !"
          : "C’était bien !";
}

sleeps();
render();
refresh();
setInterval(() => {
  sleeps();
  refresh();
}, 10000);
document.addEventListener("visibilitychange", refresh);
addEventListener("online", refresh);

// Remove the offline cache left by the first version of the site.
navigator.serviceWorker
  ?.getRegistrations()
  .then((registrations) => registrations.forEach((registration) => registration.unregister()))
  .catch(() => {});
