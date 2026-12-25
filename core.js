/* Outils communs aux trois écrans (TV, joueur, maître du jeu) */
const SV = { ".sv": "timestamp" };
const Q = new URLSearchParams(location.search);
const ESSAI = Q.get("salle") === "essai";                  // ?salle=essai : partie séparée pour tester, sans toucher à la vraie
if (ESSAI) { CONFIG.room += "-essai"; document.documentElement.classList.add("essai"); }
const SUF = (ESSAI ? "-essai" : "") + (Q.get("u") ? "-" + Q.get("u") : "");           // ?u=nom : identité séparée, pour tester sur un seul ordinateur
const mem = {
  get: (k) => { try { return localStorage.getItem("nm3-" + k + SUF); } catch (e) { return null; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem("nm3-" + k + SUF) : localStorage.setItem("nm3-" + k + SUF, v); } catch (e) {} },
};
const store = createStore(CONFIG.dbUrl || location.origin + "/db", CONFIG.room);
const DATA = () => store.data || {};
const $ = (s, r) => (r || document).querySelector(s);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, " ").replace(/\b(le|la|les|l|un|une|des|de|du|d|en|a|au|aux)\b/g, " ").replace(/\s+/g, " ").trim();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = (n) => Number(n).toLocaleString("fr-FR", { useGrouping: Math.abs(n) >= 10000 });
const plus = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);

const players = () => DATA().players || {};
const pids = () => Object.keys(players()).sort((a, b) => (players()[a].joined || 0) - (players()[b].joined || 0));
const pname = (id) => (players()[id] ? players()[id].name : "Parti");
const persona = (id) => PERSONAS.find((p) => p.id === id);
const face = (perId) => { const p = persona(perId); return !p ? `<span class="emo unk">?</span>` : p.art ? `<img src="a-${p.id}.webp" alt="" draggable="false">` : `<span class="emo">${p.emoji}</span>`; };
const pface = (id) => `<i class="face">${players()[id] ? face(players()[id].persona) : ""}</i>`;
const game = (id) => GAMES.concat(RETIRED).find((g) => g.id === id) || { kr: { id: "kr", name: "Le Krampus attaque" }, tir: { id: "tir", name: "Le tirage au sort" } }[id];
const attack = (st) => ATTACKS.concat(RETIRED_KR).find((a) => a.id === (st.d || {}).a);
/* mini classement des défis du Krampus, séparé du score : mini/{défi}/{joueur} */
function miniRank() {
  const t = {}; for (const id of pids()) t[id] = 0;
  for (const m of Object.values(DATA().mini || {})) for (const id in m) if (id in t) t[id] += m[id];
  const l = Object.keys(t).map((id) => ({ id, n: t[id] })).sort((a, b) => b.n - a.n);
  l.forEach((r, i) => { r.pos = i && l[i - 1].n === r.n ? l[i - 1].pos : i + 1; }); return l;
}
/* « Chut, il dort » : le Krampus dort-il à l'instant e (ms) ? renvoie [dort, depuis combien de temps] */
const napping = (plan, e) => { let t = 0, s = true; for (const x of String(plan).split(",").map(Number)) { if (e < t + x) return [s, e - t]; t += x; s = !s; } return [true, 9999]; };
const ASK = ["write", "draw", "choose", "guess", "vote", "answer", "kplay", "repeat", "stop", "chest", "bet", "mission"];      // phases où l'on attend les téléphones
const inputs = (key) => (DATA().in || {})[key] || {};

