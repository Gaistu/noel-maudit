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

  /* ----- lecture : flux temps réel ----- */
  function connect() {
    if (es) es.close();
    es = new EventSource(url(""));
    es.addEventListener("open", () => { S.online = true; notify(); });
    es.addEventListener("put", (e) => {
      const m = JSON.parse(e.data); setAt(m.path, m.data); S.ready = true; S.online = true; notify();
    });
    es.addEventListener("patch", (e) => {
      const m = JSON.parse(e.data);
      for (const k of Object.keys(m.data || {})) setAt(m.path + "/" + k, m.data[k]);
      notify();
    });
    es.addEventListener("cancel", () => { S.denied = true; S.online = false; notify(); });   // règles Firebase : accès refusé
    es.addEventListener("error", () => {
      S.online = false; notify();
      if (es.readyState === 2) setTimeout(connect, 2500);   // fermé : on retente
    });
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

  S.start = connect;
  return S;
}
