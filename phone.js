/* TÉLÉPHONES — joueur et maître du jeu */
const cmd = (type, arg, from) => store.set("cmds/" + store.now().toString(36) + uid().slice(-4), { type, arg: arg == null ? "" : String(arg), from });
const vib = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

const Player = (() => {
  let pid = mem.get("pid") || "", sel = "", err = "", strokes = [], drawKey = "", pen = "#12060f", size = 7, sent = "", lastHold = "";
  const send = (st, v, more) => store.set("in/" + st.key + "/" + pid, Object.assign({ v, t: SV }, more));
  const mine = (st) => inputs(st.key)[pid];
  const wait = (t, s) => `<div class="wait"><h2>${t}</h2>${s ? `<p>${s}</p>` : ""}</div>`;
  const list = (items, on) => `<div class="choices">${items.map((x) => `<button data-a="pick" data-v="${esc(x.v)}" ${x.off ? "disabled" : ""} class="${on === x.v ? "on" : ""}">${x.h}</button>`).join("")}</div>`;
  const people = (st, on, self) => list((st.pl || []).filter((id) => players()[id] && (self || id !== pid)).map((id) => ({ v: id, h: pface(id) + `<b>${esc(pname(id))}</b>` })), on);
  const got = (st) => { const w = (st.d.won || {})[pid]; return w ? `<p class="won ${w < 0 ? "neg" : ""}">${plus(w)}</p><p class="cen">${w < 0 ? "Aïe." : "Bien joué."}</p>` : `<p class="won zero">0</p><p class="cen">Rien cette fois.</p>`; };

  function join() {
    const taken = {}; for (const id in players()) taken[players()[id].persona] = id;
    return `<h1>Qui es-tu ?</h1><label for="nm">Ton prénom</label><input id="nm" maxlength="12" autocomplete="off" enterkeyhint="done"><h2>Choisis ton personnage</h2>
      <div class="cast">${PERSONAS.map((p) => `<button data-a="persona" data-v="${p.id}" ${taken[p.id] && taken[p.id] !== pid ? "disabled" : ""} class="${sel === p.id ? "on" : ""}"><i class="pic">${p.art ? `<img src="p-${p.id}.webp" alt="">` : `<span class="emo">${p.emoji}</span>`}</i><b>${esc(p.name)}</b><small>${taken[p.id] && taken[p.id] !== pid ? "Pris par " + esc(pname(taken[p.id])) : esc(p.tag)}</small></button>`).join("")}</div>
      ${err ? `<p class="err">${err}</p>` : ""}<button class="btn" data-a="join">Entrer dans le chalet</button><button class="link" data-a="home">Retour</button>`;
  }
  const VIEW = {
    faux(st) {
      const c = st.d.deck[st.i], m = mine(st);
      if (st.ph === "write") return m ? wait("Mensonge envoyé", `« ${esc(m.v)} »`) + `<button class="link" data-a="redo">Changer ma réponse</button>` : `<p class="pq">${esc(c.q)}</p><label for="ans">Ton mensonge, pour remplacer le trou</label><input id="ans" maxlength="60" autocomplete="off" enterkeyhint="send">${err ? `<p class="err">${err}</p>` : ""}<button class="btn" data-a="lie">Envoyer</button>`;
      if (st.ph === "choose") return `<h2>Quelle est la vraie ?</h2>` + list(st.d.opts.map((o, i) => ({ v: String(i), off: o.by.includes(pid), h: `<b>${esc(o.t)}</b>${o.by.includes(pid) ? "<small>Ton mensonge</small>" : ""}` })), m ? String(m.v) : null);
      return got(st);
    },
    dessin(st) {
      if (st.ph === "draw") {
        const s = st.d.sub[pid]; if (!s) return wait("Regarde la TV");
        if ((mine(st) || {}).ok) return wait("Chef-d'œuvre envoyé", "Prépare-toi à le défendre.");
        return `<p class="subj">${esc(s)}</p><canvas id="cv" width="800" height="800"></canvas><div class="pens">${["#12060f", "#c4122b", "#1f7a3a", "#2456b8", "#b9770e"].map((c) => `<button data-a="pen" data-v="${c}" style="--c:${c}" class="${pen === c ? "on" : ""}" aria-label="couleur"></button>`).join("")}<button data-a="size" class="sz ${size > 10 ? "on" : ""}">Gros</button><button data-a="undo" class="sz">Annuler</button></div><button class="btn" data-a="drawn">J'ai fini</button>`;
      }
      if (st.ph === "guess") { if (st.d.who === pid) return wait("C'est ton œuvre à la TV", "Garde un visage neutre."); const m = mine(st); return `<h2>Que voit-on ?</h2>` + list(st.d.opts.map((o, i) => ({ v: String(i), h: `<b>${esc(o)}</b>` })), m ? String(m.v) : null); }
      return got(st);
    },
    qui(st) { const m = mine(st); return st.ph === "vote" ? `<p class="pq">${esc(st.d.deck[st.i])}</p>` + people(st, m && m.v, true) : got(st); },
    impo(st) {
      const imp = st.d.imp === pid, m = mine(st);
      if (st.ph === "talk") return `<div class="secret"><p>Garde le doigt appuyé pour voir ton rôle</p><button class="peek" data-a="peek"><span class="hid">${imp ? "Tu es<br>l'imposteur" : esc(st.d.deck[st.i])}</span></button><p>${"Un seul mot d'indice, à voix haute, quand vient ton tour."}</p></div>`;
      if (st.ph === "vote") return `<h2>Qui est l'imposteur ?</h2>` + people(st, m && m.v);
      if (st.ph === "last") return imp ? wait("Devine le mot", "Dis-le à voix haute : tu n'as qu'un essai.") : wait("Chut", "L'imposteur tente de deviner le mot.");
      return got(st);
    },
    zoom(st) {
      const out = (st.d.out || "").split(",").includes(pid);
      if (st.ph === "zoom") return out ? wait("Bloqué", "Tu pourras rejouer à la prochaine image.") : `<button class="buzzer" data-a="buzz" ${mine(st) ? "disabled" : ""}>BUZZ</button>`;
      if (st.ph === "buzz") return st.d.who === pid ? wait("À toi !", "Donne le titre à voix haute.") : wait(esc(pname(st.d.who)) + " a buzzé");
      return got(st);
    },
    bon(st) {
      const c = st.d.deck[st.i], m = mine(st);
      if (st.ph === "answer") return m ? wait("Réponse envoyée", `${c.u ? m.v.toLocaleString("fr-FR") : m.v} ${esc(c.u)}`) + `<button class="link" data-a="redo">Changer ma réponse</button>` : `<p class="pq">${esc(c.q)}</p><label for="num">Ton estimation${c.u ? " en " + esc(c.u) : ""}</label><input id="num" inputmode="numeric" maxlength="10" autocomplete="off" enterkeyhint="send">${err ? `<p class="err">${err}</p>` : ""}<button class="btn" data-a="num">Valider</button>`;
      return got(st);
    },
    mime(st) {
      const me = st.d.who === pid;
      if (st.ph === "ready") return me ? wait("C'est à toi", "Va devant la TV avec ton téléphone.") + `<button class="btn" data-a="ready">Je suis prêt, lance le chrono</button>` : wait("Au tour de " + esc(pname(st.d.who)), "Prépare-toi à crier.");
      if (st.ph === "act") return me ? `<p class="cen">Mime sans un son</p><p class="word">${esc(st.d.words[st.d.k])}</p><button class="btn alt" data-a="pass">Passer ce mot</button>` : wait("Crie ta réponse !", "Le maître du jeu note qui trouve en premier.");
      return got(st);
    },
    bombe(st) {
      const me = st.d.who === pid, th = esc(st.d.deck[st.i]);
      if (st.ph === "arm") return wait("Cite " + th, me ? "La bûche commence chez toi. Prépare une réponse." : "Trouve des réponses d'avance.");
      if (st.ph === "tick") return me ? `<div class="hold"><p>Cite ${th}</p><button class="buzzer give" data-a="give">J'ai répondu<br>TIENS !</button></div>` : wait(esc(pname(st.d.who)) + " tient la bûche", "Ça peut être toi dans une seconde.");
      return got(st);
    },
  };
  function view() {
    const st = DATA().st || { ph: "lobby", d: {} };
    if (st.paused) return wait("Pause", "Le maître du jeu reprend dans un instant.");
    if (st.ph === "lobby") return `<div class="me">${pface(pid)}<h2>${esc(pname(pid))}</h2><p class="pnom">${esc(persona(players()[pid].persona).name)}</p></div>` + wait("Tu es dans le chalet", "Regarde la TV : la prochaine épreuve arrive.");
    if (st.ph === "intro") return wait(esc(game(st.g).name), "Les règles sont à la TV.");
    if (st.ph === "scores" || st.ph === "final") { const r = ranking().find((x) => x.id === pid); return `<div class="me">${pface(pid)}</div><p class="won">${r.n}</p><p class="cen">${r.pos === 1 ? "Tu es en tête" : "Tu es " + r.pos + "e"}${st.ph === "final" ? " au classement final." : " au classement."}</p>`; }
    if (!(st.pl || []).includes(pid)) return wait("Épreuve en cours", "Tu joueras à la suivante.");
    return VIEW[st.g] ? VIEW[st.g](st) : "";
  }
  function render() {
    if (!store.ready) { paint("#top", ""); return paint("#main", wait("Connexion au chalet…", store.denied ? "Accès refusé par Firebase." : "")); }
    if (!pid || !players()[pid]) { paint("#top", ""); return paint("#main", join()); }
    const st = DATA().st || {};
    paint("#top", `<span class="who">${pface(pid)}<b>${esc(pname(pid))}</b></span>${st.g && !["intro", "scores"].includes(st.ph) ? clock(st) : ""}<b class="pts">${totals()[pid]}</b>${store.online ? "" : `<i class="offl">Hors ligne</i>`}`);
    if (st.ph === "draw" && drawKey !== st.key) { drawKey = st.key; strokes = []; const m = mine(st); if (m) try { strokes = JSON.parse(m.v); } catch (e) {} }
    if (sent !== st.key) { sent = st.key; err = ""; }
    if (paint("#main", view()) && $("#cv")) canvas(st);
    const h = st.ph === "tick" && st.d.who === pid ? "b" + st.d.since : ""; if (h && h !== lastHold) vib([200, 80, 200]); lastHold = h;
  }
  /* ----- dessin au doigt : traits [couleur, épaisseur, x, y, x, y…] sur 400 × 400 ----- */
  let saveT = null;
  const save = (ok) => { const st = DATA().st; if (st && st.key === drawKey) store.set("in/" + drawKey + "/" + pid, Object.assign({ v: JSON.stringify(strokes), t: SV }, ok ? { ok: true } : {})); };
  function redraw() {
    const c = $("#cv"); if (!c) return; const x = c.getContext("2d"); x.setTransform(2, 0, 0, 2, 0, 0); x.fillStyle = "#efe3cf"; x.fillRect(0, 0, 400, 400); x.lineCap = x.lineJoin = "round";
    for (const s of strokes) { x.strokeStyle = s[0]; x.lineWidth = s[1]; x.beginPath(); x.moveTo(s[2], s[3]); if (s.length === 4) x.lineTo(s[2] + 0.1, s[3]); for (let i = 4; i < s.length; i += 2) x.lineTo(s[i], s[i + 1]); x.stroke(); }
  }
  function canvas() {
    const c = $("#cv"); let cur = null; redraw();
    const pos = (e) => { const r = c.getBoundingClientRect(), q = (v) => Math.max(0, Math.min(400, Math.round(v * 400))); return [q((e.clientX - r.left) / r.width), q((e.clientY - r.top) / r.height)]; };
    c.onpointerdown = (e) => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) {} cur = [pen, size].concat(pos(e)); strokes.push(cur); redraw(); };
    c.onpointermove = (e) => { if (!cur) return; const p = pos(e), n = cur.length; if (Math.abs(p[0] - cur[n - 2]) + Math.abs(p[1] - cur[n - 1]) < 4) return; cur.push(p[0], p[1]); redraw(); };
    c.onpointerup = c.onpointercancel = () => { if (!cur) return; cur = null; clearTimeout(saveT); saveT = setTimeout(() => save(false), 500); };
  }
  const A = {
    persona(v) { sel = v; },
    join() {
      const n = $("#nm").value.trim(); if (!n) return (err = "Il manque ton prénom."); if (!sel) return (err = "Choisis un personnage.");
      const o = Object.keys(players()).find((id) => id !== pid && players()[id].persona === sel); if (o) return (err = "Ce personnage vient d'être pris.");
      if (!pid) { pid = "p" + uid(); mem.set("pid", pid); } err = ""; stayAwake(); store.set("players/" + pid, { name: n, persona: sel, joined: SV });
    },
    pick(v, st) { vib(15); send(st, ["faux", "dessin"].includes(st.g) ? +v : v); },
    lie(_, st) { const t = $("#ans").value.trim(), a = norm(st.d.deck[st.i].a), n = norm(t); if (!t) return (err = "Écris quelque chose."); if (n && (n === a || (a.length > 4 && n.includes(a)))) return (err = "Trop proche de la vérité ! Invente autre chose."); err = ""; send(st, t); },
    num(_, st) { const n = Number($("#num").value.replace(/[\s\u202f.]/g, "").replace(",", ".")); if ($("#num").value.trim() === "" || !isFinite(n)) return (err = "Tape un nombre."); err = ""; send(st, n); },
    redo(_, st) { store.set("in/" + st.key + "/" + pid, null); },
    buzz(_, st) { vib(80); send(st, 1); }, ready() { cmd("ready", "", pid); }, pass() { cmd("pass", "", pid); }, give() { vib(40); cmd("give", "", pid); },
    pen(v) { pen = v; }, size() { size = size > 10 ? 7 : 20; }, undo() { strokes.pop(); redraw(); save(false); }, drawn() { if (!strokes.length) return; clearTimeout(saveT); save(true); }, peek() {},
  };
  return { render, act: (a, v) => { if (A[a]) { A[a](v, DATA().st || {}); render(); } } };
})();

