/* ÉCRAN TV — affichage + son + images du Zoom (gardées sur cet ordinateur, jamais envoyées en ligne) */
const TV = (() => {
  let hunt = "", busy = false;
  let ctx = null, started = false, films = [], fxSeen = null, lastTick = 0, lastS = -1;
  /* ----- sons ----- */
  function tone(f, t, type, v, at, f2) {
    if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + (at || 0);
    o.type = type || "sine"; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + t);
    g.gain.setValueAtTime(v || 0.12, s); g.gain.exponentialRampToValueAtTime(0.0001, s + t); o.connect(g).connect(ctx.destination); o.start(s); o.stop(s + t);
  }
  const S = {
    col: (i) => tone([262, 330, 415, 554][i], 0.42, "triangle", 0.2),
    tick: () => tone(900, 0.05, "square", 0.05), bell: () => [660, 880, 1320].forEach((f, i) => tone(f, 0.9, "sine", 0.1, i * 0.12)),
    go: () => { tone(110, 0.5, "sawtooth", 0.1, 0, 55); tone(440, 0.4, "triangle", 0.1, 0.15); }, buzz: () => tone(180, 0.45, "sawtooth", 0.16, 0, 120),
    boom: () => { tone(120, 1.4, "sawtooth", 0.3, 0, 25); tone(60, 1.6, "square", 0.25, 0, 20); }, good: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, "triangle", 0.12, i * 0.09)),
    pop: () => tone(500, 0.12, "triangle", 0.09, 0, 800), evil: () => [220, 208, 196, 147].forEach((f, i) => tone(f, 0.5, "sawtooth", 0.1, i * 0.22)),
  };
  /* ----- musique du blind test : extraits de 30 s ----- */
  const aud = new Audio(); let audKey = ""; aud.preload = "auto";
  aud.addEventListener("error", () => { if (aud.dataset.u) Engine.mute(aud.dataset.u); });
  const jsonp = (url) => new Promise((ok, ko) => {
    const f = "cb" + uid(), s = document.createElement("script"), end = (fn, v) => { clearTimeout(t); delete window[f]; s.remove(); fn(v); }, t = setTimeout(() => { window[f] = () => {}; s.remove(); ko(new Error("délai")); }, 5000);
    window[f] = (d) => end(ok, d); s.onerror = () => end(ko, new Error("réseau")); s.src = url + "&callback=" + f; document.head.appendChild(s);
  });
  const bare = (t) => t.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim() || t, near = (s) => norm(s).replace(/ /g, "");
  /* w = film, série ou animé : une reprise du générique convient aussi si l'original est introuvable */
  function best(l, t, a, w) {
    const ta = near(a), tt = near(bare(t));
    return l.map((x, i) => {
      const xa = near(x.a), xt = near(x.t), art = xa && (xa.includes(ta) || (xa.length > 2 && ta.includes(xa))), tit = tt && xt.includes(tt), jap = !/[a-z]/i.test(x.t);
      const good = art && tit ? 0 : w && tit ? 4 : w && art && jap && i < 3 ? 3 : 99;                 // titre écrit en japonais : on se fie à l'artiste
      return Object.assign(x, { bad: good + (/karaok/i.test(x.t + x.a) || (!w && /tribute|cover|instrumental/i.test(x.t + x.a)) ? 99 : 0) + (/live|remix|mix\b|acoustic|version|demo|edit|cover|tribute/i.test(x.t) ? 2 : 0) + (near(bare(x.t)) === tt ? 0 : 1) + i / 100 });
    }).filter((x) => x.u && x.bad < 20).sort((x, y) => x.bad - y.bad)[0] || null;
  }
  const itunes = async (q) => (await jsonp("https://itunes.apple.com/search?media=music&entity=song&country=FR&limit=15&term=" + encodeURIComponent(q))).results.map((x) => ({ t: x.trackName || "", a: x.artistName || "", u: x.previewUrl, c: (x.artworkUrl100 || "").replace("100x100", "600x600") }));
  const deezer = async (q) => (await jsonp("https://api.deezer.com/search?output=jsonp&limit=15&q=" + encodeURIComponent(q))).data.map((x) => ({ t: x.title, a: x.artist.name, u: x.preview, c: x.album.cover_big }));
  Engine.find = async (t, a, w) => {
    const q = bare(t) + " " + a;
    for (const [f, k] of [[itunes, q], [deezer, q]].concat(w ? [[deezer, bare(t) + " " + w]] : [])) try { const r = best(await f(k), t, a, w); if (r) return r; } catch (e) {}
    return null;
  };
  function music(st) {                                       // appelé en continu : fait suivre le son à la partie
    const s = st.g === "blind" && st.d.s && ["listen", "buzz", "reveal"].includes(st.ph) ? st.d.s[st.d.j] : null, k = s && s.u ? st.run + st.i + "_" + (st.d.re || 0) : "";
    if (k !== audKey) { audKey = k; aud.pause(); aud.dataset.u = k ? s.u : ""; if (k) { aud.src = s.u; const at = st.ph === "listen" ? 32 - (st.ends - store.now()) / 1000 : 0; if (at > 3) aud.currentTime = Math.min(at, 25); } }
    const on = k && !st.paused && st.ph !== "buzz";
    if (on && aud.paused && !aud.ended && !aud.error) aud.play().catch(() => {}); if (!on && !aud.paused) aud.pause();
  }
  /* ----- images du Zoom : IndexedDB ----- */
  const db = () => new Promise((ok, ko) => { const r = indexedDB.open("noel-zoom", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = ko; });
  const title = (n) => n.replace(/\.[a-z0-9]+$/i, "").replace(/[_]+/g, " ").replace(/\s*\(\d+\)$/, "").trim();
  async function loadFilms() {
    try {
      const d = await db(), s = d.transaction("f").objectStore("f");
      const all = (r) => new Promise((ok) => (r.onsuccess = () => ok(r.result)));
      const [k, v] = await Promise.all([all(s.getAllKeys()), all(s.getAll())]);
      films.forEach((f) => URL.revokeObjectURL(f.url)); films = k.map((n, i) => ({ key: n, n: title(n), url: URL.createObjectURL(v[i]) }));
    } catch (e) {}
    Engine.films(films.map((f) => f.n)); started ? render() : prep();
  }
  async function addFilms(list) {
    const d = await db(), t = d.transaction("f", "readwrite"), s = t.objectStore("f");
    for (const f of list) if (f.type.startsWith("image/")) s.put(f, f.name);
    t.oncomplete = loadFilms;
  }
  async function delFilm(key) { const d = await db(), t = d.transaction("f", "readwrite"); t.objectStore("f").delete(key); t.oncomplete = loadFilms; }
  /* va chercher des photos d'objets sur Wikipédia et les garde sur cet ordinateur */
  async function webFilms() {
    if (busy) return; busy = true; hunt = "Recherche des photos sur Wikipédia…"; prep();
    const have = films.map((f) => norm(f.n)), want = OBJECTS.map((o) => { const [p, a] = o.split("="); return { p, a: a || p }; }).filter((o) => !have.includes(norm(o.a))); let ok = 0;
    try {
      const found = [];
      for (let i = 0; i < want.length; i += 40) {
        const part = want.slice(i, i + 40), u = "https://fr.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=pageimages&piprop=thumbnail%7Cname&pithumbsize=1280&pilimit=50&titles=" + encodeURIComponent(part.map((o) => o.p).join("|"));
        const q = (await (await fetch(u)).json()).query, by = {}; for (const p of q.pages || []) by[p.title] = p;
        for (const o of part) { let k = o.p; for (const m of (q.normalized || []).concat(q.redirects || [])) if (m.from === k) k = m.to; const p = by[k]; if (p && p.thumbnail && !/\.(svg|gif|webm|ogv)$/i.test(p.pageimage || "")) found.push({ a: o.a, u: p.thumbnail.source }); }
      }
      for (const f of found) {
        hunt = `Photo ${++ok} sur ${found.length}…`; prep();
        try { const b = await (await fetch(f.u)).blob(); if (!b.type.startsWith("image/")) continue; const d = await db(); await new Promise((y, n) => { const t = d.transaction("f", "readwrite"); t.objectStore("f").put(b, f.a + ".jpg"); t.oncomplete = y; t.onerror = n; }); } catch (e) {}
      }
      busy = false; hunt = found.length ? "" : "Aucune photo trouvée."; if (!found.length) return prep();
    } catch (e) { hunt = "Wikipédia ne répond pas. Réessaie un peu plus tard."; busy = false; return prep(); }
    loadFilms();
  }
  async function clearFilms() { const d = await db(), t = d.transaction("f", "readwrite"); t.objectStore("f").clear(); t.oncomplete = loadFilms; }

  /* ----- morceaux d'affichage ----- */
  const who = (id, extra) => `<span class="who">${pface(id)}<b>${esc(pname(id))}</b>${extra || ""}</span>`;
  const gain = (won, id) => (won && won[id] ? `<em class="${won[id] < 0 ? "neg" : ""}">${plus(won[id])}</em>` : "");
  const gains = (won) => { const l = Object.entries(won || {}).sort((a, b) => b[1] - a[1]); return `<div class="gains">${l.length ? l.map(([id]) => who(id, gain(won, id))).join("") : "<p>Personne ne marque. La bûche ricane.</p>"}</div>`; };
  const board = (rows) => `<ol class="board">${rows.map((r, i) => `<li style="--i:${i}"><span class="pos">${r.pos}</span>${pface(r.id)}<b>${esc(pname(r.id))}</b><strong>${r.n}</strong></li>`).join("")}</ol>`;
  const films0 = () => `<div class="films">${films.length > 7 ? `<span>${films.length} photos prêtes</span>` : `<button class="tvbtn" data-tv="web" ${busy ? "disabled" : ""}>Chercher les photos</button><span>${hunt || (films.length ? "Il faut au moins 8 photos." : "Aucune photo pour l'instant.")}</span>`}</div>`;

  /* Même longueur d'onde · Le Seul au monde */
  function mots(st, how) {
    const th = `<p class="q">${esc(st.d.deck[st.i][0].toUpperCase() + st.d.deck[st.i].slice(1))}</p>`, g = st.d.grp || [];
    if (st.ph === "write") return `<div class="ask">${th}<p class="lead">${how}</p></div>`;
    if (st.ph === "tri") return `<div class="ask">${th}<p class="lead">Le maître du jeu vérifie vos réponses. Soyez gentils avec lui.</p></div>`;
    return `<div class="ask">${th.replace('"q"', '"q sm"')}${g.length ? `<ul class="opts rev">${g.map((x, i) => { const ids = x.by.split(","), n = Math.max(0, ...ids.map((id) => (st.d.won || {})[id] || 0)); return `<li style="--i:${i}" class="${x.no ? "off" : n ? "true" : ""}"><div>${esc(x.t)}<small>${x.no ? "Refusé" : n ? plus(n) + (ids.length > 1 ? " chacun" : "") : "0 point"}</small></div><span class="vs">${ids.map(pface).join("")}</span></li>`; }).join("")}</ul>` : `<p class="lead">Aucune réponse. Même le Krampus a honte.</p>`}</div>`;
  }
  const V = {
    lobby() {
      const n = pids().length, qr = !ESSAI && /gaistu\.github\.io$/.test(location.hostname), addr = (location.host + location.pathname).replace(/index\.html$/, "").replace(/\/$/, "") + (ESSAI ? "/?salle=essai" : "");
      return `<div class="lobby"><div class="l-art"><img src="mj.webp" alt=""></div><div class="l-txt"><h1>Noël<br>Maudit</h1><p class="lead">${["Zéro", "Une", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix", "Onze", "Douze", "Treize", "Quatorze", "Quinze", "Seize", "Dix-sept", "Dix-huit", "Dix-neuf", "Vingt", "Vingt et une", "Vingt-deux", "Vingt-trois", "Vingt-quatre", "Vingt-cinq"][GAMES.length] || GAMES.length} épreuves. Un Krampus. Une seule personne aura le droit de reprendre du dessert.</p>
        <div class="join">${qr ? `<img class="qr" src="qr.svg" alt="QR code du jeu">` : ""}<div><p>${qr ? "Scanne avec ton téléphone, ou va sur" : "Sur ton téléphone, va sur"}</p><b>${esc(addr)}</b><p class="cnt">${n ? n + (n > 1 ? " invités sont entrés" : " invité est entré") : "Personne n'a encore osé entrer"}</p></div></div></div></div>`;
    },
    intro(st) {
      const g = game(st.g);
      return `<div class="intro"><img class="ico" src="${g.icon}.webp" alt=""><div><h1>${esc(g.name)}</h1><ol>${g.rules.map((r) => `<li>${esc(r)}</li>`).join("")}</ol><p class="sco">${esc(g.score)}</p>${st.g === "zoom" ? films0() : ""}</div></div>`;
    },
    scores(st) { const w = ranking(st.run + "_"); return `<div class="split"><section><h2>Gagné dans cette épreuve</h2>${board(w)}</section><section><h2>Classement général</h2>${board(ranking())}</section></div>`; },
    final() {
      const r = ranking(), top = r.filter((x) => x.pos <= 3).slice(0, 3), ord = [top[1], top[0], top[2]].filter(Boolean), win = r.filter((x) => x.pos === 1);
      return `<div class="final"><h1>${win.length > 1 ? "Égalité au sommet" : win.length ? esc(pname(win[0].id)) + " survit à Noël" : "Fin"}</h1><div class="podium">${ord.map((x) => `<div class="p${x.pos}">${pface(x.id)}<b>${esc(pname(x.id))}</b><strong>${x.n}</strong></div>`).join("")}</div>
        <p class="rest">${r.slice(3).map((x) => `${x.pos}. ${esc(pname(x.id))}, ${x.n}`).join("&emsp;")}</p>${miniRank().some((x) => x.n > 0) ? `<p class="rest kro">Dompteur de Krampus : ${miniRank().filter((x) => x.pos === 1).map((x) => esc(pname(x.id))).join(" et ")}</p>` : ""}</div>`;
    },
    tirage(st) {
      const id = st.d.ids[st.d.k], done = st.d.ids.slice(0, st.d.k);
      return `<div class="tirage"><div class="t-card"><img id="tcard" src="p-${st.d.cards[st.d.k]}.webp" alt="" style="visibility:hidden"></div><div><p class="lead">Le sort désigne</p><h1>${esc(pname(id))}</h1><p class="q" id="tname"></p><div class="t-done">${done.map((x, i) => `<img src="p-${st.d.cards[i]}.webp" alt="">`).join("")}</div></div></div>`;
    },
    cast() { return `<div class="ask"><h1>La distribution</h1><div class="castrow">${pids().filter((id) => persona(players()[id].persona)).map((id, i) => `<div style="--i:${i}"><img src="p-${players()[id].persona}.webp" alt=""><b>${esc(pname(id))}</b></div>`).join("")}</div></div>`; },
    kintro(st) { const a = attack(st); return `<div class="lobby kr"><div class="l-art"><img src="krampus.webp" alt=""></div><div class="l-txt"><h1>Le Krampus attaque</h1><p class="q">${esc(a.name)}</p><p class="krule">${esc(a.rule)}</p><p class="sco">Pour le mini classement du Krampus. Le score général ne bouge pas.</p></div></div>`; },
    kr(st) {
      const a = attack(st);
      if (st.ph === "kplay") {
        if (a.id === "compte") return `<div class="gifts" id="gifts">${gifts(st)}</div>`;
        if (a.id === "ordre") return `<div class="ask"><p class="lead">Le Krampus ordonne :</p><p class="q ordre">${esc(st.d.o)}</p><p class="lead">Les plus rapides gagnent. ${st.d.l1 ? esc(pname(st.d.l1)) + " est premier !" : "Vite !"}</p></div>`;
        if (a.id === "dort") return `<div class="ask"><img class="dodo" id="dodo" src="krampus.webp" alt=""><p class="q" id="dodot">Chut…</p></div>`;
        return `<div class="ask"><p class="q">${{ pet: "Ça sent bizarre ici… Qui a pété ?", dinde: "Attrapez cette dinde !", dit: "Krampus a dit…", reflexe: "Attends le vert…", martele: "Tape ! Tape ! Tape !", intrus: "Trouve l'intrus", chrono: "Dix secondes, pas une de plus", piege: "Ne lis pas, regarde", suite: "De 1 à 12, vite !", pfc: "Qui battra le Krampus ?", jauge: "Pas une goutte à côté", statue: "Plus un geste", secoue: "Secouez ! Secouez !", laby: "Ramenez le traîneau au sapin", taupe: "Tapez les lutins, pas le Père Noël" }[a.id]}</p><p class="lead">${a.id === "pet" ? "Votez en secret. Les coupables accusent toujours les premiers." : a.id === "chrono" ? "Compter à voix haute pour embrouiller les autres est autorisé." : "Tout se passe sur ton téléphone."}</p></div>`;
      }
      const r = st.d.res || [], w = st.d.mini || {}, guilty = a.id === "pet" ? r.filter((x) => x.raw > 1 && x.raw === r[0].raw).map((x) => x.id) : [], best = a.id === "pet" ? guilty : Object.keys(w).filter((id) => w[id] === KRAMPUS.win[0]), mr = miniRank().filter((x) => x.n > 0), fr = (n) => (n / 1000).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " s";
      const lab = (v) => a.id === "ordre" ? "" : v >= 1e9 ? "Capteur bloqué" : a.id === "statue" && v != null ? (v >= 5e5 ? "A tenu " + fr(1e6 - v) : "Jusqu'au bout") : a.id === "secoue" && v != null ? -v + " secousses" : a.id === "taupe" && v != null ? plus(-v).replace("+", "") + " point" + (Math.abs(v) > 1 ? "s" : "") : a.id === "pfc" ? (v == null ? "Rien" : v + " sur 3") : a.id === "jauge" && v != null ? (v >= 9999 ? "Débordé" : (100 - v / 10).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " %") : a.id === "pet" ? v + " voix" : v == null ? "Rien" : a.id === "dit" ? (Math.floor(v / 1e5) ? Math.floor(v / 1e5) + " erreur" + (v >= 2e5 ? "s" : "") : "Sans faute") : a.id === "dinde" && v >= 5e5 ? Math.round((1e6 - v) / 1000) + " sur 10" : a.id === "dort" ? (v >= 5e5 ? Math.round((1e6 - v) / 1000) + " %" : "Volé en " + fr(v)) : a.id === "martele" ? -v + " coups" : a.id === "compte" ? v + " cadeaux" : a.id === "chrono" ? "à " + fr(v) + " près" : v >= 9999 && a.id === "reflexe" ? "Trop tôt" : fr(v);
      return `<div class="krrev"><div><div class="big-face hot">${best.length ? pface(best[0]) : `<i class="face"><img src="krampus.webp" alt=""></i>`}</div><h1>${a.id === "pet" ? (guilty.length > 1 ? "Un coup monté à " + guilty.length : guilty.length ? "C'était " + esc(pname(guilty[0])) : "Le mystère reste entier") : best.length ? best.map((id) => esc(pname(id))).join(" et ") + (best.length > 1 ? " battent" : " bat") + " le Krampus" : a.id === "pfc" ? "Personne ne fait trois sur trois" : "Le Krampus repart bredouille"}</h1>${a.id === "pfc" ? `<p class="lead">Le Krampus a joué</p><p class="q">${String(st.d.plan).split("").map((k) => PFC[+k]).join(" ")}</p>` : ""}${a.id === "compte" ? `<p class="lead">Il y avait <mark>${st.d.n} cadeaux</mark>.</p>` : a.id === "pet" ? `<p class="lead">Ceux qui l'ont accusé gagnent ${KRAMPUS.win[1]} points.</p>` : ""}
          ${mr.length ? `<div class="krmini"><h2>Mini classement</h2><p>${mr.map((x) => `<span>${x.pos}. ${esc(pname(x.id))} <b>${x.n}</b></span>`).join("")}</p></div>` : ""}</div>
        <ol class="board">${r.map((x, i) => `<li style="--i:${i}"><span class="pos">${i + 1}</span>${pface(x.id)}<b>${esc(pname(x.id))}</b><span class="kv">${x.mv ? x.mv.split("").map((k) => PFC[+k]).join("") + " " : ""}${lab(x.raw)} ${gain(w, x.id)}</span></li>`).join("")}</ol></div>`;
    },
    faux(st) {
      const c = st.d.deck[st.i], hole = (t) => esc(c.q).replace("____", t);
      if (st.ph === "write") return `<div class="ask"><p class="q">${hole(`<u></u>`)}</p><p class="lead">Invente un mensonge crédible.</p></div>`;
      if (st.ph === "choose") return `<div class="ask"><p class="q sm">${hole(`<u></u>`)}</p><ul class="opts">${st.d.opts.map((o, i) => `<li style="--i:${i}">${esc(o.t)}</li>`).join("")}</ul></div>`;
      const v = st.d.votes || {}, o = st.d.opts.map((x, i) => Object.assign({ i }, x)).sort((a, b) => (a.by[0] === "vrai") - (b.by[0] === "vrai"));
      return `<div class="ask"><p class="q sm">${hole(`<mark>${esc(c.a)}</mark>`)}</p><ul class="opts rev">${o.map((x, k) => { const t = x.by[0] === "vrai", w = Object.keys(v).filter((id) => v[id] === x.i);
        return `<li class="${t ? "true" : ""}" style="--i:${k}"><div>${esc(x.t)}<small>${t ? "La vérité" : x.by[0] === "leurre" ? "Mensonge du Krampus" : "Mensonge de " + x.by.map((b) => esc(pname(b))).join(" et ")}</small></div><span class="vs">${w.map(pface).join("")}</span></li>`; }).join("")}</ul></div>`;
    },
    dessin(st) {
      if (st.ph === "draw") return `<div class="ask"><p class="q">Dessinez votre sujet maudit.</p><p class="lead">Sans écrire de mots. Personne ne juge. Enfin, si.</p></div>`;
      const d = (inputs(st.d.box)[st.d.who] || {}).v, good = st.d.sub[st.d.who], v = st.d.votes || {};
      return `<div class="gallery"><figure>${strokesSvg(d)}<figcaption>Une œuvre de ${esc(pname(st.d.who))}</figcaption></figure><div><h2>${st.ph === "guess" ? "Quel était le sujet ?" : "C'était…"}</h2><ul class="opts one ${st.ph === "reveal" ? "rev" : ""}">${st.d.opts.map((o, i) => `<li class="${st.ph === "reveal" ? (o === good ? "true" : "off") : ""}" style="--i:${i}"><div>${esc(o)}</div>${st.ph === "reveal" ? `<span class="vs">${Object.keys(v).filter((id) => v[id] === i).map(pface).join("")}</span>` : ""}</li>`).join("")}</ul></div></div>`;
    },
    qui(st) {
      const q = `<p class="q">${esc(st.d.deck[st.i])}</p>`;
      if (st.ph === "vote") return `<div class="ask">${q}<p class="lead">Vote en secret. Oui, tu peux voter pour toi.</p></div>`;
      const c = {}; for (const x of Object.values(st.d.votes || {})) c[x] = (c[x] || 0) + 1;
      const r = Object.keys(c).sort((a, b) => c[b] - c[a]);
      return `<div class="ask">${q}<div class="bars">${r.map((id, i) => `<div class="${(st.d.top || []).includes(id) ? "top" : ""}" style="--i:${i};--w:${(c[id] / c[r[0]]) * 100}%">${pface(id)}<b>${esc(pname(id))}</b><span><i></i></span><strong>${c[id]}</strong></div>`).join("") || "<p class='lead'>Personne n'a osé voter.</p>"}</div>${st.d.top || !r.length ? "" : "<p class='lead'>Aucune majorité : personne ne marque.</p>"}</div>`;
    },
    impo(st) {
      if (st.ph === "talk") return `<div class="ask"><p class="q">Un intrus est à table.</p><p class="lead">Un seul mot d'indice chacun, à voix haute, dans cet ordre. Faites deux tours.</p><div class="order">${st.d.order.filter((id) => players()[id]).map((id, i) => `<div style="--i:${i}"><span>${i + 1}</span>${pface(id)}<b>${esc(pname(id))}</b></div>`).join("")}</div></div>`;
      if (st.ph === "vote") return `<div class="ask"><p class="q">Qui est l'imposteur ?</p><p class="lead">Débattez, accusez, puis votez sur votre téléphone.</p></div>`;
      const v = st.d.votes || {}, n = Object.values(v).filter((x) => x === st.d.imp).length;
      return `<div class="ask"><div class="big-face ${st.d.caught ? "caught" : ""}">${pface(st.d.imp)}</div><p class="q">${st.d.caught ? `L'imposteur, c'était bien ${esc(pname(st.d.imp))} !` : `C'était ${esc(pname(st.d.imp))}, et le crime reste impuni.`}</p>
        ${st.ph === "last" ? `<p class="lead">Dernière chance : devine le mot secret, à voix haute.</p>` : `<p class="lead">${n} vote${n > 1 ? "s" : ""} contre l'imposteur. Le mot secret était <mark>${esc(st.d.deck[st.i])}</mark>${st.d.caught ? (st.d.guess ? ", et il a été deviné." : ".") : "."}</p>`}</div>`;
    },
    zoom(st) {
      const t = st.d.deck[st.i], f = films.find((x) => x.n === t);
      return `<div class="zoom ${st.ph}"><div class="frame">${f ? `<img id="zimg" src="${f.url}" alt="" style="transform-origin:${st.d.foc[0]}% ${st.d.foc[1]}%">` : "<p>Image introuvable sur cet ordinateur</p>"}</div>
        ${st.ph === "buzz" ? `<div class="buzzed">${pface(st.d.who)}<b>${esc(pname(st.d.who))}</b><span>Ta réponse ?</span></div>` : ""}${st.ph === "reveal" ? `<div class="answer"><b>${esc(t)}</b>${st.d.won ? gains(st.d.won) : "<p>Personne n'a trouvé.</p>"}</div>` : ""}</div>`;
    },
    bon(st) {
      const c = st.d.deck[st.i];
      if (st.ph === "answer") return `<div class="ask"><p class="q">${esc(c.q)}</p><p class="lead">Le plus proche gagne.</p></div>`;
      return `<div class="ask"><p class="q sm">${esc(c.q)}</p><p class="num">${fmt2(c)} <small>${esc(c.u)}</small></p><div class="order est">${(st.d.list || []).map((x, i) => `<div style="--i:${i}">${pface(x.id)}<b>${esc(pname(x.id))}</b><span>${fmt2(c, x.v)}</span>${gain(st.d.won, x.id)}</div>`).join("")}</div></div>`;
    },
    blind(st) {
      const s = st.d.s && st.d.s[st.d.j], past = String(st.d.past || "").split(",");
      if (st.ph === "theme") return `<div class="ask"><div class="chef">${pface(st.d.chef)}<p class="q">${esc(pname(st.d.chef))}, choisis ton thème</p></div><div class="tgrid">${[["3 points", "Une décennie, tous les styles", Object.keys(MUSIC).concat("mix")], ["2 points", "Un style, toutes décennies", Object.keys(STYLES).map((s) => "s-" + s).concat(Object.keys(EXTRA).filter((k) => k !== "mix"))]].map(([p, l, ids], i) => `<div style="--i:${i}"><b>${p}<small>${l}</small></b><p>${ids.map((id) => `<span class="${past.includes(id) ? "done" : ""}">${esc(themeName(id))}</span>`).join("")}</p></div>`).join("")}<div style="--i:2"><b>1 point<small>Une décennie et un style</small></b><p><span>Rap années 90</span><span>Rock années 80</span><span>…</span></p></div></div></div>`;
      if (st.ph === "load") return `<div class="ask"><p class="lead">Le choix de ${esc(pname(st.d.chef))}</p><h1>${esc(themeName(st.d.th))}</h1><p class="q">${themePts(st.d.th)} point${themePts(st.d.th) > 1 ? "s" : ""} par bonne réponse</p><p class="lead">Le Krampus fouille dans ses disques…</p></div>`;
      const bars = `<div class="eq ${st.ph}">${Array.from({ length: 24 }, (_, i) => `<i style="--d:${(i * 37) % 11}"></i>`).join("")}</div>`;
      if (st.ph === "listen") return `<div class="ask"><p class="lead">${esc(themeName(st.d.th))}, le choix de ${esc(pname(st.d.chef))}</p>${bars}<p class="q">${esc(pname(st.d.chef))} : ${esc(songAsk(s).toLowerCase())}</p><p class="lead">Les autres, silence.</p></div>`;
      if (st.ph === "buzz") return `<div class="ask"><div class="big-face hot">${pface(st.d.who)}</div><p class="q">${esc(pname(st.d.who))}, ta réponse ?</p></div>`;
      return `<div class="disc">${s.c ? `<img src="${esc(s.c)}" alt="">` : `<div class="vinyl"></div>`}<div><h1>${esc(s.w || s.a)}</h1><p class="q">${esc(s.w ? s.t + ", " + s.a : s.t)}</p><p class="lead">${st.d.won ? `${esc(pname(st.d.who))} a trouvé.` : `${esc(pname(st.d.chef))} n'a pas trouvé.`}</p>${s.u ? `<p class="src">Extrait : ${/dzcdn|deezer/.test(s.u) ? "Deezer" : "iTunes"}</p>` : ""}</div></div>`;
    },
    coul(st) {
      const n = st.d.seq.length, on = alive(st).length, names = (s) => String(s || "").split(",").filter((id) => players()[id]).map((id) => esc(pname(id)));
      if (st.ph === "reveal") {
        const f = names(st.d.fin), l = names(st.d.lost);
        return `<div class="ask">${st.d.fin ? `<div class="faces">${st.d.fin.split(",").map(pface).join("")}</div><h1>${f.length > 1 ? "Les derniers survivants" : f[0] + " survit"}</h1><p class="lead">${f.length > 1 ? f.join(", ") + ". " : ""}La suite comptait ${n} couleurs.</p>` : `<p class="q">${l.length ? (l.length > 1 ? "Éliminés : " : "Éliminé : ") + l.join(", ") : "Tout le monde a réussi"}</p><p class="lead">Encore ${on} en vie. Une couleur de plus…</p>`}
          <div class="soluce">${st.d.seq.split("").map((c) => `<i class="c${c}">${PADS[c]}</i>`).join("")}</div></div>`;
      }
      return `<div class="simon ${st.ph}"><div class="pads" id="pads">${PADS.map((p, i) => `<i class="c${i}">${p}</i>`).join("")}</div><div><p class="num">${n} <small>couleurs</small></p><p class="q">${st.ph === "show" ? "Regarde bien…" : "À vous !"}</p><p class="lead">${on} joueur${on > 1 ? "s" : ""} encore en vie</p></div></div>`;
    },
    pile(st) {
      const s = st.d.deck[st.i], fr = (n, k) => n.toLocaleString("fr-FR", { minimumFractionDigits: k, maximumFractionDigits: k });
      if (st.ph === "stop") return `<div class="ask"><p class="lead">Arrête-toi pile à</p><p class="num">${fr(s, s % 1 ? 1 : 0)} <small>secondes</small></p><p class="q" id="pclk"></p></div>`;
      return `<div class="ask"><p class="lead">Il fallait viser</p><p class="num">${fr(s, s % 1 ? 1 : 0)} <small>secondes</small></p>${(st.d.list || []).length ? `<div class="order est">${st.d.list.map((x, i) => `<div style="--i:${i}">${pface(x.id)}<b>${esc(pname(x.id))}</b><span>${fr(x.v / 1000, 2)} s</span>${gain(st.d.won, x.id)}</div>`).join("")}</div>` : `<p class="q">Personne n'a appuyé.</p>`}</div>`;
    },
    vf(st) {
      const c = st.d.deck[st.i];
      if (st.ph === "vote") return `<div class="ask"><p class="q">${esc(c.q)}</p><p class="lead">Vrai ou faux ?</p></div>`;
      const v = st.d.votes || {}, camp = (k, t) => `<div class="camp ${c.v === +k ? "good" : ""}"><b>${t}</b><span class="vs">${Object.keys(v).filter((id) => v[id] === k).map(pface).join("") || "<small>Personne</small>"}</span></div>`;
      const hot = Object.entries(st.d.serie || {}).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]);
      return `<div class="ask"><p class="q sm">${esc(c.q)}</p><p class="verdict ${c.v ? "v" : "f"}">${c.v ? "Vrai" : "Faux"}</p><p class="lead">${esc(c.x)}</p><div class="camps">${camp("1", "Vrai")}${camp("0", "Faux")}</div>${hot.length ? `<p class="serie">En série : ${hot.map(([id, n]) => `${esc(pname(id))} ×${n}`).join(", ")}</p>` : ""}</div>`;
    },
    pref(st) {
      const c = st.d.deck[st.i], v = st.d.votes || {}, rev = st.ph === "reveal";
      const side = (k) => { const l = Object.keys(v).filter((id) => v[id][0] === k); return `<div class="side s${k} ${rev && st.d.maj === k ? "good" : ""}"><b>${esc(c[k])}</b>${rev ? `<span class="vs">${l.map(pface).join("") || "<small>Personne</small>"}</span>` : ""}</div>`; };
      const ok = Object.keys(st.d.won || {});
      return `<div class="ask"><p class="lead">${rev ? (st.d.maj === "=" ? "Égalité parfaite" : "La majorité a tranché") : "Tu préfères…"}</p><div class="duel">${side("0")}<i>ou</i>${side("1")}</div><p class="lead">${rev ? (st.d.maj === "=" ? "1 point pour tous ceux qui ont répondu." : ok.length ? "Bien deviné : " + ok.map((id) => esc(pname(id))).join(", ") : "Personne ne l'avait deviné.") : "Fais ton choix, puis devine celui de la majorité."}</p></div>`;
    },
    coffre(st) {
      if (st.ph === "chest") {
        const box = inputs(st.key), l = (st.pl || []).filter((id) => players()[id] && box[id]).sort((a, b) => box[b].v - box[a].v);
        return `<div class="ask"><p class="lead" id="chlead">Le coffre va s'ouvrir</p><p class="huge" id="chest"></p><div class="order est">${l.map((id) => `<div>${pface(id)}<b>${esc(pname(id))}</b><span>${chest(box[id].v)}</span></div>`).join("") || `<p class="lead">Personne n'est encore parti.</p>`}</div></div>`;
      }
      return `<div class="ask"><div class="big-face hot"><i class="face"><img src="krampus.webp" alt=""></i></div><p class="q">Le coffre se ferme à ${chest(st.d.shut)} point${chest(st.d.shut) > 1 ? "s" : ""} !</p><div class="order est">${(st.d.list || []).map((x, i) => `<div style="--i:${i}" class="${x.v ? "" : "rate"}">${pface(x.id)}<b>${esc(pname(x.id))}</b>${x.v ? `<em>${plus(x.v)}</em>` : "<span>0</span>"}</div>`).join("")}</div></div>`;
    },
    onde: (st) => mots(st, "Écrivez tous la même chose, sans vous parler."),
    seul: (st) => mots(st, "Écris une réponse que personne d'autre n'aura."),
    enchere(st) {
      const d = st.d, th = esc(d.deck[st.i]), who = d.who ? esc(pname(d.who)) : "";
      if (st.ph === "bid") return `<div class="ask"><p class="lead">Combien pouvez-vous en citer en 30 secondes ?</p><p class="q">Des ${th}</p>${d.who ? `<p class="num">${d.top}</p><p class="lead">${who} mène. Qui dit mieux ?</p>` : `<p class="lead">Lancez les enchères sur votre téléphone.</p>`}</div>`;
      if (st.ph === "ready") return `<div class="ask"><div class="big-face">${pface(d.who)}</div><p class="q">Adjugé ! ${who} doit citer ${d.top} ${th}.</p><p class="lead">Lance le chrono depuis ton téléphone quand tu es prêt.</p></div>`;
      if (st.ph === "prove") return `<div class="ask"><p class="lead">${who} cite des ${th}</p><p class="huge">${d.n}</p><p class="q">sur ${d.top}</p></div>`;
      if (st.ph === "last") return `<div class="ask"><p class="q">Temps écoulé !</p><p class="num">${d.n} <small>sur ${d.top}</small></p><p class="lead">Le maître du jeu tranche.</p></div>`;
      return !d.who ? `<div class="ask"><p class="q">Personne n'a osé.</p><p class="lead">Le Krampus est déçu.</p></div>` : `<div class="ask"><div class="big-face ${d.ok ? "caught" : "dead"}">${pface(d.who)}</div><p class="verdict ${d.ok ? "v" : "f"}">${d.ok ? "Pari tenu" : "Pari raté"}</p><p class="lead">${who} avait promis ${d.top} ${th}. ${d.ok ? "4 points !" : "1 point pour tous les autres."}</p></div>`;
    },
    memoire(st) {
      const d = st.d, q = (d.qs || [])[d.k];
      if (st.ph === "arm") return `<div class="ask"><p class="q">Ouvrez grand les yeux</p><p class="lead">La scène va rester 10 secondes. Rangez les appareils photo.</p></div>`;
      if (st.ph === "show") return sceneHtml(d.sc);
      if (st.ph === "answer") return `<div class="ask"><p class="lead">Question ${d.k + 1} sur 3</p><p class="q">${esc(q.q)}</p><ul class="opts">${q.r.map((t, i) => `<li style="--i:${i}">${esc(t)}</li>`).join("")}</ul></div>`;
      const w = Object.keys(d.won || {});
      return `<div class="ask"><p class="q sm">${esc(q.q)}</p><p class="q"><mark>${esc(q.r[+q.good])}</mark></p>${d.k === 2 ? sceneHtml(d.sc, "petite") : ""}<div class="vs gros">${w.map(pface).join("") || `<p class="lead">Personne n'a trouvé.</p>`}</div></div>`;
    },
    traitre(st) {
      const d = st.d, k = d.k, team = k != null ? d.teams[k].split(",").filter((id) => players()[id]) : [], past = `<div class="missions">${[0, 1, 2, 3].map((i) => `<i class="${d.res[i] === "1" ? "sab" : d.res[i] === "0" ? "ok" : i === k ? "now" : ""}">${i + 1}</i>`).join("")}</div>`;
      if (st.ph === "role") return `<div class="ask"><p class="q">Un traître est parmi vous</p><p class="lead">Regarde ton rôle sur ton téléphone, sans le montrer à personne.</p></div>`;
      if (st.ph === "mission") return `<div class="ask">${past}<p class="lead">Mission ${k + 1}</p><p class="q">${esc(d.mis[k])}</p><div class="order">${team.map((id, i) => `<div style="--i:${i}">${pface(id)}<b>${esc(pname(id))}</b></div>`).join("")}</div><p class="lead">Les équipiers choisissent en secret sur leur téléphone.</p></div>`;
      if (st.ph === "bilan") { const s = d.res[k] === "1"; return `<div class="ask">${past}<p class="q sm">${esc(d.mis[k])}</p><p class="verdict ${s ? "f" : "v"}">${s ? "Sabotage" : "Réussie"}</p><div class="order">${team.map((id) => `<div>${pface(id)}<b>${esc(pname(id))}</b></div>`).join("")}</div><p class="lead">${s ? "L'un d'eux a trahi. Qui ?" : "Personne n'a trahi. Ou bien quelqu'un attend son heure."}</p></div>`; }
      const hist = `<div class="histo">${d.teams.map((t, i) => `<div class="${d.res[i] === "1" ? "sab" : "ok"}"><b>${esc(d.mis[i])}</b><span class="vs">${t.split(",").filter((id) => players()[id]).map(pface).join("")}</span><small>${d.res[i] === "1" ? "Sabotée" : "Réussie"}</small></div>`).join("")}</div>`;
      if (st.ph === "vote") return `<div class="ask"><p class="q">Qui est le traître ?</p>${hist}<p class="lead">Accusez, défendez-vous, puis votez.</p></div>`;
      return `<div class="ask"><div class="big-face ${d.caught ? "caught" : "hot"}">${pface(d.tr)}</div><p class="q">Le traître était ${esc(pname(d.tr))}</p><p class="lead">${d.caught ? "Démasqué !" : "Et il court toujours."}</p>${gains(d.won)}</div>`;
    },
    poker(st) {
      const d = st.d; if (st.ph === "bet") return `<div class="ask"><div class="cartes">${(st.pl || []).filter((id) => players()[id]).map((id, i) => `<div style="--i:${i}"><span class="carte dos">?</span>${pface(id)}</div>`).join("")}</div><p class="q">Tu vois toutes les cartes, sauf la tienne.</p><p class="lead">Bluffez à voix haute, puis misez sur votre téléphone.</p></div>`;
      const l = (st.pl || []).filter((id) => players()[id] && d.cards[id]).sort((a, b) => !!d.bets[b] - !!d.bets[a] || d.cards[b] - d.cards[a]);
      return `<div class="ask"><p class="q">${d.top ? esc(pname(l[0])) + " gagne avec un " + d.top : "Tout le monde s'est couché"}</p><div class="cartes">${l.map((id, i) => `<div style="--i:${i}" class="${d.bets[id] ? "" : "rate"}"><span class="carte ${d.top && i === 0 ? "win" : ""}">${d.cards[id]}</span>${pface(id)}<b>${esc(pname(id))}</b><small>${d.bets[id] ? "Mise " + d.bets[id] : "Couché"}</small>${gain(d.won, id)}</div>`).join("")}</div></div>`;
    },
    cadeaux(st) {
      const d = st.d, o = (d.ord || []).filter((id) => players()[id]), [a, b] = String(d.log || "").split(">");
      const msg = !d.log ? "" : `<p class="lead troc">${b ? esc(pname(a)) + " a échangé avec " + esc(pname(b)) : esc(pname(a)) + " garde son cadeau"}</p>`;
      if (st.ph === "reveal") { const l = o.slice().sort((x, y) => d.g[y] - d.g[x]); return `<div class="ask">${msg}<p class="q">On ouvre !</p><div class="cartes dons">${l.map((id, i) => `<div style="--i:${i * 3}"><span class="don">${GIFTS[d.g[id]][0]}</span><b>${esc(pname(id))}</b><small>${GIFTS[d.g[id]][1]}</small>${gain(d.won, id) || "<em>0</em>"}</div>`).join("")}</div></div>`; }
      return `<div class="ask">${msg || `<p class="lead">Regarde ton cadeau en secret.</p>`}<div class="cartes dons">${o.map((id) => `<div class="${id === d.who ? "actif" : ""}"><span class="don">🎁</span>${pface(id)}<b>${esc(pname(id))}</b></div>`).join("")}</div><p class="q">${d.who ? esc(pname(d.who)) + ", tu gardes ou tu échanges ?" : "Un cadeau chacun"}</p></div>`;
    },
    buzzer(st) {
      const d = st.d, out = (d.out || "").split(","), v = d.val ? d.val + " point" + (d.val > 1 ? "s" : "") : "Pour l'honneur", l = d.box ? buzzOrder(d.box) : [];
      const file = l.length ? `<div class="order est">${l.map((x) => `<div class="${out.includes(x.id) ? "rate" : ""}">${pface(x.id)}<b>${esc(pname(x.id))}</b><span>${x.late ? "+" + (x.late / 1000).toFixed(2).replace(".", ",") + " s" : "1er"}</span></div>`).join("")}</div>` : "";
      if (st.ph === "libre") return `<div class="ask"><p class="lead">Question ${st.i + 1} · ${v}</p><p class="huge">BUZZEZ</p>${file || `<p class="lead">Écoutez la question du maître du jeu.</p>`}</div>`;
      if (st.ph === "buzz") return `<div class="ask"><div class="big-face hot">${pface(d.who)}</div><p class="q">${esc(pname(d.who))}, ta réponse ?</p>${file}</div>`;
      return d.who ? `<div class="ask"><div class="big-face caught">${pface(d.who)}</div><p class="verdict v">Bonne réponse</p>${d.val ? gains(d.won) : `<p class="q">Bravo ${esc(pname(d.who))}</p>`}</div>` : `<div class="ask"><p class="q">Personne n'a trouvé.</p></div>`;
    },
    suis(st) {
      const c = st.d.deck[st.i], rev = st.ph === "reveal";
      return `<div class="ask"><p class="${rev ? "q" : "lead"}">${rev ? esc(c.n) : "Qui suis-je ? Encore " + (5 - st.d.k) + (st.d.k < 4 ? " points à prendre" : " point à prendre")}</p><ol class="indices">${c.h.slice(0, rev ? 5 : st.d.k + 1).map((h, i) => `<li class="${i === st.d.k && !rev ? "new" : ""}">${esc(h)}</li>`).join("")}</ol>${rev ? (st.d.won ? gains(st.d.won) : `<p class="lead">Personne n'a trouvé.</p>`) : ""}${st.ph === "buzz" ? `<div class="buzzed">${pface(st.d.who)}<b>${esc(pname(st.d.who))}</b><span>Ta réponse ?</span></div>` : ""}</div>`;
    },
    plus(st) {
      const d = st.d, q = d.qs[d.k], rev = st.ph === "reveal", g = plusGood(q), v = d.votes || {}, val = (n) => fmt(n) + (q[5] ? " " + q[5] : "");
      const side = (s, n, x) => `<div class="side s${s === "a" ? 0 : 1} ${rev && s === g ? "good" : ""} ${rev && s !== g ? "faux2" : ""}"><b>${esc(n)}</b>${rev ? `<p class="lead">${esc(val(x))}</p><span class="vs">${Object.keys(v).filter((id) => v[id] === s).map(pface).join("")}</span>` : ""}</div>`;
      const names = (l) => String(l || "").split(",").filter((id) => players()[id]).map((id) => esc(pname(id))).join(", "), fin = names(d.fin);
      return `<div class="ask"><p class="q sm">${esc(q[0])}</p><div class="duel">${side("a", q[1], q[2])}<i>ou</i>${side("b", q[3], q[4])}</div><p class="lead">${!rev ? alive(st).length + " joueurs encore debout" : d.fin ? (d.fin.includes(",") ? "Survivants : " : "Dernier debout : ") + fin : d.none ? "Tout le monde s'est trompé, personne n'est éliminé." : d.lost ? "Éliminés : " + names(d.lost) : "Tout le monde survit."}</p></div>`;
    },
    mise(st) {
      const d = st.d, li = (rev) => `<ul class="opts ${rev ? "rev" : ""}">${d.r.map((t, i) => `<li style="--i:${rev ? 0 : i}" class="${rev ? (String(i) === d.good ? "true" : "off") : ""}"><span>${esc(t)}</span>${rev ? `<span class="vs">${Object.keys(d.votes || {}).filter((id) => d.votes[id] === String(i)).map(pface).join("")}</span>` : ""}</li>`).join("")}</ul>`;
      if (st.ph === "bet") return `<div class="ask"><p class="lead">Une seule question. Son thème :</p><p class="q">${esc(d.t)}</p><p class="lead">Combien de tes points es-tu prêt à risquer ? Mise en secret sur ton téléphone.</p></div>`;
      if (st.ph === "answer") return `<div class="ask"><p class="q sm">${esc(d.q)}</p>${li()}</div>`;
      const l = (st.pl || []).filter((id) => players()[id]).sort((a, b) => ((d.won || {})[b] || 0) - ((d.won || {})[a] || 0));
      return `<div class="ask"><p class="q sm">${esc(d.q)}</p>${li(true)}${d.x ? `<p class="lead">${esc(d.x)}</p>` : ""}<div class="order est">${l.map((id, i) => `<div style="--i:${i + 6}">${pface(id)}<b>${esc(pname(id))}</b>${gain(d.won, id) || "<span>0</span>"}</div>`).join("")}</div></div>`;
    },
    bruit: (st) => V.mime(st),
    mime(st) {
      if (st.ph === "ready") return `<div class="ask"><div class="big-face">${pface(st.d.who)}</div><p class="q">${esc(pname(st.d.who))}, viens devant la TV.</p><p class="lead">Lance le chrono depuis ton téléphone quand tu es en place.</p></div>`;
      const l = (st.d.log || "").split("|").filter(Boolean).map((x) => x.split("~"));
      const list = `<ul class="found">${l.map(([w, id]) => `<li>${esc(w)} ${pface(id)}</li>`).join("")}</ul>`;
      if (st.ph === "act") return `<div class="ask"><p class="huge" ${st.ends && !st.paused ? `data-ends="${st.ends}"` : ""}></p><p class="lead">${esc(pname(st.d.who))} ${st.g === "bruit" ? "fait du bruit" : "mime"}. Criez vos réponses !</p>${list}</div>`;
      return `<div class="ask"><p class="q">${l.length} mot${l.length > 1 ? "s" : ""} trouvé${l.length > 1 ? "s" : ""} avec ${esc(pname(st.d.who))}</p>${list}</div>`;
    },
    bombe(st) {
      if (st.ph === "arm") return `<div class="ask"><p class="lead">La bûche commence chez</p><div class="big-face">${pface(st.d.who)}</div><p class="q">${esc(pname(st.d.who))}</p><p class="lead">Refilez-la dès qu'elle arrive chez vous.</p></div>`;
      if (st.ph === "tick") return `<div class="ask"><div class="bomb"><div class="big-face hot">${pface(st.d.who)}</div></div><p class="q">${esc(pname(st.d.who))} !</p></div>`;
      return `<div class="ask"><div class="big-face dead">${pface(st.d.who)}</div><p class="q">BOUM. La crème au beurre est pour ${esc(pname(st.d.who))}.</p></div>`;
    },
  };
  /* cadeaux à compter : positions tirées de la partie, sans chevauchement */
  function gifts(st) {
    let s = st.d.t0 % 99991; const rnd = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647, cells = [];
    for (let i = 0; i < 40; i++) cells.push([rnd(), i]); cells.sort((a, b) => a[0] - b[0]);
    return cells.slice(0, st.d.n).map(([, i]) => `<span style="left:${((i % 10) + 0.15 + rnd() * 0.5) * 9.7}%;top:${(Math.floor(i / 10) + 0.05 + rnd() * 0.35) * 24}%;--r:${Math.round(rnd() * 40 - 20)}deg">🎁</span>`).join("");
  }
  const fmt2 = (c, v) => { const n = v == null ? c.a : v; return c.u ? n.toLocaleString("fr-FR") : String(n); };   // les années s'écrivent sans espace

  /* rétrécit le contenu s'il ne tient pas dans l'écran */
  function fit() {
    const m = $("#main"), e = m && m.firstElementChild; if (!e || e.classList.contains("zoom")) return;
    let z = 1; e.style.zoom = "";
    while (z > 0.5 && (m.scrollHeight > m.clientHeight + 1 || m.scrollWidth > m.clientWidth + 1)) { z -= 0.04; e.style.zoom = z; }
  }
  window.addEventListener("resize", () => started && fit());
  function render() {
    if (!started) return;
    const st = Engine.st, g = game(st.g), n = st.d && st.d.deck ? st.d.deck.length : 0;
    document.body.dataset.ph = st.ph;
    if (!store.ready) return paint("#main", `<div class="ask"><p class="q">Connexion au chalet…</p><p class="lead">${store.denied ? "Firebase refuse l'accès : vérifie les règles de la base." : "Vérifie que l'ordinateur est bien sur Internet."}</p></div>`);
    const count = st.g === "blind" && st.d.s && st.ph !== "scores" ? `<span>${st.d.j + 1} sur ${st.d.s.length}</span>` : g && n > 1 && !["intro", "scores"].includes(st.ph) ? `<span>${st.i + 1} sur ${n}</span>` : st.g === "dessin" && st.d.order && st.ph !== "scores" ? `<span>${st.d.k + 1} sur ${st.d.order.length}</span>` : "";
    if (busy !== null && st.g === "zoom" && st.ph === "intro") delete last["#main"];
    paint("#top", g && !["intro", "kintro", "tirage", "cast"].includes(st.ph) ? `<b class="gname">${esc(g.name)}</b>${count}${st.ph === "act" && !st.paused ? "" : clock(st)}` : "");
    const view = V[st.ph] || V[st.g];
    const fresh = paint("#main", view ? view(st) : ""); if (fresh) sound(st);
    const dead = ["coul", "plus"].includes(st.g) && !["intro", "scores"].includes(st.ph) ? pids().filter((id) => !alive(st).includes(id) && !String(st.d.fin || "").split(",").includes(id)) : [];
    const ask = ASK.includes(st.ph), vs = ask ? Engine.voters(st) : [], box = inputs(st.key), t = totals();
    paint("#foot", ["final", "cast"].includes(st.ph) ? "" : pids().map((id) => { const ok = ask && box[id] && (st.ph !== "draw" || box[id].ok), out = st.g === "blind" ? ["listen", "buzz"].includes(st.ph) && id !== st.d.chef : ["zoom", "suis", "buzzer"].includes(st.g) && (st.d.out || "").split(",").includes(id) && st.ph !== "reveal";
      return `<div class="pl ${ask && vs.includes(id) ? (ok ? "ok" : "wait") : ""} ${out || dead.includes(id) ? "out" : ""}">${pface(id)}<div><b>${esc(pname(id))}</b><span>${t[id]}${st.ph !== "scores" && st.ph !== "last" && gain(st.d && st.d.won, id) || " pt" + (Math.abs(t[id]) > 1 ? "s" : "")}</span></div></div>`; }).join(""));
    if (fresh) fit();
    const fx = DATA().fx;
    if (fxSeen === null) fxSeen = fx ? fx.id : "";
    else if (fx && fx.id !== fxSeen) {
      fxSeen = fx.id; S.evil();
      $("#fx").innerHTML = `<div class="splash say"><h1>${esc(fx.text)}</h1></div>`;
      clearTimeout(render.t); render.t = setTimeout(() => ($("#fx").innerHTML = ""), 6000);
    }
  }
  let prev = "", lastCh = "";
  function sound(st) {
    const k = (st.key || "") + st.ph; if (k === prev) { if (st.g === "bombe" || st.ph === "act" || ["chest", "bid", "prove", "tri"].includes(st.ph)) S.pop(); return; } prev = k;
    ({ stop: () => {}, chest: () => {}, show: () => {}, listen: () => {}, load: S.pop, theme: S.pop,  repeat: S.pop, kintro: S.evil, tirage: S.pop, cast: S.good, intro: S.bell, buzz: S.buzz, boom: S.boom, reveal: st.g === "coffre" ? S.boom : st.g === "blind" ? () => {} : st.g === "coul" && !st.d.fin ? S.pop : S.good, scores: S.good, final: S.good, recap: S.bell, last: S.evil }[st.ph] || (st.ph === "lobby" ? S.pop : S.go))();
  }
  function frame() {
    const st = Engine.st, z = $("#zimg"); if (z) z.style.transform = `scale(${st.g === "zoom" ? zoomScale(st) : 1})`;
    music(st);
    const pk = $("#pclk");
    if (pk && st.ph === "stop" && !st.paused) { const e = store.now() - st.d.t0 - 3000, v = e < 0 ? String(Math.max(1, Math.ceil(-e / 1000))) : "Comptez dans votre tête…"; if (pk.textContent !== v) { pk.textContent = v; e < 0 ? S.tick() : S.go(); } }
    const ch = $("#chest");
    if (ch && st.ph === "chest" && !st.paused) {
      const e = store.now() - st.d.t0 - 3000, shut = e >= st.d.shut, v = e < 0 ? String(Math.max(1, Math.ceil(-e / 1000))) : shut ? "CLAC" : String(chest(e)), k = (e < 0 ? "a" : "b") + v;
      if (ch.textContent !== v || ch.dataset.k !== k) { ch.dataset.k = k; ch.textContent = v; ch.className = "huge" + (e < 0 ? " attend" : shut ? " late" : " gold"); $("#chlead").textContent = e < 0 ? "Le coffre va s'ouvrir" : shut ? "Trop tard !" : "Dans le coffre"; if (lastCh !== k + st.key) { lastCh = k + st.key; e < 0 ? S.tick() : shut ? S.buzz() : S.col(Math.min(3, Math.floor((chest(e) - 1) / 3))); } }
    }
    const dd = $("#dodo");
    if (dd && st.ph === "kplay" && !st.paused) { const [z] = napping(st.d.plan, store.now() - st.d.t0), v = z ? "Chut… il dort" : "IL REGARDE !"; if ($("#dodot").textContent !== v) { $("#dodot").textContent = v; dd.className = "dodo" + (z ? "" : " woke"); if (!z) S.buzz(); } }
    const pd = $("#pads");
    if (pd && st.ph === "show" && !st.paused) {          // allume les couleurs une par une
      const s = padStep(st.d.seq.length), e = store.now() - st.d.t0 - 900, i = Math.floor(e / s), lit = e >= 0 && i < st.d.seq.length && e % s < s * 0.68 ? i : -1;
      if (pd.dataset.i !== String(lit)) { pd.dataset.i = lit; [...pd.children].forEach((x, k) => x.classList.toggle("lit", lit >= 0 && +st.d.seq[lit] === k)); if (lit >= 0) S.col(+st.d.seq[lit]); }
    }
    const tc = $("#tcard");
    if (tc && st.ph === "tirage") {                      // la carte défile, puis s'arrête sur le personnage
      const e = store.now() - st.d.t0, fin = e > 3000, step = Math.floor(Math.sqrt(Math.max(0, e) / 3000) * 22);
      const id = fin ? st.d.cards[st.d.k] : PERSONAS[step % PERSONAS.length].id, src = "p-" + id + ".webp";
      if (tc.dataset.s !== step + "" + fin) { if (tc.dataset.s) fin ? S.good() : S.tick(); tc.dataset.s = step + "" + fin; tc.src = src; tc.style.visibility = ""; tc.parentNode.className = "t-card" + (fin ? " fin" : ""); $("#tname").textContent = fin ? persona(id).name : ""; }
    }
    const gf = $("#gifts"); if (gf && store.now() > st.d.t0 + 5000 && !gf.dataset.off) { gf.dataset.off = 1; gf.innerHTML = `<div class="ask"><p class="q">Combien de cadeaux ?</p><p class="lead">Réponds sur ton téléphone.</p></div>`; }
    const s = st.d && st.d.nc ? -1 : st.ends && !st.paused && !["tirage", "kintro"].includes(st.ph) ? Math.ceil((st.ends - store.now()) / 1000) : -1;
    if (s !== lastS) { lastS = s; if (s > 0 && s <= 5) S.tick(); }
    if (st.ph === "tick" && !st.paused) { const e = (store.now() - st.d.t0) / 1000, gap = Math.max(170, 900 - e * 16); if (Date.now() - lastTick > gap) { lastTick = Date.now(); S.tick(); } }
    requestAnimationFrame(frame);
  }
  /* page de préparation, vue par le maître du jeu avant de lancer l'écran */
  let panel = false;
  function prep() {
    if (started) return render();
    const e = $("#prep"); if (!e) return; const y = $(".gal") ? $(".gal").scrollTop : 0, n = films.length;
    e.innerHTML = panel ? `<div class="panel"><header><h2>Photos du Zoom maudit</h2><button class="tvbtn" data-tv="panel">Fermer</button></header>
        <p>${hunt || (n ? n + (n > 1 ? " photos prêtes. " : " photo prête. ") + "Retire celles qui sont ratées avec la croix. Garde-en au moins 8." : "Aucune photo pour l'instant.")}</p>
        <div class="gal">${films.map((f) => `<figure><img src="${f.url}" alt=""><button data-tv="del" data-k="${esc(f.key)}" aria-label="Retirer ${esc(f.n)}">×</button><figcaption>${esc(f.n)}</figcaption></figure>`).join("")}</div>
        <footer><button class="tvlink" data-tv="web" ${busy ? "disabled" : ""}>Rechercher les photos manquantes</button><label class="tvlink" for="filmin">Ajouter mes propres photos</label><input id="filmin" type="file" accept="image/*" multiple>${n ? `<button class="tvlink" data-tv="clear">Tout retirer</button>` : ""}</footer></div>`
      : `<button class="chip" data-tv="panel">Photos du Zoom : ${busy ? "recherche…" : n ? n + " prêtes" : "aucune"}<span>Voir</span></button>`;
    if ($(".gal")) $(".gal").scrollTop = y;
  }
  /* neige et braises : écrans d'attente seulement */
  function snow() {
    const c = document.createElement("canvas"), x = c.getContext("2d"), P = []; c.id = "snow"; document.body.appendChild(c);
    const size = () => { c.width = innerWidth / 2; c.height = innerHeight / 2; }; size(); addEventListener("resize", size);
    for (let i = 0; i < 110; i++) P.push({ x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.6, v: 0.0006 + Math.random() * 0.0016, w: Math.random() * 6.3, e: i % 6 === 0 });
    let last = 0;
    (function f(now) {
      requestAnimationFrame(f); const on = ["boot", "lobby", "final", "cast"].includes(document.body.dataset.ph); c.hidden = !on; if (!on || now - last < 33) return; last = now;
      x.clearRect(0, 0, c.width, c.height);
      for (const p of P) {
        p.y += p.e ? -p.v * 0.8 : p.v; p.x += Math.sin(now / 1500 + p.w) * 0.0004; if (p.y > 1.02) p.y = -0.02; if (p.y < -0.02) p.y = 1.02;
        x.globalAlpha = p.e ? 0.35 + 0.4 * Math.sin(now / 300 + p.w) ** 2 : 0.25 + p.r * 0.25; x.fillStyle = p.e ? "#ff4a3a" : "#fff"; x.beginPath(); x.arc(p.x * c.width, p.y * c.height, p.r * (c.height / 460), 0, 6.3); x.fill();
      }
    })(0);
  }
  function boot() {
    document.body.className = "tv";
    $("#app").innerHTML = `<header id="top"></header><main id="main"></main><footer id="foot"></footer>`; $("#fx").innerHTML = "";
document.body.dataset.ph = "boot"; snow();
    $("#main").innerHTML = `<div class="boot"><div class="b-top"><h1>Noël Maudit</h1><p class="lead">${GAMES.length} épreuves, ${PERSONAS.length} invités et un Krampus qui a faim.</p><button class="tvbtn" id="tvgo">Lancer l'écran TV</button></div>
      <div class="fan">${["renne", "lutin", "mere", "reine", "veuve", "bonhomme", "sapin"].map((id, i) => `<img src="p-${id}.webp" alt="" style="--n:${i - 3};--a:${Math.abs(i - 3)}">`).join("")}</div></div><div id="prep"></div>`;
    prep(); loadFilms().then(() => { if (films.length < 8 && !mem.get("nophoto")) webFilms(); });            // photos du Zoom : la TV va les chercher toute seule
    $("#tvgo").onclick = () => {
      started = true; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
      if (!Q.get("nofull") && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
      stayAwake(); render();
      const w = setInterval(() => { if (!store.ready) return; clearInterval(w); Engine.start(); loadFilms(); render(); frame(); }, 100);
    };
    Engine.lost = () => { $("#fx").innerHTML = `<div class="splash stay"><h1>Un autre écran TV a pris la main</h1><p>Recharge cette page pour la reprendre.</p></div>`; };
    document.addEventListener("change", (e) => { if (e.target.id === "filmin") addFilms(e.target.files); });
    document.addEventListener("click", (e) => { const x = e.target.closest("[data-tv]"); if (!x) return; if (x.dataset.tv === "panel") { panel = !panel; prep(); } if (x.dataset.tv === "clear") { mem.set("nophoto", "1"); clearFilms(); } if (x.dataset.tv === "del") delFilm(x.dataset.k); if (x.dataset.tv === "web") { mem.set("nophoto", null); webFilms(); } });
  }
  return { boot, render };
})();
