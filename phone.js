/* TÉLÉPHONES — joueur et maître du jeu */
const cmd = (type, arg, from) => store.set("cmds/" + store.now().toString(36) + uid().slice(-4), { type, arg: arg == null ? "" : String(arg), from });
const vib = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

/* choix du thème en deux temps : décennie, puis style (joueur et maître du jeu) */
let decade = "";
function themePick(past) {
  const bt = (a, v, n, c) => `<button class="btn ${c || (past.includes(v) ? "ghost" : "alt")}" data-a="${a}" data-v="${v}">${esc(n)}</button>`;
  if (decade) return `<h2>${esc(MUSIC[decade].name)}</h2>${bt("theme", decade, "Tous les styles : 3 points", "big")}<p>Ou plus facile, un seul style : 1 point par bonne réponse.</p><div class="atts">${Object.keys(MUSIC[decade].styles).map((s) => bt("theme", decade + "-" + s, STYLES[s])).join("")}</div><button class="link" data-a="decade" data-v="">Retour</button>`;
  return `<h2>Une décennie : 3 points</h2><p>Ou 1 point si tu précises aussi le style.</p><div class="atts">${Object.keys(MUSIC).map((d) => bt("decade", d, MUSIC[d].name, "alt")).join("")}${bt("theme", "mix", EXTRA.mix.name)}</div>
    <h2>Un style : 2 points</h2><p>Toutes les décennies sont mélangées.</p><div class="atts">${Object.keys(STYLES).map((s) => bt("theme", "s-" + s, STYLES[s])).join("")}${Object.keys(EXTRA).filter((k) => k !== "mix").map((k) => bt("theme", k, EXTRA[k].name)).join("")}</div>`;
}