const MJ = (() => {
  let ok = mem.get("mj") === "1", tab = "jeu", err = "", sure = "", sureT = null;
  const b = (a, v, t, c) => `<button class="btn ${c || ""}" data-a="${a}" data-v="${esc(v || "")}">${t}</button>`;
  const conf = (a, v, t, c) => b(sure === a + v ? a : "sure", sure === a + v ? v : a + v, sure === a + v ? "Appuie encore pour confirmer" : t, c || "ghost");
  const LABEL = { intro: "Lancer l'épreuve", write: "Fin des mensonges", draw: "Fin des dessins", choose: "Voir la vérité", guess: "Voir la réponse", vote: "Voir le résultat", answer: "Voir la réponse", talk: "Passer au vote", scores: "Retour au menu", ready: "Lancer le chrono", act: "Terminer ce tour", zoom: "Donner la réponse", arm: "Allumer la mèche", tick: "Faire exploser" };
  const info = (t, s) => `<div class="info"><small>${t}</small><b>${s}</b></div>`;
  const judge = () => `<div class="duo">${b("judge", "1", "Bonne réponse", "good")}${b("judge", "0", "Raté", "bad")}</div>`;
  function control(st) {
    const g = game(st.g), d = st.d || {}; let h = "";
    if (st.ph === "scores") return `<div class="rhead"><h1>${esc(g.name)}</h1></div><p>Terminé. Le classement est à la TV.</p>` + b("next", "", LABEL.scores, "big");
    if (st.g === "faux" && d.deck) h += info("La vérité", esc(d.deck[st.i].a));
    if (st.g === "dessin" && d.who && st.ph !== "scores") h += info("Le vrai sujet", esc(d.sub[d.who]));
    if (st.g === "bon" && d.deck) h += info("La réponse", (d.deck[st.i].u ? fmt(d.deck[st.i].a) : d.deck[st.i].a) + " " + esc(d.deck[st.i].u));
    if (st.g === "impo" && d.deck && st.ph !== "scores") h += info("Mot secret", esc(d.deck[st.i])) + info("Imposteur", esc(pname(d.imp))) + (st.ph === "last" ? `<p>${esc(pname(d.imp))} a-t-il ou elle deviné le mot ?</p>` + judge() : "");
    if (st.g === "zoom") h += st.ph === "intro" ? (DATA().films ? info("Images prêtes sur la TV", DATA().films) : `<p class="err">Aucune image. Sur la TV, appuie sur « Choisir les images du Zoom », puis lance l'épreuve.</p>`) : d.deck && st.ph !== "scores" ? info("Le titre", esc(d.deck[st.i])) + (st.ph === "buzz" ? `<p>${esc(pname(d.who))} a buzzé.</p>` + judge() : "") : "";
    if (st.g === "mime" && st.ph === "act") h += info(esc(pname(d.who)) + " mime", esc(d.words[d.k])) + `<p>Qui a trouvé ?</p><div class="choices">${st.pl.filter((id) => players()[id] && id !== d.who).map((id) => `<button data-a="found" data-v="${id}">${pface(id)}<b>${esc(pname(id))}</b></button>`).join("")}</div>` + b("pass", "", "Passer ce mot", "alt");
    if (st.g === "bombe" && st.ph === "tick") h += info("La bûche est chez", esc(pname(d.who))) + (d.prev ? b("back", "", `Refuser la réponse de ${esc(pname(d.prev))}`, "alt") : "");
    const ask = ["write", "draw", "choose", "guess", "vote", "answer"].includes(st.ph);
    if (ask) { const box = inputs(st.key), l = (st.pl || []).filter((id) => players()[id] && !(st.ph === "guess" && id === d.who) && !(box[id] && (st.ph !== "draw" || box[id].ok))); h += `<p>${l.length ? "On attend " + l.map((id) => esc(pname(id))).join(", ") + "." : "Tout le monde a répondu."}</p>`; }
    const need = ["last", "buzz"].includes(st.ph);
    return `<div class="rhead"><h1>${esc(g.name)}</h1>${clock(st)}</div>${h}${need ? "" : b("next", "", LABEL[st.ph] || "Suite", "big")}
      ${st.ends || st.ph === "tick" ? b("pause", "", st.paused ? "Reprendre" : "Pause", "alt") : ""}${st.ph === "scores" ? "" : conf("stop", "", "Arrêter cette épreuve")}`;
  }
  const board = () => ranking().map((r) => `<div class="prow">${pface(r.id)}<b>${r.pos}. ${esc(pname(r.id))}</b><button data-a="adj" data-v="${r.id}|-1" aria-label="retirer 1 point">−</button><strong>${r.n}</strong><button data-a="adj" data-v="${r.id}|1" aria-label="ajouter 1 point">+</button></div>`).join("") || `<p>Personne n'est encore entré.</p>`;
  function view() {
    const st = DATA().st || { ph: "lobby" }, n = pids().length;
    const tv = DATA().engine ? "" : `<p class="err">Ouvre d'abord l'écran TV : c'est lui qui fait tourner les épreuves.</p>`;
    if (tab === "jeu") {
      if (st.g) return tv + control(st);
      return `<h1>${st.ph === "final" ? "Classement final à la TV" : "Choisis une épreuve"}</h1>${tv}<p>${n} joueur${n > 1 ? "s" : ""} dans le chalet.</p><div class="menu">${GAMES.map((g) => `<button data-a="open" data-v="${g.id}" ${n ? "" : "disabled"} class="${(DATA().played || {})[g.id] ? "done" : ""}"><img src="${g.icon}.webp" alt=""><span><b>${esc(g.name)}</b><small>${g.time}${(DATA().played || {})[g.id] ? ", déjà joué" : ""}</small></span></button>`).join("")}</div>${st.ph === "final" ? b("lobby", "", "Revenir au menu sur la TV", "alt") : conf("final", "", "Afficher le classement final")}`;
    }
    if (tab === "joueurs") return `<h1>Joueurs</h1>${board()}<h2>Retirer un joueur</h2><p>Utile si quelqu'un s'est inscrit deux fois.</p>${pids().map((id) => conf("kick", id, "Retirer " + esc(pname(id)))).join("")}`;
    return `<h1>Pouvoirs</h1>${b("grinch", "", "Le Krampus vole 2 points au premier")}<label for="say">Message en grand sur la TV</label><input id="say" maxlength="140" autocomplete="off">${b("say", "", "Afficher à la TV", "alt")}<h2>Remise à zéro</h2><p>Efface les points et l'historique des épreuves. Les joueurs restent inscrits.</p>${conf("reset", "", "Remettre les scores à zéro")}${conf("wipe", "", "Tout effacer, joueurs compris")}`;
  }
  function render() {
    if (!ok) { paint("#top", ""); return paint("#main", `<img class="mjpic" src="p-mj.webp" alt=""><h1>Maître du jeu</h1><label for="pin">Code secret</label><input id="pin" inputmode="numeric" maxlength="8" autocomplete="off">${err ? `<p class="err">${err}</p>` : ""}<button class="btn" data-a="pin">Entrer</button><button class="link" data-a="home">Retour</button>`); }
    if (!store.ready) return paint("#main", `<div class="wait"><h2>Connexion au chalet…</h2>${store.denied ? "<p>Accès refusé par Firebase.</p>" : ""}</div>`);
    paint("#top", `<span class="who"><i class="face"><img src="a-mj.webp" alt=""></i><b>Maître du jeu</b></span>${store.online ? "" : `<i class="offl">Hors ligne</i>`}<nav>${[["jeu", "Épreuve"], ["joueurs", "Joueurs"], ["pouvoirs", "Pouvoirs"]].map(([k, t]) => `<button data-a="tab" data-v="${k}" class="${tab === k ? "on" : ""}">${t}</button>`).join("")}</nav>`);
    paint("#main", view());
  }
  const pass = (t) => (v) => cmd(t, v, "mj");
  const A = {
    pin() { if ($("#pin").value.trim() === CONFIG.pin) { ok = true; mem.set("mj", "1"); stayAwake(); } else err = "Mauvais code."; },
    tab(v) { tab = v; }, sure(v) { sure = v; clearTimeout(sureT); sureT = setTimeout(() => { sure = ""; render(); }, 3500); },
    adj(v) { const [id, n] = v.split("|"); store.set("pts/adj" + uid() + "/" + id, +n); }, kick(v) { store.set("players/" + v, null); },
    say() { const i = $("#say"); if (i.value.trim()) { cmd("say", i.value.trim(), "mj"); i.value = ""; } },
    wipe() { cmd("reset", "", "mj"); store.set("players", null); },
  };
  for (const t of ["open", "next", "stop", "pause", "final", "lobby", "grinch", "reset", "judge", "found", "pass", "back"]) A[t] = pass(t);
  return { render, act: (a, v) => { if (A[a]) { if (a !== "sure") sure = ""; A[a](v); vib(10); render(); } } };
})();

