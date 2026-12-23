/* ============================================================
   Couche de synchro temps réel (client).
   Parle l'API REST + flux SSE de Firebase Realtime Database,
   ou celle de server.js (identique). Aucune bibliothèque.
   ============================================================ */
function createStore(base, room) {
  const root = base + "/rooms/" + encodeURIComponent(room);
  const url = (p) => root + (p ? "/" + p : "") + ".json";
  const S = { data: {}, ready: false, online: false, denied: false, offset: 0, onChange: () => {} };
  let es = null, queue = [], flushing = false, notifyT = null;

  const notify = () => { clearTimeout(notifyT); notifyT = setTimeout(() => S.onChange(), 30); };
  const now = () => Date.now() + S.offset;
  S.now = now;

  function resolveSV(v) {
    if (v && typeof v === "object") {
      if (v[".sv"] === "timestamp") return now();
      const o = Array.isArray(v) ? [] : {};
      for (const k of Object.keys(v)) o[k] = resolveSV(v[k]);
      return o;
    }
    return v;
  }
  const clean = (o) => {
    if (o && typeof o === "object") {
      for (const k of Object.keys(o)) { clean(o[k]); if (o[k] === null || (typeof o[k] === "object" && !Object.keys(o[k]).length)) delete o[k]; }
    }
    return o;
  };
  function setAt(path, val) {
    const ps = path.split("/").filter(Boolean);
    if (!ps.length) { S.data = val && typeof val === "object" ? clean(val) : {}; return; }
    let o = S.data;
    for (let i = 0; i < ps.length - 1; i++) {
      if (o[ps[i]] == null || typeof o[ps[i]] !== "object") { if (val == null) return; o[ps[i]] = {}; }
      o = o[ps[i]];
    }
    const last = ps[ps.length - 1];
    if (val == null) delete o[last]; else o[last] = clean(val);
    // nettoie les parents vides
    for (let n = ps.length - 1; n > 0; n--) {
      let p = S.data; for (let i = 0; i < n; i++) p = p && p[ps[i]];
      if (p && typeof p === "object" && !Object.keys(p).length) { let q = S.data; for (let i = 0; i < n - 1; i++) q = q[ps[i]]; delete q[ps[n - 1]]; } else break;
    }
  }

  /* ----- lecture : flux temps réel -----
     Un navigateur n'accepte que 6 connexions permanentes vers un même serveur. Les onglets d'un même
     navigateur s'en partagent donc une seule : un onglet « chef » la tient et relaie tout aux autres.
     S'il est fermé, un autre prend sa place. Sur un téléphone, il n'y a qu'un onglet : il est son propre chef. */
  const share = "noel " + url("");
  let bc = null, chief = false, pong = 0;
  const tell = (m) => { if (bc && chief) bc.postMessage(m); };
  function apply(kind, path, data) {
    if (kind === "put") { setAt(path, data); S.ready = true; }
    else for (const k of Object.keys(data || {})) setAt(path + "/" + k, data[k]);
    S.online = true; notify();
  }
  const state = (on, denied) => { S.online = on; if (denied) S.denied = true; notify(); tell({ t: "state", on, denied }); };

  function connect() {
    if (es) es.close();
    const me = es = new EventSource(url(""));
    es.addEventListener("open", () => { S.denied = false; state(true); });
    for (const kind of ["put", "patch"]) es.addEventListener(kind, (e) => { const m = JSON.parse(e.data); apply(kind, m.path, m.data); tell({ t: "ev", kind, path: m.path, data: m.data }); });
    es.addEventListener("cancel", () => state(false, true));                    // règles Firebase : accès refusé
    es.addEventListener("error", () => { state(false); if (me.readyState === 2) setTimeout(() => { if (es === me) connect(); }, 2500); });      // fermé : on retente
  }
  function start() {
    if (!navigator.locks || !window.BroadcastChannel) return connect();
    bc = new BroadcastChannel(share);
    bc.onmessage = ({ data: m }) => {
      if (m.t === "hello") { if (chief) { tell({ t: "pong" }); if (S.ready && m.need) tell({ t: "snap", data: S.data }); } return; }
      pong = Date.now();
      if (es) return;                                                           // on a déjà sa propre connexion
      if (m.t === "snap" && !S.ready) apply("put", "/", m.data);                // copie complète, pour les nouveaux venus seulement
      if (m.t === "ev" && (S.ready || m.path === "/")) apply(m.kind, m.path, m.data);
      if (m.t === "state") { S.online = m.on; if (m.denied) S.denied = true; notify(); }
    };
    navigator.locks.request(share, () => { chief = true; connect(); return new Promise(() => {}); }).catch(() => { if (!es) connect(); });
    // l'onglet chef répond-il toujours ? sinon, connexion directe
    const ask = () => {
      if (es) return;
      const t = Date.now(); bc.postMessage({ t: "hello", need: !S.ready });
      setTimeout(() => { if (es) return; if (pong < t) connect(); else setTimeout(ask, S.ready ? 5000 : 700); }, 5000);
    };
    setTimeout(ask, 60);
  }

  /* ----- écriture : file d'attente avec reprise (Wi-Fi capricieux) ----- */
  async function flush() {
    if (flushing) return;
    flushing = true;
    while (queue.length) {
      const job = queue[0];
      try {
        const r = await fetch(url(job.path), { method: job.method, body: JSON.stringify(job.body) });
        if (!r.ok) throw new Error("HTTP " + r.status);
        queue.shift();
      } catch (e) { await new Promise((ok) => setTimeout(ok, 1500)); }
    }
    flushing = false;
  }
  const send = (method, path, body) => { queue.push({ method, path, body }); flush(); };

  S.set = (path, val) => { setAt(path, resolveSV(val)); notify(); send("PUT", path, val); };
  // Mise à jour multi-chemins : une suite de PUT simples (évite la pré-vérification CORS d'un PATCH)
  S.update = (obj) => {
    for (const k of Object.keys(obj)) { setAt(k, resolveSV(obj[k])); send("PUT", k, obj[k]); }
    notify();
  };
  S.push = (path, val) => {
    const id = "-" + now().toString(36) + Math.random().toString(36).slice(2, 6);
    S.set(path + "/" + id, val); return id;
  };
  S.remove = (path) => S.set(path, null);

  S.start = start;
  return S;
}