const Player = (() => {
  let pid = mem.get("pid") || "", sel = "", err = "", strokes = [], drawKey = "", pen = "#12060f", size = 7, sent = "", lastHold = "";
  const send = (st, v, more) => store.set("in/" + st.key + "/" + pid, Object.assign({ v, t: SV }, more));
  const mine = (st) => inputs(st.key)[pid];
  const wait = (t, s) => `<div class="wait"><h2>${t}</h2>${s ? `<p>${s}</p>` : ""}</div>`;
  const list = (items, on) => `<div class="choices">${items.map((x) => `<button data-a="pick" data-v="${esc(x.v)}" ${x.off ? "disabled" : ""} class="${on === x.v ? "on" : ""}">${x.h}</button>`).join("")}</div>`;
  const people = (st, on, self) => list((st.pl || []).filter((id) => players()[id] && (self || id !== pid)).map((id) => ({ v: id, h: pface(id) + `<b>${esc(pname(id))}</b>` })), on);
  const got = (st) => { const w = (st.d.won || {})[pid]; return w ? `<p class="won ${w < 0 ? "neg" : ""}">${plus(w)}</p><p class="cen">${w < 0 ? "Aïe." : "Bien joué."}</p>` : `<p class="won zero">0</p><p class="cen">Rien cette fois.</p>`; };

  function join() {
    return `<h1>Qui es-tu ?</h1><label for="nm">Ton prénom</label><input id="nm" maxlength="12" autocomplete="off" enterkeyhint="done"><h2>Tu es</h2>
      <div class="duo sex"><button data-a="sex" data-v="f" class="${sel === "f" ? "on" : ""}">Une fille</button><button data-a="sex" data-v="m" class="${sel === "m" ? "on" : ""}">Un garçon</button></div><p class="hint">Ton personnage sera tiré au sort à la TV.</p>
      ${err ? `<p class="err">${err}</p>` : ""}<button class="btn" data-a="join">Entrer dans le chalet</button><button class="link" data-a="home">Retour</button>`;
  }
  /* ----- défis du Krampus : tout se mesure sur le téléphone, le réseau ne compte pas ----- */
  let K = {}, C = {}, X = {}, T = {};                                     // C : suite tapée aux Couleurs maudites
  const kr = (v, msg) => { const st = DATA().st; if (K.sent || !st || st.key !== K.key || st.ph !== "kplay") return; K.sent = true; K.msg = msg; send(st, v); };
  const hop = () => { const d = $("#dinde"); if (d) { d.style.left = Math.random() * 78 + "%"; d.style.top = Math.random() * 84 + "%"; } K.jump = performance.now(); };
  const sec = (ms) => (ms / 1000).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " s";
  /* Pile à l'heure : 3, 2, 1, puis chrono visible 2 secondes, puis caché */
  setInterval(() => {                                           // le chiffre du coffre, en direct
    const b = $("#chpad"), st = DATA().st; if (!b || !st || st.ph !== "chest" || st.paused) return;
    const e = store.now() - st.d.t0 - 3000, shut = e >= st.d.shut, v = e < 0 ? String(Math.max(1, Math.ceil(-e / 1000))) : shut ? "CLAC !" : "JE PRENDS " + chest(e);
    if (b.textContent !== v) { b.textContent = v; b.className = "kpad coffre" + (e < 0 ? " attend" : shut ? " faute" : " go"); $("#chsub").textContent = e < 0 ? "Prépare-toi" : shut ? "Trop tard, le Krampus a tout gardé" : "Dans le coffre : " + chest(e); vib(shut ? 300 : 20); }
  }, 40);
  setInterval(() => {
    const st = DATA().st, b = $("#kpad"); if (!st || st.ph !== "stop" || st.paused || X.key !== st.key || !b) return;
    if (!X.go) { const e = store.now() - st.d.t0 - 3000; if (e < 0) { const v = String(Math.max(1, Math.ceil(-e / 1000))); if (b.textContent !== v) { b.textContent = v; vib(20); } return; } X.go = performance.now() - e; b.className = "kpad go"; vib(60); }
    const t = (performance.now() - X.go) / 1000, v = t < 2 ? t.toFixed(1).replace(".", ",") : "STOP"; if (b.textContent !== v) b.textContent = v;
  }, 30);
  setInterval(() => {
    const st = DATA().st; if (!st || st.ph !== "kplay" || st.paused || K.key !== st.key || K.sent) return;
    const now = store.now();
    if (st.d.a === "reflexe" && !K.go && now >= st.d.t0 + st.d.wait) { const e = $("#kpad"); if (e) { K.go = performance.now(); e.className = "kpad go"; e.textContent = "TAPE !"; } }
    const e = now - st.d.t0, b = $("#kpad");
    if (st.d.a === "dinde") {
      if (!K.t) { K.t = performance.now(); K.jump = 0; }
      if (performance.now() - K.jump > 1100) hop();
      if (now >= st.ends) { kr(1e6 - K.taps * 1000, K.taps + " sur 10"); render(); }
    }
    if (st.d.a === "dort" && b) {
      const [z, d] = napping(st.d.plan, e), dt = Math.min(200, e - (K.last || e)); K.last = e; K.p = K.p || 0;
      if (K.hold && z) K.p = Math.min(100, K.p + dt / 85);
      if (K.hold && !z && d > 380) { K.hold = false; K.p = Math.max(0, K.p - 25); K.oups = now; vib([150, 60, 150]); }
      const txt = K.oups && now - K.oups < 900 ? "Il t'a vu ! −25 %" : !z ? "IL REGARDE ! Lâche !" : K.hold ? "Vole, vole…" : "Garde le doigt appuyé", c = "kpad dort" + (z ? K.hold ? " go" : "" : " woke");
      if (b.textContent !== txt) b.textContent = txt; if (b.className !== c) b.className = c; const j = $("#kj"); if (j) j.style.width = K.p + "%";
      if (K.p >= 100) { kr(Math.round(e), "Tous les cadeaux volés"); render(); } else if (now >= st.ends) { kr(Math.round(1e6 - K.p * 1000), Math.round(K.p) + " % volés"); render(); }
    }
    if (st.d.a === "dit" && b) {
      const T = 1700, i = Math.floor((e - 900) / T); K.err = K.err || 0; K.sum = K.sum || 0;
      if (i >= 0 && i !== K.i) {
        if (K.i != null && st.d.plan[K.i] === "1" && !K.hit) K.err++;               // ordre du Krampus ignoré
        K.i = i; K.hit = false; K.at = performance.now();
        if (i >= st.d.plan.length) { kr(K.err * 1e5 + Math.min(99999, K.sum), K.err ? K.err + (K.err > 1 ? " erreurs" : " erreur") : "Sans faute"); return render(); }
        b.className = "kpad"; b.textContent = st.d.plan[i] === "1" ? "Krampus dit : TAPE !" : ["TAPE !", "La Mère Noël dit : TAPE !", "Allez, tape !", "Le Lutin dit : TAPE !", "Vite, TAPE !", "Le Père Noël dit : TAPE !"][(i + st.d.wait) % 6];
      }
    }
    if (moves(st.d.a)) {
      const t = $("#mot1"), z = $("#mov"), s = st.d.a === "secoue", live = Date.now() - MO.seen < 1200, say = (x, y, c) => { if (t && t.textContent !== x) t.textContent = x; if (z) { if (z.firstChild.textContent !== y) z.firstChild.textContent = y; const k = "kpad capt " + (c || ""); if (z.className !== k) z.className = k; } };
      const go0 = s ? 3000 : 4500;
      if (!live && e > 9000) { kr(1e9, "Ton téléphone bloque le capteur"); return render(); }
      if (e < go0) { MO.n = 0; MO.sum = 0; MO.c = 0; K.sh = 0; return say(s ? "Tiens-le bien fort" : "À plat sur le dos de la main, bras tendu", String(Math.ceil((go0 - e) / 1000))); }
      if (!live) return say("Le capteur ne répond pas", MO.need() ? "Appuie sur le bouton" : "…");
      if (s) { say("Secoue !", String(MO.n), "go"); if (e > go0 + 8000) { kr(-MO.n, MO.n + " secousses"); render(); } }
      else {
        const k = Math.min(1, (e - go0) / 19000), lim = 2.4 - 1.9 * k; K.sh = MO.dev > lim ? (K.sh || 0) + 1 : 0; say("Ne bouge plus", Math.ceil((go0 + 19000 - e) / 1000) + "", MO.dev > lim * 0.6 ? "" : "go");
        if (K.sh > 2) { vib([300, 100, 300]); kr(Math.round(1e6 - (e - go0)), "Tu as tremblé après " + sec(e - go0)); render(); }
        else if (e > go0 + 19000) { kr(Math.min(99999, Math.round((MO.sum / Math.max(1, MO.c)) * 10000)), "Une vraie statue !"); render(); }
      }
    }
    if (st.d.a === "taupe") {
      const i = Math.floor((e - 1500) / 720), up = i >= 0 && (e - 1500) % 720 < 640 && i * 2 < st.d.plan.length, id = up && K.hitI !== i ? i : -1;
      if (K.show !== id) { K.show = id; document.querySelectorAll(".trous button").forEach((x, n) => { const on = id >= 0 && +st.d.plan[id * 2] === n; x.textContent = on ? (st.d.plan[id * 2 + 1] === "1" ? "🎅" : "🧝") : ""; x.className = on ? "sorti" : ""; }); }
      if (i * 2 >= st.d.plan.length) { kr(-K.n || 0, "Score : " + K.n); render(); }
    }
    if (st.d.a === "jauge" && K.t) {                    // de plus en plus vite : pleine en 2,8 secondes
      const p = K.p = 100 * Math.pow((performance.now() - K.t) / 2800, 1.7), j = $("#tj"); if (j) j.style.height = Math.min(100, p) + "%";
      if (p > 100) { vib([200, 80, 200]); kr(9999, "Ça a débordé !"); render(); }
    }
    if (st.d.a === "martele" && now >= st.ends) { kr(-K.taps, K.taps + " coups"); render(); }
  }, 16);
  /* une réponse à écrire : Même longueur d'onde · Le Seul au monde */
  const mot = (st) => {
    if (st.ph === "tri") return wait("Le maître du jeu vérifie", "Les réponses arrivent à la TV.");
    if (st.ph !== "write") return got(st);
    const m = mine(st); if (m) return wait("Tu as écrit : " + esc(m.v), st.g === "onde" ? "Espérons que les autres aussi." : "Espérons que tu es le seul.") + `<button class="link" data-a="redo">Changer ma réponse</button>`;
    return `<p class="pq">${esc(st.d.deck[st.i][0].toUpperCase() + st.d.deck[st.i].slice(1))}</p><p class="cen">${st.g === "onde" ? "Écris la même chose que les autres." : "Écris ce que personne d'autre n'écrira."}</p><label for="mot">Ta réponse</label><input id="mot" maxlength="24" autocomplete="off" enterkeyhint="send">${err ? `<p class="err">${err}</p>` : ""}<button class="btn" data-a="mot">Envoyer</button>`;
  };
  /* capteurs de mouvement (La Statue, Secoue la boule). Sur iPhone, il faut une autorisation, donnée par un appui */
  const MO = {
    ok: false, seen: 0, g: null, dev: 0, low: true, hit: 0, n: 0, sum: 0, c: 0, need: () => !MO.ok && Date.now() - MO.seen > 1200 && !!(window.DeviceMotionEvent && DeviceMotionEvent.requestPermission),
    on(e) {
      const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; const first = Date.now() - MO.seen > 1200; MO.seen = Date.now(); if (first) setTimeout(render, 0); const v = [a.x, a.y, a.z];
      if (!MO.g) MO.g = v; const k = (DATA().st || {}).d && DATA().st.d.a === "secoue" ? 0.04 : 0.12; MO.g = MO.g.map((x, i) => x + (v[i] - x) * k); MO.dev = Math.hypot(...v.map((x, i) => x - MO.g[i]));
      MO.sum += MO.dev; MO.c++; if (MO.dev > 11 && MO.low && Date.now() - MO.hit > 90) { MO.low = false; MO.hit = Date.now(); MO.n++; } if (MO.dev < 7) MO.low = true;
    },
    listen() { if (!MO.l) { MO.l = true; window.addEventListener("devicemotion", MO.on); } },
    async ask() { try { MO.ok = (await DeviceMotionEvent.requestPermission()) === "granted"; } catch (e) {} MO.listen(); render(); },
    btn: () => (MO.need() ? `<button class="btn big" data-a="capteur">Autoriser le capteur de mouvement</button>` : ""),
  };
  const moves = (a) => a === "statue" || a === "secoue";
  const VIEW = {
    kr(st) {
      if (moves(st.d.a)) MO.listen();
      if (st.ph === "kintro") return wait("Le Krampus attaque", esc(attack(st).rule)) + (moves(st.d.a) ? MO.btn() : "");
      if (st.ph === "reveal") { const w = (st.d.mini || {})[pid], me = miniRank().find((x) => x.id === pid); return `<p class="won ${w ? "" : "zero"}">${w ? plus(w) : 0}</p><p class="cen">${me && me.n ? `Mini classement : tu es ${me.pos === 1 ? "en tête" : me.pos + "e"} avec ${me.n} point${me.n > 1 ? "s" : ""}.` : "Rien au mini classement pour l'instant."}</p>`; }
      if (K.key !== st.key) K = { key: st.key, taps: 0, sent: mine(st) !== undefined, msg: "" };
      if (K.sent) return wait(K.msg || "Terminé", "Les autres finissent…");
      const a = st.d.a;
      if (a === "reflexe") return `<button id="kpad" class="kpad" data-t="reflexe">Attends…</button>`;
      if (a === "martele") return `<button id="kpad" class="kpad go" data-t="martele">0</button>`;
      if (a === "pet") return `<h2>Qui a pété ?</h2>` + people(st, null);
      if (a === "ordre") return wait("Regarde la TV", "Et obéis vite : les premiers gagnent !");
      if (a === "dinde") return `<p class="cen" id="kn">Attrape la dinde : 0 sur 10</p><div class="pen"><button id="dinde" data-t="dinde" style="left:40%;top:40%">🦃</button></div>`;
      if (a === "dort") return `<div class="jauge"><i id="kj"></i></div><button id="kpad" class="kpad dort" data-t="dort">Garde le doigt appuyé</button>`;
      if (a === "dit") return `<button id="kpad" class="kpad" data-t="dit">Prêt…</button>`;
      if (a === "chrono") return `<button id="kpad" class="kpad go" data-t="chrono">Départ</button>`;
      if (moves(a)) return `<p class="pq cen" id="mot1">Prépare-toi</p><div class="kpad capt" id="mov"><span>…</span></div>` + MO.btn();
      if (a === "taupe") { K.n = K.n || 0; return `<p class="cen" id="ts">Score : 0</p><div class="trous">${Array.from({ length: 9 }, (_, i) => `<button data-t="trou" data-v="${i}"></button>`).join("")}</div>`; }
      if (a === "laby") {
        if (K.c == null) { K.c = 0; K.pen = 0; K.t = performance.now(); }
        const { w, h } = LAB, p = st.d.plan; let d = `M0 0H${w * 10}V${h * 10}H0Z`;
        for (let i = 0; i < w * h; i++) { const x = i % w, y = Math.floor(i / w); if (x < w - 1 && !(+p[i] & 1)) d += `M${x * 10 + 10} ${y * 10}v10`; if (y < h - 1 && !(+p[i] & 2)) d += `M${x * 10} ${y * 10 + 10}h10`; }
        return `<p class="cen" id="lt">Fais glisser le traîneau jusqu'au sapin</p><svg id="laby" class="laby" data-t="laby" viewBox="-1 -1 ${w * 10 + 2} ${h * 10 + 2}"><path d="${d}"/><text x="${w * 10 - 5}" y="${h * 10 - 1.8}">🎄</text><text id="luge" x="5" y="8.2">🛷</text></svg>`;
      }
      if (a === "piege") { if (K.i == null) { K.i = 0; K.pen = 0; K.t = performance.now(); } const w = st.d.plan.slice(K.i * 2, K.i * 2 + 2); return `<p class="cen">Touche la couleur de l'encre (${K.i + 1} sur 7)</p><p class="piege" style="color:${INKS[+w[1]][1]}">${INKS[+w[0]][0]}</p><div class="encres">${INKS.map((c, i) => `<button data-t="encre" data-v="${i}">${c[0]}</button>`).join("")}</div>`; }
      if (a === "suite") { if (K.n == null) { K.n = 1; K.pen = 0; K.t = performance.now(); } return `<p class="cen">Touche le ${K.n}</p><div class="grid nbs">${st.d.plan.split(",").map((n) => `<button data-t="nb" data-v="${n}" class="${+n < K.n ? "fait" : ""}">${n}</button>`).join("")}</div>`; }
      if (a === "pfc") { K.m = K.m || ""; return `<p class="pq">Ton coup numéro ${K.m.length + 1}</p><p class="coups">${K.m.split("").map((k) => PFC[+k]).join(" ") || "&nbsp;"}</p><div class="vfb encheres">${PFC.map((e, i) => `<button data-t="pfc" data-v="${i}"><span>${e}</span> ${PFCN[i]}</button>`).join("")}</div>`; }
      if (a === "jauge") return `<div class="tube"><i id="tj"></i></div><button id="kpad" class="kpad go court" data-t="jauge">Départ</button>`;
      if (a === "compte") return `<p class="pq">Combien de cadeaux passent à la TV ?</p><label for="num">Ton compte</label><input id="num" inputmode="numeric" maxlength="3" autocomplete="off" enterkeyhint="send">${err ? `<p class="err">${err}</p>` : ""}<button class="btn" data-a="kcount">Valider</button>`;
      if (K.odd == null) { K.odd = Math.floor(Math.random() * 42); K.pen = 0; K.t = performance.now(); }
      return `<p class="cen">Touche l'intrus</p><div class="grid">${Array.from({ length: 42 }, (_, i) => `<button data-t="cell" data-v="${i}">${st.d.pair[i === K.odd ? 1 : 0]}</button>`).join("")}</div>`;
    },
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
      if (st.ph === "buzz") return st.d.who === pid ? wait("À toi !", "Dis ce que c'est, à voix haute.") : wait(esc(pname(st.d.who)) + " a buzzé");
      return got(st);
    },
    bon(st) {
      const c = st.d.deck[st.i], m = mine(st);
      if (st.ph === "answer") return m ? wait("Réponse envoyée", `${c.u ? m.v.toLocaleString("fr-FR") : m.v} ${esc(c.u)}`) + `<button class="link" data-a="redo">Changer ma réponse</button>` : `<p class="pq">${esc(c.q)}</p><label for="num">Ton estimation${c.u ? " en " + esc(c.u) : ""}</label><input id="num" inputmode="decimal" maxlength="14" autocomplete="off" enterkeyhint="send">${err ? `<p class="err">${err}</p>` : ""}<button class="btn" data-a="num">Valider</button>`;
      return got(st);
    },
    blind(st) {
      if (st.ph === "theme") {
        if (st.d.chef !== pid) return wait(esc(pname(st.d.chef)) + " choisit le thème", "Tu peux essayer de l'influencer.");
        const past = String(st.d.past || "").split(",");
        return themePick(past);
      }
      if (st.ph === "load") return wait(esc(themeName(st.d.th)), "Tends l'oreille, ça commence.");
      if (st.d.chef !== pid) return wait(st.d.won ? "Bien joué " + esc(pname(st.d.chef)) : esc(pname(st.d.chef)) + " joue sans aide", st.ph === "reveal" ? "Ton tour viendra." : "Tu as reconnu ? Garde-le pour toi !");
      if (st.ph === "listen") return `<button class="buzzer" data-a="buzz" ${mine(st) ? "disabled" : ""}>BUZZ</button>`;
      if (st.ph === "buzz") return wait("À toi !", "Donne " + songWhat(st.d.s[st.d.j]) + ", à voix haute.");
      return got(st);
    },
    coul(st) {
      const on = alive(st).includes(pid);
      if (st.ph === "reveal") {
        if (String(st.d.fin || "").split(",").includes(pid)) return got(st);
        if (on) return wait("Réussi", "Une couleur de plus au prochain tour.");
        return String(st.d.lost || "").split(",").includes(pid) ? wait("Éliminé", st.d.fin ? "La manche est finie." : st.i + 1 < st.d.deck.length ? "Tu reviens à la prochaine manche." : "C'était la dernière manche.") : wait("Éliminé", "Regarde les autres souffrir.");
      }
      if (!on) return wait("Éliminé", "Regarde les autres souffrir.");
      if (st.ph === "show") return wait("Regarde la TV", "Retiens l'ordre des couleurs.");
      if (C.key !== st.key) C = { key: st.key, s: "" };
      const m = mine(st); if (m) return m.v === st.d.seq ? wait("Suite réussie", "On attend les autres.") : wait("Raté", "Ce n'était pas la bonne couleur.");
      return `<p class="cen" id="cprog">0 sur ${st.d.seq.length}</p><div class="pads">${PADS.map((p, i) => `<button class="c${i}" data-t="pad" data-v="${i}" aria-label="${["rouge", "vert", "bleu", "or"][i]}">${p}</button>`).join("")}</div>`;
    },
    pile(st) {
      if (st.ph !== "stop") return got(st);
      if (mine(st)) return wait("C'est noté", "Les temps s'affichent à la TV quand tout le monde a appuyé.");
      if (X.key !== st.key) X = { key: st.key, go: 0 };
      return `<p class="subj">Arrête-toi à ${String(st.d.deck[st.i]).replace(".", ",")} secondes</p><button id="kpad" class="kpad" data-t="pile">Prêt</button>`;
    },
    vf(st) {
      if (st.ph !== "vote") { const n = (st.d.serie || {})[pid] || 0; return got(st) + (n >= 2 ? `<p class="cen">${n} bonnes réponses d'affilée</p>` : ""); }
      const m = mine(st), k = (v, t) => `<button data-a="pick" data-v="${v}" class="${v === "1" ? "vrai" : "faux"} ${m ? (m.v === v ? "on" : "off") : ""}">${t}</button>`;
      return `<p class="pq">${esc(st.d.deck[st.i].q)}</p><div class="vfb">${k("1", "Vrai")}${k("0", "Faux")}</div>`;
    },
    pref(st) {
      if (st.ph !== "vote") return got(st);
      const m = mine(st), c = st.d.deck[st.i]; if (m) return wait("C'est noté", "Tu préfères : " + esc(c[m.v[0]]) + ".<br>Tu penses que la majorité a choisi : " + esc(c[m.v[1]]) + ".") + `<button class="link" data-a="redo">Changer mes réponses</button>`;
      const two = T.key === st.key && T.v, k = (n) => `<button data-a="pref" data-v="${n}" class="p${n}">${esc(c[n])}</button>`;
      return `<p class="pq">${two ? "Et la majorité, elle a choisi quoi ?" : "Toi, tu préfères…"}</p><div class="vfb duo2 ${two ? "deux" : ""}">${k(0)}${k(1)}</div>${two ? `<button class="link" data-a="unpref">Revenir à mon choix</button>` : ""}`;
    },
    coffre(st) {
      if (st.ph !== "chest") return got(st);
      const m = mine(st); if (m) return `<p class="won">${chest(m.v)}</p><p class="cen">Tu as pris ta part. Regarde les autres trembler.</p>`;
      return `<p class="subj" id="chsub">Prépare-toi</p><button id="chpad" class="kpad coffre" data-t="coffre">…</button>`;
    },
    onde: (st) => mot(st), seul: (st) => mot(st),
    enchere(st) {
      const d = st.d, me = d.who === pid, th = esc(d.deck[st.i]), nm = d.who ? esc(pname(d.who)) : "";
      if (st.ph === "bid") return me ? wait("Tu mènes avec " + d.top, "Croise les doigts pour qu'on te dépasse. Ou pas.") : `<p class="pq">Des ${th}, en 30 secondes</p><p class="cen">${d.who ? nm + " en promet " + d.top + "." : "Combien peux-tu en citer ?"}</p><div class="vfb encheres">${(d.top ? [1, 2, 4] : [3, 5, 8]).map((n) => `<button data-a="bid" data-v="${d.top + n}">${d.top + n}</button>`).join("")}</div>`;
      if (st.ph === "ready") return me ? wait("À toi de prouver", `Cite ${d.top} ${th} en 30 secondes, à voix haute.`) + `<button class="btn" data-a="ready">Je suis prêt, lance le chrono</button>` : wait(nm + " doit en citer " + d.top, "Écoute bien, et proteste si besoin.");
      if (st.ph === "prove") return `<p class="cen">${me ? "Cite des " + th : nm + " cite des " + th}</p><p class="won">${d.n}</p><p class="cen">sur ${d.top}</p>`;
      if (st.ph === "last") return wait("Temps écoulé", "Le maître du jeu tranche.");
      return got(st);
    },
    memoire(st) {
      if (st.ph === "arm" || st.ph === "show") return wait("Regarde la TV", "Retiens tout ce que tu peux.");
      if (st.ph !== "answer") return got(st);
      const q = st.d.qs[st.d.k], m = mine(st); return `<p class="pq">${esc(q.q)}</p>` + list(q.r.map((t, i) => ({ v: String(i), h: `<b>${esc(t)}</b>` })), m && m.v);
    },
    traitre(st) {
      const d = st.d, tr = d.tr === pid, m = mine(st), role = `<div class="secret"><p>Garde le doigt appuyé pour voir ton rôle</p><button class="peek" data-a="peek"><span class="hid">${tr ? "Tu es<br>le traître" : "Tu es<br>fidèle"}</span></button><p>${"Ne montre ton écran à personne."}</p></div>`;
      if (st.ph === "role") return role;
      if (st.ph === "mission") {
        if (!d.teams[d.k].split(",").includes(pid)) return wait("Tu n'es pas de cette mission", "Observe bien ceux qui partent.");
        if (m) return wait("C'est fait", "Garde un visage innocent.");
        /* deux boutons pour tout le monde : un voisin ne peut pas deviner le rôle en voyant l'écran de loin */
        return `<p class="pq">${esc(d.mis[d.k])}</p><p class="cen">${"Ton choix reste secret."}</p><div class="vfb encheres trait"><button data-a="pick" data-v="0">Aider</button><button data-a="pick" data-v="${tr ? "1" : "2"}">${tr ? "Saboter" : "Aider encore plus"}</button></div>`;
      }
      if (st.ph === "bilan") return wait(d.res[d.k] === "1" ? "Mission sabotée" : "Mission réussie", "Discutez : qui vous paraît louche ?");
      if (st.ph === "vote") return `<h2>Qui est le traître ?</h2>` + people(st, m && m.v);
      return got(st);
    },
    poker(st) {
      const m = mine(st), d = st.d; if (st.ph !== "bet") return got(st);
      const l = (st.pl || []).filter((id) => id !== pid && players()[id] && d.cards[id]).sort((a, b) => d.cards[b] - d.cards[a]);
      return `<p class="cen">Les cartes des autres. La tienne, tu ne la vois pas.</p><div class="mains">${l.map((id) => `<div><span class="carte">${d.cards[id]}</span><small>${esc(pname(id))}</small></div>`).join("")}</div>` + (m ? `<p class="pq cen">${m.v ? "Tu mises " + m.v : "Tu te couches"}</p><button class="link" data-a="redo">Changer d'avis</button>` : `<div class="mises"><button data-a="bet" data-v="1">1</button><button data-a="bet" data-v="2">2</button><button data-a="bet" data-v="3">3</button><button data-a="bet" data-v="0" class="fold">Me coucher</button></div>`);
    },
    cadeaux(st) {
      const d = st.d, g = GIFTS[(d.g || {})[pid]]; if (st.ph === "reveal" || !g) return g ? `<p class="gros">${g[0]}</p><p class="pq cen">${g[1]}</p>` + got(st) : got(st);
      const see = `<div class="secret petit"><button class="peek" data-a="peek"><span class="hid">${g[0]} ${g[1]}<br>${plus(d.g[pid])} point${Math.abs(d.g[pid]) > 1 ? "s" : ""}</span></button><p>Garde le doigt appuyé pour voir ton cadeau</p></div>`;
      if (st.ph === "voir") return see;
      return see + (d.who === pid ? `<button class="btn big" data-a="troc" data-v="">Je garde</button><h2>Ou j'échange avec</h2>` + `<div class="choices">${(d.ord || []).filter((id) => id !== pid && players()[id]).map((id) => `<button data-a="troc" data-v="${id}">${pface(id)}<b>${esc(pname(id))}</b></button>`).join("")}</div>` : `<p class="cen">C'est à ${esc(pname(d.who))} de choisir.</p>`);
    },
    buzzer(st) {
      const out = (st.d.out || "").split(",").includes(pid);
      if (st.ph === "libre") return out ? wait("Bloqué", "Tu pourras rejouer à la prochaine question.") : `<button class="buzzer" data-a="buzz" ${mine(st) ? "disabled" : ""}>BUZZ</button>`;
      if (st.ph === "buzz") return st.d.who === pid ? wait("À toi !", "Dis ta réponse à voix haute.") : wait(esc(pname(st.d.who)) + " a buzzé", out ? "Tu pourras rejouer à la prochaine question." : "Reste prêt, ça peut être à toi.");
      return got(st);
    },
    suis(st) {
      const out = (st.d.out || "").split(",").includes(pid);
      if (st.ph === "indice") return out ? wait("Bloqué", "Tu pourras rejouer au prochain personnage.") : `<p class="cen">${5 - st.d.k} point${st.d.k < 4 ? "s" : ""} si tu trouves maintenant</p><button class="buzzer" data-a="buzz" ${mine(st) ? "disabled" : ""}>BUZZ</button>`;
      if (st.ph === "buzz") return st.d.who === pid ? wait("À toi !", "Dis ta réponse à voix haute.") : wait(esc(pname(st.d.who)) + " a buzzé");
      return got(st);
    },
    plus(st) {
      const d = st.d, on = alive(st).includes(pid); if (st.ph === "answer" && !on) return wait("Éliminé", "Tu reviens à la prochaine manche.");
      if (st.ph !== "answer") return on || (d.votes || {})[pid] ? got(st) + `<p class="cen">${d.fin ? (d.fin.split(",").includes(pid) ? "Tu as survécu jusqu'au bout." : "La manche est finie.") : on ? "Tu es toujours debout." : "Tu es éliminé."}</p>` : wait("Éliminé", "Tu reviens à la prochaine manche.");
      const q = d.qs[d.k], m = mine(st), k = (v, t, n) => `<button data-a="pick" data-v="${v}" class="p${n} ${m ? (m.v === v ? "on" : "off") : ""}">${esc(t)}</button>`;
      return `<p class="pq">${esc(q[0])}</p><div class="vfb duo2">${k("a", q[1], 0)}${k("b", q[3], 1)}</div>`;
    },
    mise(st) {
      const m = mine(st), d = st.d, b = bank(pid), low = (totals()[pid] || 0) < 5;
      if (st.ph === "bet") {
        if (m) return wait("Tu mises " + m.v, m.v ? "Garde ton calme. La question arrive." : "Tu joues la sécurité.") + `<button class="link" data-a="redo">Changer ma mise</button>`;
        const l = [...new Set([0, Math.round(b / 4), Math.round(b / 2), Math.round(b * 0.75), b])];
        return `<p class="pq">Thème : ${esc(d.t)}</p><p class="cen">${low ? "Le Krampus te prête jusqu'à 5 points." : "Tu as " + b + " points."} Combien tu mises ?</p><div class="choices bets">${l.map((n) => `<button data-a="bet" data-v="${n}"><b>${n === b ? "TOUT : " + n : n ? n : "Rien"}</b><small>${n === 0 ? "aucun risque" : n === b ? "tapis" : ""}</small></button>`).join("")}</div>`;
      }
      if (st.ph === "answer") return `<p class="pq">${esc(d.q)}</p><p class="cen">Ta mise : ${(d.bets || {})[pid] || 0}</p>` + list(d.r.map((t, i) => ({ v: String(i), h: `<b>${esc(t)}</b>` })), m && m.v);
      return got(st);
    },
    bruit: (st) => VIEW.mime(st),
    mime(st) {
      const me = st.d.who === pid;
      if (st.ph === "ready") return me ? wait("C'est à toi", "Va devant la TV avec ton téléphone.") + `<button class="btn" data-a="ready">Je suis prêt, lance le chrono</button>` : wait("Au tour de " + esc(pname(st.d.who)), "Prépare-toi à crier.");
      if (st.ph === "act") return me ? `<p class="cen">${st.g === "bruit" ? "Fais le bruit, sans parler ni mimer" : "Mime sans un son"}</p><p class="word">${esc(st.d.words[st.d.k])}</p><button class="btn alt" data-a="pass">Passer ce mot</button>` : wait("Crie ta réponse !", "Le maître du jeu note qui trouve en premier.");
      return got(st);
    },
    bombe(st) {
      const me = st.d.who === pid;
      if (st.ph === "arm") return wait(me ? "La bûche commence chez toi" : "La bûche commence chez " + esc(pname(st.d.who)), me ? "Prépare ton doigt." : "Tiens-toi prêt, elle va vite arriver.");
      if (st.ph === "tick") return me ? `<div class="hold"><button class="buzzer give" data-a="give">TIENS !</button></div>` : wait(esc(pname(st.d.who)) + " tient la bûche", "Ça peut être toi dans une seconde.");
      return got(st);
    },
  };
  function view() {
    const st = DATA().st || { ph: "lobby", d: {} };
    if (st.paused) return wait("Pause", "Le maître du jeu reprend dans un instant.");
    if (st.ph === "lobby") return `<div class="me">${pface(pid)}<h2>${esc(pname(pid))}</h2>${persona(players()[pid].persona) ? `<p class="pnom">${esc(persona(players()[pid].persona).name)}</p>` : ""}</div>` + wait("Tu es dans le chalet", persona(players()[pid].persona) ? "Regarde la TV : la prochaine épreuve arrive." : "Ton personnage va être tiré au sort à la TV.");
    if (st.g === "tir") { const p = persona(players()[pid].persona); return p ? `<div class="mycard"><p>Tu es</p><img src="p-${p.id}.webp" alt=""><h2>${esc(p.name)}</h2><p>${esc(p.tag)}</p></div>` : wait("Le sort va décider", "Regarde la TV."); }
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
    sex(v) { sel = v; },
    join() {
      const n = $("#nm").value.trim(); if (!n) return (err = "Il manque ton prénom."); if (!sel) return (err = "Choisis fille ou garçon.");
      if (!pid) { pid = "p" + uid(); mem.set("pid", pid); } err = ""; stayAwake(); store.set("players/" + pid, { name: n, g: sel, joined: SV });
    },
    kcount(_, st) { const n = parseInt($("#num").value, 10); if (isNaN(n)) return (err = "Tape un nombre."); err = ""; kr(n, "Tu as compté " + n); },
    pick(v, st) { vib(15); if (st.g === "kr") return kr(v, "Accusation enregistrée"); send(st, ["faux", "dessin"].includes(st.g) ? +v : v); },
    lie(_, st) { const t = $("#ans").value.trim(), a = norm(st.d.deck[st.i].a), n = norm(t); if (!t) return (err = "Écris quelque chose."); if (n && (n === a || (a.length > 4 && n.includes(a)))) return (err = "Trop proche de la vérité ! Invente autre chose."); err = ""; send(st, t); },
    num(_, st) { let x = $("#num").value.replace(/[\s\u202f\u00a0]/g, ""); if (/^\d{1,3}(\.\d{3})+$/.test(x)) x = x.replace(/\./g, ""); const n = Number(x.replace(",", ".")); /* « 8,3 », « 8.3 » et « 40.075 » acceptés */ if ($("#num").value.trim() === "" || !isFinite(n)) return (err = "Tape un nombre."); err = ""; send(st, n); },
    redo(_, st) { store.set("in/" + st.key + "/" + pid, null); },
    pref(v, st) { if (st.ph !== "vote" || mine(st)) return; vib(15); if (T.key === st.key && T.v) { send(st, T.v + v); T = {}; } else T = { key: st.key, v }; }, unpref() { T = {}; },
    mot(_, st) { const t = $("#mot").value.trim(); if (!t) return (err = "Écris quelque chose."); if (st.ph !== "write") return; err = ""; send(st, t); }, bid(v) { vib(30); cmd("bid", v, pid); },
    troc(v) { vib(40); cmd("troc", v, pid); }, capteur() { MO.ask(); },
    bet(v, st) { if (st.ph === "bet") { vib(+v === bank(pid) ? [60, 60, 200] : 20); send(st, +v); } },
    buzz(_, st) { vib(80); send(st, 1); }, ready() { cmd("ready", "", pid); }, decade(v) { decade = v; }, theme(v) { vib(30); decade = ""; cmd("theme", v, pid); }, pass() { cmd("pass", "", pid); }, give() { vib(40); cmd("give", "", pid); },
    pen(v) { pen = v; }, size() { size = size > 10 ? 7 : 20; }, undo() { strokes.pop(); redraw(); save(false); }, drawn() { if (!strokes.length) return; clearTimeout(saveT); save(true); }, peek() {},
  };
  /* touches rapides : au contact du doigt, sans attendre le clic */
  document.addEventListener("pointerdown", (e) => {
    const el = e.target.closest("[data-t]"), st = DATA().st;
    if (el && el.dataset.t === "pile") {
      e.preventDefault(); if (!st || st.ph !== "stop" || st.paused || X.key !== st.key || !X.go || mine(st)) return;
      vib(80); send(st, Math.round(performance.now() - X.go)); render(); return;
    }
    if (el && el.dataset.t === "coffre") {
      e.preventDefault(); if (!st || st.ph !== "chest" || st.paused || mine(st)) return;
      const t = Math.round(store.now() - st.d.t0 - 3000); if (t < 0 || t >= st.d.shut) return; vib(80); send(st, t); render(); return;
    }
    if (el && el.dataset.t === "pad") {
      e.preventDefault(); if (!st || st.ph !== "repeat" || st.paused || C.key !== st.key || mine(st)) return;
      C.s += el.dataset.v; vib(15); el.classList.add("lit"); setTimeout(() => el.classList.remove("lit"), 160); const p = $("#cprog"); if (p) p.textContent = C.s.length + " sur " + st.d.seq.length;
      const bad = !st.d.seq.startsWith(C.s); if (bad) vib([120, 60, 120]); if (bad || C.s.length === st.d.seq.length) { send(st, C.s); render(); }
      return;
    }
    if (!el || !st || st.ph !== "kplay" || st.paused || K.sent) return; e.preventDefault();
    const t = el.dataset.t;
    if (t === "reflexe") { if (K.go) { const ms = Math.round(performance.now() - K.go); kr(ms, sec(ms)); } else { vib(300); kr(9999, "Trop tôt !"); } }
    if (t === "martele") { if (store.now() < st.ends) { el.textContent = ++K.taps; vib(8); } return; }
    if (t === "dinde") { K.taps++; vib(20); const n = $("#kn"); if (n) n.textContent = `Attrape la dinde : ${K.taps} sur 10`; if (K.taps >= 10) { const ms = Math.round(performance.now() - K.t); kr(ms, "Attrapée en " + sec(ms)); } else { hop(); return; } }
    if (t === "dort") { K.hold = true; return; }
    if (t === "dit") { if (K.i == null || K.hit) return; K.hit = true; if (st.d.plan[K.i] === "1") { K.sum += Math.round(performance.now() - K.at); el.className = "kpad go"; el.textContent = "Oui !"; } else { K.err++; el.className = "kpad faute"; el.textContent = "RATÉ ! Il n'a rien dit."; vib(250); } return; }
    if (t === "chrono") { if (!K.t) { K.t = performance.now(); el.textContent = "Stop"; el.className = "kpad"; vib(30); return; } if (performance.now() - K.t < 400) return; const ms = performance.now() - K.t; kr(Math.round(Math.abs(ms - 10000)), "Tu as tenu " + sec(ms)); }
    if (t === "trou") { const i = K.show; if (i == null || i < 0 || +st.d.plan[i * 2] !== +el.dataset.v) return; const bad = st.d.plan[i * 2 + 1] === "1"; K.hitI = i; K.n += bad ? -2 : 1; vib(bad ? 250 : 20); const s = $("#ts"); if (s) s.textContent = bad ? "Pas le Père Noël ! Score : " + K.n : "Score : " + K.n; return; }
    if (t === "laby") { const [c, p] = labAt(e); if (c !== K.c) return; K.drag = p; return; }
    if (t === "encre") { if (el.dataset.v === st.d.plan[K.i * 2 + 1]) { vib(15); if (++K.i >= 7) { const ms = Math.round(performance.now() - K.t + K.pen); kr(ms, "Terminé en " + sec(ms)); } } else { K.pen += 2000; vib(200); el.classList.add("bad"); setTimeout(() => el.classList.remove("bad"), 250); return; } }
    if (t === "nb") { if (+el.dataset.v === K.n) { vib(12); if (++K.n > 12) { const ms = Math.round(performance.now() - K.t + K.pen); kr(ms, "Terminé en " + sec(ms)); } } else if (+el.dataset.v > K.n) { K.pen += 1000; vib(200); el.classList.add("bad"); setTimeout(() => el.classList.remove("bad"), 250); return; } }
    if (t === "pfc") { vib(30); K.m = (K.m || "") + el.dataset.v; if (K.m.length === 3) kr(K.m, K.m.split("").map((k) => PFC[+k]).join(" ")); }
    if (t === "jauge") { if (!K.t) { K.t = performance.now(); el.textContent = "STOP"; el.className = "kpad court"; vib(30); return; } if (performance.now() - K.t < 300) return; const p = 100 * Math.pow((performance.now() - K.t) / 2800, 1.7); p > 100 ? kr(9999, "Ça a débordé !") : kr(Math.round((100 - p) * 10), "Rempli à " + p.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " %"); }
    if (t === "cell") { if (+el.dataset.v === K.odd) { const ms = Math.round(performance.now() - K.t + K.pen); kr(ms, "Trouvé en " + sec(ms)); } else if (!el.classList.contains("bad")) { K.pen += 2000; el.classList.add("bad"); vib(120); } }
    render();
  });
  /* labyrinthe : case sous le doigt, puis déplacement de case en case */
  const labAt = (e) => { const r = $("#laby").getBoundingClientRect(), z = Math.min(r.width / (LAB.w * 10 + 2), r.height / (LAB.h * 10 + 2)), x = (e.clientX - r.left - (r.width - (LAB.w * 10 + 2) * z) / 2) / z - 1, y = (e.clientY - r.top - (r.height - (LAB.h * 10 + 2) * z) / 2) / z - 1; return [labCell(x, y), [x, y]]; };
  const labCell = (x, y) => (x < 0 || y < 0 || x >= LAB.w * 10 || y >= LAB.h * 10 ? -1 : Math.floor(y / 10) * LAB.w + Math.floor(x / 10));
  document.addEventListener("pointermove", (e) => {
    const st = DATA().st; if (!K.drag || K.sent || !st || st.ph !== "kplay" || st.paused || !$("#laby")) return; e.preventDefault();
    const [, p] = labAt(e), o = K.drag, n = Math.max(1, Math.ceil(Math.hypot(p[0] - o[0], p[1] - o[1]) / 2)), pl = st.d.plan, w = LAB.w;
    for (let i = 1; i <= n; i++) {
      const c = labCell(o[0] + ((p[0] - o[0]) * i) / n, o[1] + ((p[1] - o[1]) * i) / n), a = K.c; if (c === a) continue;
      const open = c < 0 ? false : (c === a + 1 && a % w < w - 1 && +pl[a] & 1) || (c === a - 1 && a % w > 0 && +pl[c] & 1) || (c === a + w && +pl[a] & 2) || (c === a - w && +pl[c] & 2);
      if (!open) { K.drag = null; K.pen += 1000; vib(200); $("#lt").textContent = "Aïe, un mur ! Repose le doigt sur le traîneau"; break; }
      K.c = c; $("#lt").textContent = "Continue…"; if (c === w * LAB.h - 1) { const ms = Math.round(performance.now() - K.t + K.pen); K.drag = null; kr(ms, "Arrivé en " + sec(ms)); return render(); }
    }
    const l = $("#luge"); if (l) { l.setAttribute("x", (K.c % w) * 10 + 5); l.setAttribute("y", Math.floor(K.c / w) * 10 + 8.2); }
    if (K.drag) K.drag = p;
  }, { passive: false });
  for (const ev of ["pointerup", "pointercancel"]) document.addEventListener(ev, () => { K.hold = false; K.drag = null; });
  return { render, act: (a, v) => { if (A[a]) { A[a](v, DATA().st || {}); render(); } } };
})();