/* Coffre du Krampus : points affichés après e ms · La Dernière Mise : de quoi miser */
const chest = (e) => Math.min(10, 1 + Math.floor(Math.max(0, e) / 2200));
/* Mémoire maudite : dessine la scène */
const sceneHtml = (sc, c) => `<div class="gifts scene ${c || ""}">${String(sc).split(",").map((x) => x.split(":").map(Number)).map(([k, o, x, y, r]) => `<span style="left:${(k % 7) * 14 + 1 + x / 10}%;top:${Math.floor(k / 7) * 24.5 + 1 + y / 8}%;--r:${r}deg">${CONTENT.scene[o][0]}</span>`).join("")}</div>`;
/* Buzzers : joueurs dans l'ordre d'arrivée, avec leur retard sur le premier */
const buzzOrder = (key) => { const l = Object.entries(inputs(key)).filter(([id]) => players()[id]).map(([id, x]) => ({ id, t: x.t })).sort((a, b) => a.t - b.t); return l.map((x) => Object.assign(x, { late: x.t - l[0].t })); };
/* Plus ou moins ? : la bonne case, "a" ou "b" */
const plusGood = (q) => ((q[2] > q[4]) !== !!q[6] ? "a" : "b");
const bank = (id) => Math.max(5, totals()[id] || 0);
/* points : pts/{clé}/{joueur} = nombre */
function totals(prefix) {
  const t = {}; for (const id of pids()) t[id] = 0;
  for (const [k, m] of Object.entries(DATA().pts || {})) if (!prefix || k.startsWith(prefix)) for (const id in m) if (id in t) t[id] += m[id];
  return t;
}
function ranking(prefix) {
  const t = totals(prefix);
  const l = Object.keys(t).map((id) => ({ id, n: t[id] })).sort((a, b) => b.n - a.n);
  l.forEach((r, i) => { r.pos = i && l[i - 1].n === r.n ? l[i - 1].pos : i + 1; });
  return l;
}

/* remplace le HTML seulement s'il change, en gardant la saisie en cours */
const last = {};
function paint(sel, html) {
  if (last[sel] === html) return false;
  const el = $(sel), keep = {}, f = document.activeElement;
  el.querySelectorAll("input[id],textarea[id]").forEach((i) => { if (i.type !== "file") keep[i.id] = i.value; });
  const fid = f && el.contains(f) ? f.id : "";
  el.innerHTML = html; last[sel] = html;
  for (const id in keep) { const i = el.querySelector("#" + id); if (i) i.value = keep[id]; }
  if (fid) { const i = el.querySelector("#" + fid); if (i) i.focus(); }
  return true;
}
/* chronos : <b data-ends="timestamp"> */
setInterval(() => {
  document.querySelectorAll("[data-ends]").forEach((e) => {
    const s = Math.max(0, Math.ceil((+e.dataset.ends - store.now()) / 1000)), v = String(s);
    if (e.textContent !== v) { e.textContent = v; e.classList.toggle("late", s <= 5); }
  });
}, 150);
const clock = (st) => st.d && st.d.nc ? "" : st.paused ? `<b class="timer">⏸</b>` : st.ends ? `<b class="timer" data-ends="${st.ends}">·</b>` : "";

/* décalage avec l'horloge du serveur */
async function syncClock() {
  try {
    const u = (CONFIG.dbUrl || location.origin + "/db") + "/rooms/" + CONFIG.room + "/_clock.json", t0 = Date.now();
    const r = await fetch(u, { method: "PUT", body: JSON.stringify(SV) }); const v = await r.json(), t1 = Date.now();
    if (typeof v === "number") store.offset = Math.round(v - (t0 + t1) / 2);
  } catch (e) {}
}
let lock = null;
async function stayAwake() { try { lock = await navigator.wakeLock.request("screen"); } catch (e) {} }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") stayAwake(); });

const strokesSvg = (s) => {
  let a = []; try { a = JSON.parse(s || "[]"); } catch (e) {}
  return `<svg class="draw" viewBox="0 0 400 400">${a.map((k) => {
    const c = /^#[0-9a-f]{6}$/i.test(k[0]) ? k[0] : "#12060f", w = +k[1] || 4, p = k.slice(2).map(Number);
    return p.length === 2 ? `<circle cx="${p[0]}" cy="${p[1]}" r="${w / 2}" fill="${c}"/>` : `<polyline points="${p.join(" ")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join("")}</svg>`;
};

/* Les Couleurs maudites : rouge, vert, bleu, or. Chaque couleur a aussi un symbole, pour les daltoniens. */
const PADS = ["●", "▲", "◆", "★"];
const padStep = (n) => Math.max(430, 760 - n * 28);                    // de plus en plus vite
const alive = (st) => String((st.d || {}).on || "").split(",").filter((id) => players()[id]);