/* ---------- démarrage ---------- */
(() => {
  let role = Q.has("tv") ? "tv" : mem.get("role") || "";
  const shell = () => { document.body.className = "phone"; $("#app").innerHTML = `<header id="top"></header><main id="main"></main>`; delete last["#top"]; delete last["#main"]; };
  const home = () => paint("#main", `<div class="home"><img src="mj.webp" alt=""><h1>Noël Maudit</h1><button class="btn big" data-a="role" data-v="player">Je suis un invité</button><button class="btn alt" data-a="role" data-v="mj">Je suis le maître du jeu</button><button class="link" data-a="role" data-v="tv">Cet écran est la TV</button></div>`);
  const render = () => (role === "tv" ? TV.render() : role === "player" ? Player.render() : role === "mj" ? MJ.render() : home());
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-a]"); if (!el || el.disabled) return; const a = el.dataset.a, v = el.dataset.v;
    if (a === "role") { role = v; if (v === "tv") return TV.boot(); mem.set("role", v); return render(); }
    if (a === "home") { role = ""; mem.set("role", null); return render(); }
    role === "player" ? Player.act(a, v) : role === "mj" && MJ.act(a, v);
  });
  document.addEventListener("keydown", (e) => { if (e.key !== "Enter" || e.target.tagName !== "INPUT") return; const t = { ans: "lie", num: "num", pin: "pin", say: "say" }[e.target.id]; e.target.blur(); if (t) (role === "mj" ? MJ : Player).act(t); });
  document.addEventListener("contextmenu", (e) => { if (e.target.closest(".peek,canvas,.buzzer")) e.preventDefault(); });
  store.onChange = render; store.start(); syncClock().then(render); setInterval(syncClock, 300000);
  if (role === "tv") TV.boot(); else { shell(); render(); }
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