const MJ = (() => {
  let sayMsg = "", sayT = null, ok = mem.get("mj") === "1", tab = "jeu", err = "", sure = "", sureT = null;
  const b = (a, v, t, c) => `<button class="btn ${c || ""}" data-a="${a}" data-v="${esc(v || "")}">${t}</button>`;
  const conf = (a, v, t, c) => b(sure === a + v ? a : "sure", sure === a + v ? v : a + v, sure === a + v ? "Appuie encore pour confirmer" : t, c || "ghost");
  let jn = null, jnKey = "";                                      // tri des réponses : première réponse à regrouper
  const LABEL = { libre: "Personne ne trouve, question suivante", role: "Commencer les missions", mission: "Voir le résultat", bilan: "Continuer", voir: "Commencer les échanges", tour: "Garder le cadeau, au suivant", indice: "Indice suivant", tri: "C'est bon, afficher à la TV", bid: "Adjugé !", prove: "Arrêter le chrono", intro: "Lancer l'épreuve", write: "Fin des mensonges", draw: "Fin des dessins", choose: "Voir la vérité", guess: "Voir la réponse", vote: "Voir le résultat", answer: "Voir la réponse", talk: "Passer au vote", scores: "Retour au menu", ready: "Lancer le chrono", act: "Terminer ce tour", zoom: "Donner la réponse", arm: "Allumer la mèche", stop: "Voir les temps", bet: "Fermer les paris", chest: "Fermer le coffre", theme: "Finir le blind test", load: "Relancer la recherche", listen: "Donner la réponse", show: "Passer aux réponses", repeat: "Fin des réponses", kintro: "Lancer tout de suite", kplay: "Terminer le défi", tirage: "Passer au suivant", cast: "Retour au menu", tick: "Faire exploser" };
  const info = (t, s) => `<div class="info"><small>${t}</small><b>${s}</b></div>`;
  const judge = () => `<div class="duo">${b("judge", "1", "Bonne réponse", "good")}${b("judge", "0", "Raté", "bad")}</div>`;
  function control(st) {
    const g = game(st.g), d = st.d || {}; let h = "";
    if (st.ph === "scores") return `<div class="rhead"><h1>${esc(g.name)}</h1></div><p>Terminé. Le classement est à la TV.</p>` + (st.g === "mise" ? b("final", "", "Afficher le classement final", "big") : "") + b("next", "", LABEL.scores, st.g === "mise" ? "alt" : "big") + b("krampus", "", "Lâcher le Krampus", "alt");
    if (st.g === "faux" && d.deck) h += info("La vérité", esc(d.deck[st.i].a));
    if (st.g === "dessin" && d.who && st.ph !== "scores") h += info("Le vrai sujet", esc(d.sub[d.who]));
    if (st.g === "bon" && d.deck) h += info("La réponse", (d.deck[st.i].u ? fmt(d.deck[st.i].a) : d.deck[st.i].a) + " " + esc(d.deck[st.i].u));
    if (st.g === "pile" && d.deck && st.ph !== "scores" && st.i < d.deck.length) h += info("Temps à viser", String(d.deck[st.i]).replace(".", ",") + " secondes");
    if (st.g === "mise" && d.r && st.ph !== "scores") h += info("La question", esc(d.q)) + info("La réponse", esc(d.r[+d.good]));
    if (st.ph === "write" && ["onde", "seul"].includes(st.g)) h += info("Thème", esc(d.deck[st.i]));
    if (st.ph === "tri") {
      const l = d.grp || []; if (jnKey !== st.key) { jnKey = st.key; jn = null; } if (jn !== null && !l[jn]) jn = null;
      h += info("Thème", esc(d.deck[st.i])) + `<p>${jn !== null ? "Avec quelle réponse regrouper « " + esc(l[jn].t) + " » ?" : l.length ? "Refuse les mauvaises réponses. Regroupe celles qui veulent dire la même chose." : "Personne n'a répondu."}</p>`
        + l.map((g, i) => `<div class="tri ${g.no ? "non" : ""} ${jn === i ? "sel" : ""}"><b>${esc(g.t)}</b><small>${g.by.split(",").map((x) => esc(pname(x))).join(", ")}</small><div>${jn === null ? `<button data-a="tri" data-v="no|${i}">${g.no ? "Accepter" : "Refuser"}</button>${l.length > 1 ? `<button data-a="tjoin" data-v="${i}">Regrouper</button>` : ""}` : `<button data-a="tjoin" data-v="${i}">${jn === i ? "Annuler" : "Avec celle-ci"}</button>`}</div></div>`).join("") + (l.length ? b("tri", "zero", "Tout remettre comme au départ", "link") : "");
    }
    if (st.g === "enchere" && d.deck && st.ph !== "scores") h += info("Thème", "Des " + esc(d.deck[st.i])) + (d.who ? info(["bid"].includes(st.ph) ? "Meilleure offre" : "Pari", esc(pname(d.who)) + " : " + d.top) : "") + (["prove", "last"].includes(st.ph) ? `<p class="won petit">${d.n} <small>sur ${d.top}</small></p>${b("compte", "1", "+1, réponse valable", "good compte")}${d.n ? b("compte", "-1", "Retirer 1", "alt") : ""}` : "") + (st.ph === "last" ? `<p>Temps écoulé. Tu tranches :</p><div class="duo">${b("judge", "1", "Pari tenu", "good")}${b("judge", "0", "Pari raté", "bad")}</div>` : "");
    if (st.g === "traitre" && d.tr && st.ph !== "scores") h += info("Le traître", esc(pname(d.tr))) + (st.ph === "bilan" ? `<p>Laisse-les discuter, puis continue.</p>` : "");
    if (st.g === "poker" && st.ph === "bet" && d.cards) h += info("Les cartes", Object.keys(d.cards).filter((id) => players()[id]).map((id) => esc(pname(id)) + " " + d.cards[id]).join(", "));
    if (st.g === "cadeaux" && d.g && st.ph !== "scores") h += info("Les cadeaux", Object.keys(d.g).filter((id) => players()[id]).map((id) => esc(pname(id)) + " " + GIFTS[d.g[id]][0]).join(", ")) + (st.ph === "tour" ? `<p>C'est à ${esc(pname(d.who))} de choisir.</p>` : "");
    if (st.g === "buzzer" && ["libre", "buzz"].includes(st.ph)) h += `<p>${st.ph === "libre" ? "Pose ta question " + (st.i + 1) + " à voix haute." : esc(pname(d.who)) + " a buzzé."}</p>` + (st.ph === "buzz" ? judge() : "") + `<h2>La question vaut</h2><div class="vals">${[0, 1, 2, 3, 5].map((n) => `<button data-a="valeur" data-v="${n}" class="${d.val === n ? "on" : ""}">${n}</button>`).join("")}</div>`;
    if (st.g === "suis" && d.deck && st.ph !== "scores") h += info("La réponse", esc(d.deck[st.i].n)) + (st.ph === "buzz" ? `<p>${esc(pname(d.who))} a buzzé, pour ${5 - d.k} point${d.k < 4 ? "s" : ""}.</p>` + judge() : "");
    if (st.g === "plus" && d.qs && st.ph === "answer") h += info("La réponse", esc(d.qs[d.k][plusGood(d.qs[d.k]) === "a" ? 1 : 3]));
    if (st.g === "memoire" && d.k != null && st.ph === "answer") h += info("La réponse", esc(d.qs[d.k].r[+d.qs[d.k].good]));
    if (st.g === "vf" && d.deck && st.ph !== "scores") h += info("La réponse", d.deck[st.i].v ? "Vrai" : "Faux") + `<p>${esc(d.deck[st.i].x)}</p>`;
    if (st.g === "blind" && st.ph === "theme") { const past = String(d.past || "").split(","); const seen = String(DATA().btq || "").split(","), rest = st.pl.filter((id) => players()[id] && !seen.includes(id) && id !== d.chef); h += (d.tour ? `<p class="ok1">Tout le monde est passé. Tu peux finir, ou repartir pour un tour.</p>` : "") + info("Au tour de", esc(pname(d.chef))) + (rest.length ? `<p>Il reste ensuite : ${rest.map((id) => esc(pname(id))).join(", ")}.</p>` : "<p>Dernier passage du tour.</p>") + b("autre", "", "Passer à un autre joueur", "alt") + `<h2>Choisir à sa place</h2>` + themePick(past); }
    if (st.g === "blind" && st.ph === "load") h += `<p>La TV cherche les extraits du thème « ${esc(themeName(d.th))} ». Quelques secondes…</p>`;
    if (st.g === "blind" && d.s && st.ph !== "scores") {
      const s = d.s[d.j]; h += info(esc(themeName(d.th)) + ", morceau " + (d.j + 1) + " sur " + d.s.length, esc(s.w || s.a)) + `<p>${esc(s.w ? s.t + ", " + s.a : s.t)}. Il faut trouver ${songWhat(s)}.</p>`;
      if (!s.u && st.ph !== "reveal") h += `<p class="err">Extrait introuvable. Lance ce morceau toi-même :</p><a class="btn alt lien" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(s.a + " " + s.t)}">Le chercher sur YouTube</a>`;
      if (st.ph === "buzz") h += `<p>${esc(pname(d.who))} a buzzé.</p><div class="duo">${b("judge", "1", "Trouvé : " + themePts(d.th) + " pt" + (themePts(d.th) > 1 ? "s" : ""), "good")}${b("judge", "0", "Raté", "bad")}</div>`;
      if (st.ph === "listen" && s.u) h += b("replay", "", "Reprendre l'extrait au début", "alt");
    }
    if (st.g === "coul" && d.seq && st.ph !== "scores") h += info("La suite", d.seq.split("").map((c) => `<i class="mini c${c}">${PADS[c]}</i>`).join(""));
    if (st.g === "impo" && d.deck && st.ph !== "scores") h += info("Mot secret", esc(d.deck[st.i])) + info("Imposteur", esc(pname(d.imp))) + (st.ph === "last" ? `<p>${esc(pname(d.imp))} a-t-il ou elle deviné le mot ?</p>` + judge() : "");
    if (st.g === "zoom") h += st.ph === "intro" ? (DATA().films ? info("Images prêtes sur la TV", DATA().films) : `<p class="err">Aucune photo. Sur la TV, clique sur « Chercher les photos », attends un peu, puis lance l'épreuve.</p>`) : d.deck && st.ph !== "scores" ? info("L'objet", esc(d.deck[st.i])) + (st.ph === "buzz" ? `<p>${esc(pname(d.who))} a buzzé.</p>` + judge() : "") : "";
    if (["mime", "bruit"].includes(st.g) && st.ph === "act") h += info(esc(pname(d.who)) + (st.g === "bruit" ? " doit faire" : " mime"), esc(d.words[d.k])) + `<p>Qui a trouvé ?</p><div class="choices">${st.pl.filter((id) => players()[id] && id !== d.who).map((id) => `<button data-a="found" data-v="${id}">${pface(id)}<b>${esc(pname(id))}</b></button>`).join("")}</div>` + b("pass", "", "Passer ce mot", "alt");
    if (st.g === "bombe" && st.ph === "tick") h += info("La bûche est chez", esc(pname(d.who)));
    if (st.g === "kr") { const a = attack(st); h += info("Défi du Krampus", esc(a.name)) + `<p>${esc(a.rule)}</p>` + (a.id === "compte" && st.ph === "kplay" ? info("Nombre de cadeaux", d.n) : "") + (a.id === "ordre" && st.ph === "kplay" ? info("L'ordre", esc(d.o)) + `<p>${d.l1 ? esc(pname(d.l1)) + " est premier : +" + KRAMPUS.win[0] + ". Qui était le deuxième ?" : "Qui a obéi en premier ?"}</p><div class="choices">${st.pl.filter((id) => players()[id] && id !== d.l1).map((id) => `<button data-a="rapide" data-v="${id}">${pface(id)}<b>${esc(pname(id))}</b></button>`).join("")}</div>` : ""); }
    const ask = ASK.includes(st.ph);
    if (ask && d.a !== "ordre") { const box = inputs(st.key), l = (st.pl || []).filter((id) => players()[id] && !(st.ph === "guess" && id === d.who) && !((st.ph === "repeat" || st.g === "plus") && !alive(st).includes(id)) && !(st.ph === "mission" && !d.teams[d.k].split(",").includes(id)) && !(box[id] && (st.ph !== "draw" || box[id].ok))); h += `<p>${l.length ? "On attend " + l.map((id) => esc(pname(id))).join(", ") + "." : "Tout le monde a répondu."}</p>`; }
    const need = ["last", "buzz"].includes(st.ph);
    return `<div class="rhead"><h1>${esc(g.name)}</h1>${clock(st)}</div>${h}${need ? "" : b("next", "", d.a === "ordre" && st.ph === "kplay" ? (d.l1 ? "Personne d'autre" : "Annuler, personne ne gagne") : (st.g === "memoire" && st.ph === "arm" ? "Montrer la scène" : ["onde", "seul"].includes(st.g) && st.ph === "write" ? "Fin des réponses" : st.g === "buzzer" && st.ph === "reveal" ? "Question suivante" : LABEL[st.ph]) || "Suite", "big")}
      ${st.ends || st.ph === "tick" ? b("pause", "", st.paused ? "Reprendre" : "Pause", "alt") : ""}${st.ph === "scores" ? "" : conf("stop", "", st.g === "kr" ? "Renvoyer le Krampus" : "Arrêter " + (st.g === "tir" ? "le tirage" : "cette épreuve"))}`;
  }
  const board = () => ranking().map((r) => `<div class="prow">${pface(r.id)}<b>${r.pos}. ${esc(pname(r.id))}</b><button data-a="adj" data-v="${r.id}|-1" aria-label="retirer 1 point">−</button><strong>${r.n}</strong><button data-a="adj" data-v="${r.id}|1" aria-label="ajouter 1 point">+</button></div>`).join("") || `<p>Personne n'est encore entré.</p>`;
  const tvOk = () => DATA().hb && store.now() - DATA().hb < 20000;
  function view() {
    const st = DATA().st || { ph: "lobby" }, n = pids().length;
    const tv = tvOk() ? "" : `<p class="err alerte">La TV ne répond pas, tes boutons n'auront aucun effet. Sur la Legion, ouvre la page du jeu et clique sur « Lancer l'écran TV ».</p>`;
    if (tab === "jeu") {
      if (st.g) return tv + control(st);
      return `<h1>${st.ph === "final" ? "Classement final à la TV" : "Choisis une épreuve"}</h1>${tv}<p>${n} joueur${n > 1 ? "s" : ""} dans le chalet.</p>${pids().some((id) => !persona(players()[id].persona)) ? b("draw", "", "Tirer les personnages au sort", "big") : n ? b("krampus", "", "Lâcher le Krampus", "alt") : ""}<div class="menu">${GAMES.map((g) => `<button data-a="open" data-v="${g.id}" ${n ? "" : "disabled"} class="${(DATA().played || {})[g.id] ? "done" : ""}"><img src="${g.icon}.webp" alt=""><span><b>${esc(g.name)}</b><small>${g.time}${(DATA().played || {})[g.id] ? ", déjà joué" : ""}</small></span></button>`).join("")}</div>${st.ph === "final" ? b("lobby", "", "Revenir au menu sur la TV", "alt") : conf("final", "", "Afficher le classement final")}`;
    }
    if (tab === "joueurs") return `${tv}<h1>Joueurs</h1>${board()}${miniRank().some((x) => x.n > 0) ? `<h2>Mini classement du Krampus</h2><p>${miniRank().filter((x) => x.n > 0).map((x) => x.pos + ". " + esc(pname(x.id)) + ", " + x.n).join("<br>")}</p>` : ""}${n ? conf("draw", "all", "Refaire tout le tirage au sort") : ""}<h2>Retirer un joueur</h2><p>Utile si quelqu'un s'est inscrit deux fois.</p>${pids().map((id) => conf("kick", id, "Retirer " + esc(pname(id)))).join("")}`;
    return `${tv}<h1>Pouvoirs</h1>${(DATA().st || {}).g && DATA().st.ph !== "scores" ? `<p>Une épreuve est en cours. Le Krampus sera disponible dès qu'elle sera finie.</p>` : `${b("krampus", "", "Lâcher le Krampus", "big")}<p>Un défi éclair tiré au sort. Il alimente un mini classement à part : le score général ne bouge pas.</p><h2>Choisir le défi</h2><div class="atts">${ATTACKS.map((a) => b("krampus", a.id, esc(a.name), "ghost")).join("")}</div>`}<label for="say">Message en grand sur la TV</label><input id="say" maxlength="140" autocomplete="off">${sayMsg ? `<p class="${sayMsg[0] === "É" ? "err" : "ok1"}">${sayMsg}</p>` : ""}${b("say", "", "Afficher à la TV", "alt")}<h2>Remise à zéro</h2><p>Efface les points et l'historique des épreuves. Les joueurs restent inscrits.</p>${conf("reset", "", "Remettre les scores à zéro")}${conf("wipe", "", "Tout effacer, joueurs compris")}<h2>Changer d'écran</h2><p>Pour que cet appareil devienne la TV ou un joueur.</p><button class="link" data-a="home">Revenir à la page d'accueil</button>`;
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
    tab(v) { tab = v; }, decade(v) { decade = v; }, theme(v) { decade = ""; cmd("theme", v, "mj"); }, sure(v) { sure = v; clearTimeout(sureT); sureT = setTimeout(() => { sure = ""; render(); }, 3500); },
    adj(v) { const [id, n] = v.split("|"); store.set("pts/adj" + uid() + "/" + id, +n); }, kick(v) { store.set("players/" + v, null); },
    say() { const i = $("#say"); if (i.value.trim()) { cmd("say", i.value.trim(), "mj"); i.value = ""; sayMsg = "Envoyé à la TV."; } else sayMsg = "Écris d'abord ton message dans la case."; clearTimeout(sayT); sayT = setTimeout(() => { sayMsg = ""; render(); }, 4000); },
    tjoin(v) { if (jn === null) jn = +v; else { if (jn !== +v) cmd("tri", "join|" + jn + "|" + v, "mj"); jn = null; } },
    wipe() { cmd("reset", "", "mj"); store.set("players", null); },
  };
  for (const t of ["open", "next", "stop", "pause", "final", "lobby", "krampus", "rapide", "draw", "autre", "replay", "reset", "judge", "found", "pass", "tri", "compte", "valeur"]) A[t] = pass(t);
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
  document.addEventListener("keydown", (e) => { if (e.key !== "Enter" || e.target.tagName !== "INPUT") return; const t = { ans: "lie", mot: "mot", num: (DATA().st || {}).g === "kr" ? "kcount" : "num", pin: "pin", say: "say" }[e.target.id]; e.target.blur(); if (t) (role === "mj" ? MJ : Player).act(t); });
  document.addEventListener("contextmenu", (e) => { if (e.target.closest(".peek,canvas,.buzzer,.kpad,.grid,.pads")) e.preventDefault(); });
  store.onChange = render; store.start(); setInterval(() => { if (role === "mj") render(); }, 4000); syncClock().then(render); setInterval(syncClock, 300000);
  if (role === "tv") TV.boot(); else { shell(); render(); }
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
