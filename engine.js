/* ============================================================
   LE MOTEUR — tourne UNIQUEMENT sur l'écran TV.
   st = { g: jeu, run, ph: phase, i: tour, ends, key, pl: [joueurs], d: {données} }
   Les téléphones écrivent dans in/{key}/{joueur} = { v, t } et cmds/{id}.
   ============================================================ */
const Engine = (() => {
  const me = "tv" + uid();
  let cur = null, active = false, films = [];
  const seen = new Set();
  const here = (st) => (st.pl || []).filter((id) => players()[id]);
  const val = (st, id) => { const x = inputs(st.key)[id]; return x ? x.v : undefined; };

  function put(st) { cur = st; store.set("st", st); }
  function go(ph, secs, d, more) {
    const n = Object.assign({}, cur, { ph, ends: secs ? Math.round(store.now() + secs * 1000) : 0, paused: 0, d: Object.assign({}, cur.d, d) }, more);
    n.key = n.run + "_" + n.i + "_" + ph + (n.d.k != null ? "_" + n.d.k : "");
    put(n);
  }
  function award(map, suffix) {
    const o = {}; for (const id in map) if (map[id]) o[id] = map[id];
    if (Object.keys(o).length) store.set("pts/" + cur.run + "_" + cur.i + "_" + (suffix || cur.ph), o);
    return o;
  }
  /* tire n éléments jamais vus ; recommence la pile quand elle est vide */
  function pick(name, list, n) {
    let used = String((DATA().used || {})[name] || "").split(",").filter(Boolean).map(Number);
    let free = list.map((_, i) => i).filter((i) => !used.includes(i));
    if (free.length < n) { used = []; free = list.map((_, i) => i); }
    const got = shuffle(free).slice(0, n);
    store.set("used/" + name, used.concat(got).join(","));
    return got.map((i) => list[i]);
  }
  const over = () => go("scores", 0);
  const nextRound = (fn) => { cur = Object.assign({}, cur, { i: cur.i + 1 }); cur.i < cur.d.deck.length ? fn() : over(); };
  const tally = (st) => { const c = {}; for (const id of here(st)) { const v = val(st, id); if (v != null) c[v] = (c[v] || 0) + 1; } return c; };

  const loss = (id, n) => Math.min(n, Math.max(0, totals()[id] || 0));      // une perte ne fait jamais passer sous zéro
  /* jeux où l'on écrit un mot : réponses identiques regroupées, puis tri par le maître du jeu
     grp = [{ t: texte, by: "joueur,joueur", no: 1 si refusée }] */
  function mots(id, score) {
    const root = (s) => (norm(s) || String(s).toLowerCase().trim()).split(" ").map((w) => (w.length > 3 ? w.replace(/[sx]$/, "") : w)).join("");
    const build = (st, key) => { const l = []; for (const p of here(st)) { const t = String((inputs(key)[p] || {}).v || "").trim(); if (!t) continue; const g = l.find((x) => root(x.t) === root(t)); if (g) g.by += "," + p; else l.push({ t, by: p }); } return l; };
    return {
      begin() { go("write", game(id).secs, { deck: pick(id, CONTENT[id], game(id).rounds) }); },
      next(st) {
        if (st.ph === "write") go("tri", 0, { box: st.key, grp: build(st, st.key) });
        else if (st.ph === "tri") { const grp = (st.d.grp || []).slice().sort((a, b) => (a.no || 0) - (b.no || 0) || b.by.split(",").length - a.by.split(",").length); go("reveal", 0, { grp, won: award(score(grp.filter((g) => !g.no))) }); }
        else nextRound(() => go("write", game(id).secs, { grp: null, box: null, won: null }));
      },
      cmd(st, type, arg) {
        if (type !== "tri" || st.ph !== "tri") return;
        const [k, a, b] = String(arg).split("|"); let l = (st.d.grp || []).map((g) => Object.assign({}, g));
        if (k === "no" && l[a]) l[a].no = l[a].no ? null : 1;
        if (k === "join" && l[a] && l[b] && a !== b) { l[b].t += " / " + l[a].t; l[b].by += "," + l[a].by; l.splice(+a, 1); }
        if (k === "zero") l = build(st, st.d.box);
        put(Object.assign({}, cur, { d: Object.assign({}, cur.d, { grp: l }) }));
      },
    };
  }

  const E = {
    /* ---------- Le Faussaire ---------- */
    faux: {
      begin() { go("write", 75, { deck: pick("faux", CONTENT.faux, game("faux").rounds) }); },
      next(st) {
        const c = st.d.deck[st.i];
        if (st.ph === "write") {
          const opts = [{ t: c.a, by: ["vrai"] }];
          for (const id of here(st)) {
            const t = String(val(st, id) || "").trim(); if (!t) continue;
            const same = opts.find((o) => norm(o.t) === norm(t));
            if (same) { if (same.by[0] !== "vrai") same.by.push(id); } else opts.push({ t, by: [id] });
          }
          for (const f of c.f) if (opts.length < 4) opts.push({ t: f, by: ["leurre"] });
          go("choose", 40, { opts: shuffle(opts) });
        } else if (st.ph === "choose") {
          const m = {}, votes = {};
          for (const id of here(st)) {
            const v = val(st, id); if (v == null || !st.d.opts[v]) continue;
            votes[id] = v; const by = st.d.opts[v].by;
            if (by[0] === "vrai") m[id] = (m[id] || 0) + 2;
            else by.forEach((a) => { if (a !== "leurre" && a !== id) m[a] = (m[a] || 0) + 1; });
          }
          go("reveal", 0, { votes, won: award(m) });
        } else nextRound(() => go("write", 75, { opts: null, votes: null, won: null }));
      },
    },
    /* ---------- Dessin maudit ---------- */
    dessin: {
      begin() {
        const pl = here(cur), all = pick("dessin", CONTENT.dessin, pl.length), sub = {};
        pl.forEach((id, i) => (sub[id] = all[i]));
        go("draw", game("dessin").draw, { sub });
      },
      done: (st) => st.ph === "draw" ? here(st).every((id) => (inputs(st.key)[id] || {}).ok) : null,
      voters: (st) => here(st).filter((id) => id !== st.d.who),
      show(st) {
        const order = st.d.order, k = st.d.k;
        if (k >= order.length) return over();
        const who = order[k], good = st.d.sub[who];
        const opts = shuffle([good].concat(shuffle(CONTENT.proches[good] || CONTENT.dessin.filter((s) => s !== good)).slice(0, 3)));
        go("guess", 30, { who, opts, votes: null, won: null });
      },
      next(st) {
        if (st.ph === "draw") {
          const box = inputs(st.key), order = shuffle(here(st).filter((id) => box[id] && String(box[id].v || "").length > 6));
          cur = Object.assign({}, cur, { d: Object.assign({}, cur.d, { order, box: st.key, k: 0 }) }); this.show(cur);
        } else if (st.ph === "guess") {
          const m = {}, votes = {}, right = [];
          for (const id of this.voters(st)) { const v = val(st, id); if (v == null) continue; votes[id] = v; if (st.d.opts[v] === st.d.sub[st.d.who]) right.push(id); }
          right.sort((a, b) => inputs(st.key)[a].t - inputs(st.key)[b].t).forEach((id, i) => (m[id] = i ? 2 : 3));
          if (right.length) m[st.d.who] = Math.min(3, right.length);
          go("reveal", 10, { votes, won: award(m, "g" + st.d.k) });
        } else { cur = Object.assign({}, cur, { d: Object.assign({}, cur.d, { k: st.d.k + 1 }) }); this.show(cur); }
      },
    },
    /* ---------- Qui de nous… ? ---------- */
    qui: {
      begin() { go("vote", 25, { deck: pick("qui", CONTENT.qui, game("qui").rounds) }); },
      next(st) {
        if (st.ph === "vote") {
          const c = tally(st), max = Math.max(0, ...Object.values(c)), top = Object.keys(c).filter((k) => c[k] === max), m = {}, votes = {};
          for (const id of here(st)) { const v = val(st, id); if (v == null) continue; votes[id] = v; if (max > 1 && top.includes(v)) m[id] = 2; }
          go("reveal", 14, { votes, top: max > 1 ? top : null, won: award(m) });
        } else nextRound(() => go("vote", 25, { votes: null, top: null, won: null }));
      },
    },
    /* ---------- L'Imposteur ---------- */
    impo: {
      begin() { go("talk", 0, this.deal({ deck: pick("impo", CONTENT.impo, game("impo").rounds), past: "" })); },
      deal(d) {
        const pl = here(cur), fresh = pl.filter((id) => id !== d.past), imp = shuffle(fresh)[0];
        let order = shuffle(pl); if (order[0] === imp) order = order.slice(1).concat(imp);      // l'imposteur ne parle jamais en premier
        return Object.assign(d, { imp, order, past: imp, votes: null, caught: null, won: null, guess: null });
      },
      next(st) {
        if (st.ph === "talk") go("vote", 45);
        else if (st.ph === "vote") {
          const c = tally(st), max = Math.max(0, ...Object.values(c)), top = Object.keys(c).filter((k) => c[k] === max), caught = max > 0 && top.length === 1 && top[0] === st.d.imp;
          const m = {}, votes = {};
          for (const id of here(st)) { const v = val(st, id); if (v == null) continue; votes[id] = v; if (caught && v === st.d.imp) m[id] = 2; }
          if (!caught) m[st.d.imp] = 4;
          go(caught ? "last" : "reveal", 0, { votes, caught, won: award(m) });
        } else if (st.ph === "last") go("reveal", 0, { guess: false });
        else nextRound(() => go("talk", 0, this.deal(Object.assign({}, cur.d))));
      },
      cmd(st, type, arg) {
        if (type !== "judge" || st.ph !== "last") return;
        const won = Object.assign({}, st.d.won);
        if (arg === "1") { award({ [st.d.imp]: 2 }, "mot"); won[st.d.imp] = 2; }
        go("reveal", 0, { guess: arg === "1", won });
      },
    },
    /* ---------- Zoom maudit ---------- */
    zoom: {
      T: 45,
      begin() { const n = Math.min(game("zoom").rounds, films.length); if (!n) return; go("zoom", this.T, this.fresh({ deck: pick("zoom", films, n) })); },
      fresh: (d) => Object.assign(d, { k: 0, out: "", who: null, left: 0, foc: [25 + Math.round(Math.random() * 50), 25 + Math.round(Math.random() * 50)], won: null }),
      done: () => null,
      tick(st) {
        if (st.ph !== "zoom" || st.paused) return;
        const out = (st.d.out || "").split(","), b = Object.entries(inputs(st.key)).filter(([id]) => players()[id] && !out.includes(id)).sort((a, z) => a[1].t - z[1].t)[0];
        if (b) go("buzz", 0, { who: b[0], left: Math.max(1000, Math.round(st.ends - store.now())) });
      },
      next(st) {
        if (st.ph === "zoom") go("reveal", 0, { who: null });
        else if (st.ph === "buzz") this.cmd(st, "judge", "0");
        else nextRound(() => go("zoom", this.T, this.fresh({})));
      },
      cmd(st, type, arg) {
        if (type !== "judge" || st.ph !== "buzz") return;
        if (arg === "1") return go("reveal", 0, { won: award({ [st.d.who]: 2 + Math.round((3 * st.d.left) / 1000 / this.T) }) });
        const out = (st.d.out ? st.d.out + "," : "") + st.d.who;
        if (here(st).every((id) => out.split(",").includes(id))) return go("reveal", 0, { who: null, out });
        go("zoom", st.d.left / 1000, { out, who: null, k: st.d.k + 1 });
      },
    },
    /* ---------- Le Bon Chiffre ---------- */
    bon: {
      begin() { go("answer", 40, { deck: pick("bon", CONTENT.bon, game("bon").rounds) }); },
      next(st) {
        if (st.ph === "answer") {
          const good = st.d.deck[st.i].a, m = {};
          const l = here(st).filter((id) => typeof val(st, id) === "number").map((id) => ({ id, v: val(st, id), e: Math.abs(val(st, id) - good) })).sort((a, b) => a.e - b.e);
          const steps = [...new Set(l.map((x) => x.e))];
          for (const x of l) { const r = steps.indexOf(x.e); m[x.id] = Math.max(0, 3 - r) + (x.e === 0 ? 2 : 0); }
          go("reveal", 0, { list: l.map((x) => ({ id: x.id, v: x.v })), won: award(m) });
        } else nextRound(() => go("answer", 40, { list: null, won: null }));
      },
    },
    /* ---------- Blind test : d.s = morceaux du thème, d.j = morceau en cours ---------- */
    blind: {
      T: 32,
      secs(s) { return s.u ? this.T : 120; },                // morceau lancé à la main : on laisse le temps
      done: () => null,
      turn() { const seen = String(DATA().btq || "").split(","), tour = here(cur).every((id) => seen.includes(id)) ? 1 : null; go("theme", 0, this.fresh({ s: null, tour, chef: this.chef() })); },
      begin() { go("theme", 0, { past: "", chef: this.chef() }); },
      // à qui de choisir ? tiré au sort parmi ceux qui n'ont pas encore choisi (retenu d'une séance à l'autre)
      chef(not) {
        let seen = String(DATA().btq || "").split(","), l = here(cur).filter((id) => !seen.includes(id) && id !== not);
        if (!l.length) { store.set("btq", null); l = here(cur).filter((id) => id !== not); }
        return shuffle(l)[0] || here(cur)[0] || null;
      },
      fresh: (d) => Object.assign(d, { k: 0, out: "", who: null, left: 0, won: null, part: null }),
      // un morceau déjà passé ne revient pas, quel que soit le thème, tant qu'il en reste assez de nouveaux
      draw(list, n) {
        const used = String((DATA().used || {}).bt || "").split(","), num = (x) => String(ALLSONGS.indexOf(x)), fresh = shuffle(list.filter((x) => !used.includes(num(x))));
        return fresh.concat(shuffle(list.filter((x) => used.includes(num(x))))).slice(0, n);
      },
      async load(th) {
        const run = cur.run, n = game("blind").rounds, cand = this.draw(SONGS(th), n + 4); go("load", 0, { th, s: null });
        const ok = [], ko = [], item = (c) => { const [t, a, w] = c.split("|"); return { t, a, w: w || "", k: kindOf(c), n: ALLSONGS.indexOf(c), u: "", c: "" }; };
        for (const c of cand) {                              // un par un, pour ménager le service d'extraits
          if (ok.length >= n) break;
          const x = item(c); let r = null; try { r = await api.find(x.t, x.a, x.w); } catch (e) {}
          if (!cur || cur.run !== run || cur.ph !== "load") return;
          r ? ok.push(Object.assign(x, { u: r.u, c: r.c || "" }, x.w ? { a: r.a || x.a } : {})) : ko.push(x);
          if (!ok.length && ko.length >= 3) { ko.push(...cand.slice(ko.length).map(item)); break; }     // service injoignable : mode manuel
        }
        const s = ok.concat(ko).slice(0, n), nums = s.map((x) => String(x.n));
        store.set("used/bt", String((DATA().used || {}).bt || "").split(",").filter((x) => x && !nums.includes(x)).concat(nums).join(","));
        go("listen", this.secs(s[0]), this.fresh({ s, j: 0, past: (cur.d.past ? cur.d.past + "," : "") + th }));
      },
      tick(st) {
        if (st.ph === "theme" && !players()[st.d.chef] && here(st).length) return go("theme", 0, { chef: this.chef() });
        if (st.ph !== "listen" || st.paused) return;
        if (inputs(st.key)[st.d.chef]) go("buzz", 0, { who: st.d.chef,                // seul celui qui a choisi le thème joue
          left: Math.max(1000, Math.round(st.ends - store.now())) });
      },
      next(st) {
        if (st.ph === "theme") return over();
        if (st.ph === "load") return this.load(st.d.th);
        if (st.ph === "listen") return go("reveal", 0, { who: null });
        if (st.ph === "buzz") return this.cmd(st, "judge", "0");
        cur = Object.assign({}, cur, { i: st.i + 1 });
        st.d.j + 1 < st.d.s.length ? go("listen", this.secs(st.d.s[st.d.j + 1]), this.fresh({ j: st.d.j + 1 })) : this.turn();
      },
      cmd(st, type, arg, from) {
        if (type === "theme" && st.ph === "theme" && SONGS(arg) && (from === "mj" || from === st.d.chef)) {
          store.set("btq", String(DATA().btq || "").split(",").filter((x) => x && x !== st.d.chef).concat(st.d.chef).join(","));
          return this.load(arg);
        }
        if (type === "autre" && from === "mj" && st.ph === "theme") return go("theme", 0, { chef: this.chef(st.d.chef) });
        if (type === "replay" && st.ph === "listen") return go("listen", this.T, { k: st.d.k + 1, re: (st.d.re || 0) + 1 });
        if (type !== "judge" || st.ph !== "buzz") return;
        if (+arg) return go("reveal", 0, { won: award({ [st.d.who]: themePts(st.d.th) }) });
        go("reveal", 0, { who: null });
      },
      mute(u) { if (cur && cur.g === "blind" && cur.d.s && cur.d.s[cur.d.j].u === u) { const s = cur.d.s.slice(); s[cur.d.j] = Object.assign({}, s[cur.d.j], { u: "" }); put(Object.assign({}, cur, { d: Object.assign({}, cur.d, { s }) })); } },
    },
    /* ---------- Les Couleurs maudites ---------- */
    coul: {
      voters: (st) => alive(st),
      begin() { this.set({ deck: shuffle([1, 2]).slice(0, game("coul").rounds) }); },
      set(d) { let seq = ""; while (seq.length < game("coul").start) seq += Math.floor(Math.random() * 4); this.show(Object.assign(d, { seq, on: here(cur).join(","), fin: null })); },
      show(d) { const n = d.seq.length; go("show", 1.2 + (n * padStep(n)) / 1000, Object.assign(d, { k: n, t0: Math.round(store.now()), nc: 1, lost: null, won: null })); },
      next(st) {
        const n = st.d.seq.length;
        if (st.ph === "show") return go("repeat", 8 + n * 1.3, { nc: null });
        if (st.ph === "repeat") {
          const l = alive(st), good = l.filter((id) => val(st, id) === st.d.seq), lost = l.filter((id) => !good.includes(id)), m = {};
          good.forEach((id) => (m[id] = 1)); const won = award(m, "l" + n);
          const fin = good.length < 2 || n >= game("coul").max, champs = good.length ? good : lost;
          if (fin) { const b = {}; champs.forEach((id) => (b[id] = 3)); award(b, "win"); champs.forEach((id) => (won[id] = (won[id] || 0) + 3)); }
          return go("reveal", fin ? 10 : 4, { on: good.join(","), lost: lost.join(","), fin: fin ? champs.join(",") : null, won });
        }
        if (st.d.fin) nextRound(() => this.set(Object.assign({}, cur.d)));
        else this.show(Object.assign({}, cur.d, { seq: st.d.seq + Math.floor(Math.random() * 4) }));
      },
    },
    /* ---------- Pile à l'heure (temps mesuré par chaque téléphone, le réseau ne compte pas) ---------- */
    pile: {
      grace: 1800,
      begin() { this.start({ deck: [8].concat(pick("pile", CONTENT.pile, game("pile").rounds - 1)) }); },
      start(d) { const s = (d.deck || cur.d.deck)[cur.i]; go("stop", 3 + s + 6, Object.assign(d, { t0: Math.round(store.now()), nc: 1, list: null, won: null })); },
      next(st) {
        if (st.ph === "stop") {
          const goal = st.d.deck[st.i] * 1000, m = {};
          const l = here(st).filter((id) => typeof val(st, id) === "number").map((id) => ({ id, v: val(st, id), e: Math.abs(val(st, id) - goal) })).sort((a, b) => a.e - b.e), steps = [...new Set(l.map((x) => x.e))];
          for (const x of l) m[x.id] = Math.max(0, 3 - steps.indexOf(x.e)) + (x.e < 100 ? 2 : 0);
          go("reveal", 0, { nc: null, list: l.map((x) => ({ id: x.id, v: x.v })), won: award(m) });
        } else nextRound(() => this.start({}));
      },
    },
    /* ---------- Vrai ou faux ---------- */
    vf: {
      begin() { go("vote", game("vf").secs, { deck: pick("vf", CONTENT.vf, game("vf").rounds), serie: null }); },
      next(st) {
        if (st.ph === "vote") {
          const good = String(st.d.deck[st.i].v), m = {}, votes = {}, serie = {}, old = st.d.serie || {};
          for (const id of here(st)) { const v = val(st, id); if (v != null) votes[id] = v; if (v === good) { serie[id] = (old[id] || 0) + 1; m[id] = serie[id] >= 3 ? 2 : 1; } }
          go("reveal", 9, { votes, serie, won: award(m) });
        } else nextRound(() => go("vote", game("vf").secs, { votes: null, won: null }));
      },
    },
    /* ---------- Tu préfères ? ---------- (v = « mon choix » + « choix deviné », par exemple "01") */
    pref: {
      begin() { go("vote", game("pref").secs, { deck: pick("pref", CONTENT.pref, game("pref").rounds) }); },
      next(st) {
        if (st.ph === "vote") {
          const m = {}, votes = {}, n = [0, 0];
          for (const id of here(st)) { const v = val(st, id); if (/^[01][01]$/.test(v)) { votes[id] = v; n[+v[0]]++; } }
          const maj = n[0] > n[1] ? "0" : n[1] > n[0] ? "1" : "=";
          for (const id in votes) m[id] = maj === "=" ? 1 : votes[id][1] === maj ? 2 : 0;
          go("reveal", 14, { votes, maj, won: award(m) });
        } else nextRound(() => go("vote", game("pref").secs, { votes: null, maj: null, won: null }));
      },
    },
    /* ---------- Le Coffre du Krampus ---------- (v = moment de l'appui, en ms après l'ouverture) */
    coffre: {
      begin() { this.start({ deck: Array(game("coffre").rounds).fill("x") }); },
      start(d) { const boom = 3500 + Math.round(Math.random() * 19500); go("chest", 3 + boom / 1000, Object.assign(d, { t0: Math.round(store.now()), shut: boom, nc: 1, list: null, won: null })); },
      next(st) {
        if (st.ph === "chest") {
          const e = store.now() - st.d.t0 - 3000, left = here(st).some((id) => !inputs(st.key)[id]), shut = left ? Math.max(0, Math.min(st.d.shut, e)) : st.d.shut, m = {};      // fermé plus tôt par le maître du jeu
          const list = here(st).map((id) => { const v = val(st, id), ok = typeof v === "number" && v <= shut; if (ok) m[id] = chest(v); return { id, v: ok ? m[id] : 0 }; }).sort((a, b) => b.v - a.v);
          go("reveal", 0, { nc: null, shut, list, won: award(m) });
        } else nextRound(() => this.start({}));
      },
    },
    /* ---------- Même longueur d'onde · Le Seul au monde ---------- (le maître du jeu trie avant l'affichage) */
    onde: mots("onde", (ok) => { const m = {}; for (const g of ok) { const l = g.by.split(","); if (l.length > 1) l.forEach((id) => (m[id] = Math.min(4, l.length - 1))); } return m; }),
    seul: mots("seul", (ok) => { const m = {}, l = ok.filter((g) => !g.by.includes(",")); l.forEach((g) => (m[g.by] = l.length === 1 ? 3 : 2)); return m; }),
    /* ---------- Les Enchères maudites ---------- */
    enchere: {
      begin() { this.start({ deck: pick("enchere", CONTENT.enchere, game("enchere").rounds) }); },
      start(d) { go("bid", game("enchere").bid, Object.assign(d, { top: 0, who: null, n: 0, ok: null, won: null })); },
      done: () => null,
      settle(st, ok) {
        const m = {}; if (ok) m[st.d.who] = 4; else for (const id of here(st)) if (id !== st.d.who) m[id] = 1;
        go("reveal", 0, { ok: ok ? 1 : 0, won: award(m) });
      },
      next(st) {
        if (st.ph === "bid") st.d.who && players()[st.d.who] ? go("ready", 0) : go("reveal", 0, { who: null });
        else if (st.ph === "ready") go("prove", game("enchere").secs, { n: 0 });
        else if (st.ph === "prove") go("last", 0);
        else if (st.ph === "last") this.settle(st, false);
        else nextRound(() => this.start({}));
      },
      cmd(st, type, arg, from) {
        if (type === "bid" && st.ph === "bid" && !st.paused && here(st).includes(from) && from !== st.d.who && +arg > st.d.top && +arg <= 60) put(Object.assign({}, cur, { ends: Math.round(store.now() + game("enchere").more * 1000), d: Object.assign({}, cur.d, { top: +arg, who: from }) }));
        if (type === "ready" && st.ph === "ready" && from === st.d.who) this.next(st);
        if (type === "compte" && ["prove", "last"].includes(st.ph)) { const n = Math.max(0, st.d.n + +arg); cur = Object.assign({}, cur, { d: Object.assign({}, cur.d, { n }) }); n >= st.d.top ? this.settle(cur, true) : put(cur); }
        if (type === "judge" && st.ph === "last") this.settle(st, arg === "1");
      },
    },
    /* ---------- Mémoire maudite ---------- */
    memoire: {
      begin() { this.start({ deck: Array(game("memoire").rounds).fill("x") }); },
      /* sc = objets posés "case:objet:x:y:angle" · qs = trois questions sur la scène */
      scene() {
        const S = CONTENT.scene, t = shuffle(S.map((_, i) => i)), on = t.slice(0, 7), n = [6, 4, 3, 2, 2, 1, 1], cells = shuffle([...Array(28).keys()]), sc = []; let c = 0;
        const lab = (i) => S[i][0] + " " + (S[i][3] === "f" ? "Une " : "Un ") + S[i][1], de = (w) => (/^[aeiouyéèê]/i.test(w) ? "d'" : "de ") + w, R = () => Math.round(Math.random() * 40);
        on.forEach((o, i) => { for (let k = 0; k < n[i]; k++) sc.push([cells[c++], o, R(), R(), R() - 20].join(":")); });
        const mix = (q, good, bad) => { const r = shuffle([good].concat(bad)); return { q, r: r.map(String), good: String(r.indexOf(good)) }; };
        const count = (i) => { const near = shuffle([n[i] - 2, n[i] - 1, n[i] + 1, n[i] + 2, n[i] + 3].filter((x) => x > 0)).slice(0, 3), r = near.concat(n[i]).sort((a, b) => a - b); return { q: "Combien " + de(S[on[i]][2]) + "\u00a0?", r: r.map(String), good: String(r.indexOf(n[i])) }; };
        const one = Math.random() < 0.5 ? 5 : 6, l = shuffle([1, 2, 3, 4]);
        return { sc: sc.join(","), qs: shuffle([count(l[0]), mix("Quel objet n'était pas dans la scène ?", lab(t[7]), shuffle(on).slice(0, 3).map(lab)),
          shuffle([count(l[1]), mix("Quel objet était tout seul ?", lab(on[one]), shuffle(on.slice(0, 5)).slice(0, 3).map(lab)), mix("Quel objet était le plus nombreux ?", lab(on[0]), shuffle(on.slice(1, 5)).slice(0, 3).map(lab))])[0]]) };
      },
      start(d) { go("arm", 5, Object.assign(d, this.scene(), { k: null, votes: null, won: null })); },
      next(st) {
        if (st.ph === "arm") go("show", game("memoire").look);
        else if (st.ph === "show") go("answer", game("memoire").secs, { k: 0 });
        else if (st.ph === "answer") {
          const m = {}, votes = {}; for (const id of here(st)) { const v = val(st, id); if (v == null) continue; votes[id] = v; if (v === st.d.qs[st.d.k].good) m[id] = 2; }
          go("reveal", st.d.k < 2 ? 7 : 0, { votes, won: award(m, "q" + st.d.k) });
        } else if (st.d.k < 2) go("answer", game("memoire").secs, { k: st.d.k + 1, votes: null, won: null });
        else nextRound(() => this.start({}));
      },
    },
    /* ---------- Le Traître du traîneau ---------- (teams = 4 équipes, res = "0110" : 1 = sabotée) */
    traitre: {
      begin() { this.start({ deck: Array(game("traitre").rounds).fill("x"), past: "" }); },
      start(d) {
        const pl = here(cur), fresh = pl.filter((id) => id !== d.past), tr = shuffle(fresh.length ? fresh : pl)[0], size = Math.min(pl.length, pl.length >= 5 ? 3 : 2), n = {}, teams = [];
        pl.forEach((id) => (n[id] = 0)); const his = shuffle([0, 1, 2, 3]).slice(0, Math.random() < 0.5 ? 2 : 3);
        for (let k = 0; k < 4; k++) { const t = his.includes(k) ? [tr] : [], rest = shuffle(pl.filter((id) => id !== tr)).sort((x, y) => n[x] - n[y]); while (t.length < size && rest.length) { const x = rest.shift(); n[x]++; t.push(x); } teams.push(shuffle(t).join(",")); }
        go("role", 15, Object.assign(d, { tr, past: tr, teams, mis: pick("mission", CONTENT.mission, 4), res: "", k: null, votes: null, caught: null, won: null }));
      },
      voters: (st) => (st.ph === "mission" ? st.d.teams[st.d.k].split(",").filter((id) => players()[id]) : here(st)),
      next(st) {
        if (st.ph === "role") go("mission", 25, { k: 0 });
        else if (st.ph === "mission") { const sab = st.d.teams[st.d.k].split(",").includes(st.d.tr) && val(st, st.d.tr) === "1"; go("bilan", 0, { res: st.d.res + (sab ? "1" : "0") }); }
        else if (st.ph === "bilan") st.d.k < 3 ? go("mission", 25, { k: st.d.k + 1 }) : go("vote", 60, { k: null });
        else if (st.ph === "vote") {
          const c = tally(st), max = Math.max(0, ...Object.values(c)), top = Object.keys(c).filter((k) => c[k] === max), caught = max > 0 && top.length === 1 && top[0] === st.d.tr, m = {}, votes = {};
          st.d.teams.forEach((t, i) => { if (st.d.res[i] === "1") m[st.d.tr] = (m[st.d.tr] || 0) + 2; else t.split(",").forEach((id) => (m[id] = (m[id] || 0) + 1)); });
          for (const id of here(st)) { const v = val(st, id); if (v == null) continue; votes[id] = v; if (v === st.d.tr && id !== st.d.tr) m[id] = (m[id] || 0) + 2; }
          if (!caught) m[st.d.tr] = (m[st.d.tr] || 0) + 3;
          go("reveal", 0, { votes, caught, won: award(m) });
        } else nextRound(() => this.start(Object.assign({}, cur.d)));
      },
    },
    /* ---------- Le Poker des lutins ---------- */
    poker: {
      begin() { this.start({ deck: Array(game("poker").rounds).fill("x") }); },
      start(d) { const c = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), cards = {}; here(cur).forEach((id, i) => (cards[id] = c[i % 10])); go("bet", 50, Object.assign(d, { cards, bets: null, won: null })); },
      next(st) {
        if (st.ph === "bet") {
          const bets = {}, m = {}; for (const id of here(st)) bets[id] = Math.max(0, Math.min(3, +val(st, id) || 0));
          const top = Math.max(0, ...here(st).filter((id) => bets[id]).map((id) => st.d.cards[id]));
          for (const id of here(st)) if (bets[id]) m[id] = st.d.cards[id] === top ? 2 * bets[id] : -loss(id, bets[id]);
          go("reveal", 0, { bets, top, won: award(m) });
        } else nextRound(() => this.start({}));
      },
    },
    /* ---------- Les Cadeaux piégés ---------- */
    cadeaux: {
      begin() { this.start({ deck: Array(game("cadeaux").rounds).fill("x") }); },
      start(d) { const o = shuffle(here(cur)), v = shuffle([5, -3, 3, 1, -2, 4, 2, 1, -2, 3, 2, 1].slice(0, o.length)), g = {}; o.forEach((id, i) => (g[id] = v[i % v.length])); go("voir", 12, Object.assign(d, { ord: o, g, k: null, who: null, log: "", won: null })); },
      done: () => null,
      tick(st) { if (st.ph === "tour" && !st.paused && !players()[st.d.who]) this.next(st); },
      turn(k, log) { const o = cur.d.ord; k < o.length ? go("tour", 20, { k, who: o[k], log }) : this.end(log); },
      end(log) { const m = {}; for (const id of here(cur)) { const v = cur.d.g[id]; m[id] = v > 0 ? v : -loss(id, -v); } go("reveal", 0, { k: null, who: null, log, won: award(m) }); },
      next(st) {
        if (st.ph === "voir") this.turn(0, "");
        else if (st.ph === "tour") this.turn(st.d.k + 1, st.d.who + ">");
        else nextRound(() => this.start({}));
      },
      cmd(st, type, arg, from) {
        if (type !== "troc" || st.ph !== "tour" || st.paused || from !== st.d.who) return;
        if (!arg) return this.next(st);
        if (!here(st).includes(arg) || arg === from) return;
        const g = Object.assign({}, st.d.g); [g[from], g[arg]] = [g[arg], g[from]]; cur = Object.assign({}, cur, { d: Object.assign({}, cur.d, { g }) }); this.turn(st.d.k + 1, from + ">" + arg);
      },
    },
    /* ---------- Buzzers libres ---------- (i = numéro de la question ; box = clé des appuis, pour montrer l'ordre) */
    buzzer: {
      begin() { this.start({ val: 1 }); },
      start(d) { go("libre", 0, Object.assign({ out: "", who: null, box: null, won: null }, d)); },
      done: () => null,
      tick(st) { if (st.ph !== "libre" || st.paused) return; const out = (st.d.out || "").split(","), b = buzzOrder(st.key).filter((x) => !out.includes(x.id))[0]; if (b) go("buzz", 0, { who: b.id, box: st.key }); },
      next(st) {
        if (st.ph === "buzz") return this.cmd(st, "judge", "0");
        cur = Object.assign({}, cur, { i: cur.i + 1 }); this.start({});
      },
      cmd(st, type, arg) {
        if (type === "valeur" && [0, 1, 2, 3, 5].includes(+arg) && st.ph !== "reveal") return put(Object.assign({}, cur, { d: Object.assign({}, cur.d, { val: +arg }) }));
        if (type !== "judge" || st.ph !== "buzz") return;
        if (arg === "1") return go("reveal", 0, { won: award({ [st.d.who]: st.d.val }) });
        const out = (st.d.out ? st.d.out + "," : "") + st.d.who;
        pids().every((id) => out.split(",").includes(id)) ? go("reveal", 0, { who: null, out }) : go("libre", 0, { out, who: null });
      },
    },
    /* ---------- Qui suis-je ? ---------- */
    suis: {
      begin() { this.start({ deck: pick("suis", CONTENT.suis, game("suis").rounds) }); },
      start(d) { go("indice", game("suis").step, Object.assign(d, { k: 0, out: "", who: null, left: 0, won: null })); },
      done: () => null,
      tick(st) {
        if (st.ph !== "indice" || st.paused) return;
        const out = (st.d.out || "").split(","), b = Object.entries(inputs(st.key)).filter(([id]) => players()[id] && !out.includes(id)).sort((a, z) => a[1].t - z[1].t)[0];
        if (b) go("buzz", 0, { who: b[0], left: Math.max(3000, Math.round(st.ends - store.now())) });
      },
      next(st) {
        if (st.ph === "indice") st.d.k < 4 ? go("indice", st.d.k === 3 ? 15 : game("suis").step, { k: st.d.k + 1 }) : go("reveal", 0, { who: null });
        else if (st.ph === "buzz") this.cmd(st, "judge", "0");
        else nextRound(() => this.start({}));
      },
      cmd(st, type, arg) {
        if (type !== "judge" || st.ph !== "buzz") return;
        if (arg === "1") return go("reveal", 0, { won: award({ [st.d.who]: 5 - st.d.k }) });
        const out = (st.d.out ? st.d.out + "," : "") + st.d.who;
        if (here(st).every((id) => out.split(",").includes(id))) return go("reveal", 0, { who: null, out });
        go("indice", st.d.left / 1000, { out, who: null });
      },
    },
    /* ---------- Plus ou moins ? ---------- (qs = [question, A, valeur, B, valeur, unité, 1 si le plus petit gagne]) */
    plus: {
      voters: (st) => alive(st),
      begin() { this.set({ deck: Array(game("plus").rounds).fill("x") }); },
      set(d) { const qs = pick("plus", CONTENT.plus, game("plus").max).map((q) => (Math.random() < 0.5 ? q : [q[0], q[3], q[4], q[1], q[2], q[5], q[6]])); go("answer", game("plus").secs, Object.assign(d, { qs, on: here(cur).join(","), k: 0, fin: null, lost: null, votes: null, won: null })); },
      next(st) {
        if (st.ph === "answer") {
          const l = alive(st), g = plusGood(st.d.qs[st.d.k]), right = l.filter((id) => val(st, id) === g), stay = right.length ? right : l, m = {}, votes = {};
          for (const id of l) { const v = val(st, id); if (v != null) votes[id] = v; } right.forEach((id) => (m[id] = 1)); const won = award(m, "q" + st.d.k);
          const fin = stay.length < 2 || st.d.k >= st.d.qs.length - 1;
          if (fin) { const b = {}; stay.forEach((id) => (b[id] = 3)); award(b, "win"); stay.forEach((id) => (won[id] = (won[id] || 0) + 3)); }
          go("reveal", fin ? 0 : 8, { votes, on: stay.join(","), lost: l.filter((id) => !stay.includes(id)).join(","), none: right.length ? null : 1, fin: fin ? stay.join(",") : null, won });
        } else if (st.d.fin) nextRound(() => this.set({}));
        else go("answer", game("plus").secs, { k: st.d.k + 1, votes: null, lost: null, none: null, won: null });
      },
    },
    /* ---------- La Dernière Mise ---------- */
    mise: {
      begin() { const q = pick("mise", CONTENT.mise, 1)[0], r = shuffle(q.r); go("bet", game("mise").bet, { q: q.q, t: q.t, x: q.x, r, good: String(r.indexOf(q.r[0])) }); },
      next(st) {
        if (st.ph === "bet") {
          const bets = {}; for (const id of here(st)) bets[id] = Math.max(0, Math.min(bank(id), Math.round(+val(st, id) || 0)));
          go("answer", game("mise").secs, { bets });
        } else if (st.ph === "answer") {
          const m = {}, votes = {}, t = totals();
          for (const id of here(st)) { const v = val(st, id), b = st.d.bets[id] || 0; if (v != null) votes[id] = v; m[id] = v === st.d.good ? b : -Math.min(b, Math.max(0, t[id])); }
          go("reveal", 0, { votes, won: award(m) });
        } else over();
      },
    },
    /* ---------- Mime express ---------- */
    mime: {
      begin() { const pl = shuffle(here(cur)); go("ready", 0, this.turn({ deck: pl }, 0)); },
      turn: (d, i) => Object.assign(d, { who: d.deck[i], words: pick(cur.g, CONTENT[cur.g], 15), k: 0, log: "", won: null }),
      done: () => null,
      next(st) {
        if (st.ph === "ready") go("act", game(cur.g).act, { k: 0 });
        else if (st.ph === "act") go("recap", 0, { won: totalsOf(st.run + "_" + st.i + "_") });
        else { cur = Object.assign({}, cur, { i: st.i + 1 }); const o = cur.d.deck; while (cur.i < o.length && !players()[o[cur.i]]) cur.i++; cur.i < o.length ? go("ready", 0, this.turn(Object.assign({}, cur.d), cur.i)) : over(); }
      },
      cmd(st, type, arg, from) {
        if (type === "ready" && st.ph === "ready" && from === st.d.who) return this.next(st);
        if (st.ph !== "act") return;
        const step = (log) => { const k = st.d.k + 1; if (k >= st.d.words.length) return this.next(st); const n = Object.assign({}, cur, { d: Object.assign({}, cur.d, { k, log }) }); put(n); };
        if (type === "found" && players()[arg] && arg !== st.d.who) { award({ [arg]: 2, [st.d.who]: 1 }, "w" + st.d.k); step((st.d.log ? st.d.log + "|" : "") + st.d.words[st.d.k] + "~" + arg); }
        if (type === "pass" && (from === "mj" || from === st.d.who)) step(st.d.log || "");
      },
    },
    /* ---------- La Bûche piégée ---------- */
    bombe: {
      begin() { this.arm({ deck: Array(game("bombe").rounds).fill("x") }); },
      arm(d) { go("arm", 6, Object.assign(d, { who: shuffle(here(cur))[0], prev: null, won: null })); },
      done: () => null,
      tick(st) {
        if (st.ph !== "tick" || st.paused) return;
        if (!players()[st.d.who]) return this.give(st, null);
        if (store.now() >= st.d.boom) { const m = {}; for (const id of here(st)) m[id] = id === st.d.who ? -2 : 1; go("boom", 0, { won: award(m) }); }
      },
      give(st, to) {
        const others = here(st).filter((id) => id !== st.d.who && id !== st.d.prev);
        const who = to || shuffle(others.length ? others : here(st).filter((id) => id !== st.d.who))[0]; if (!who) return;
        put(Object.assign({}, cur, { d: Object.assign({}, cur.d, { who, prev: st.d.who, since: Math.round(store.now()) }) }));
      },
      next(st) {
        if (st.ph === "arm") { const t = Math.round(store.now()); go("tick", 0, { t0: t, since: t, boom: t + 40000 + Math.round(Math.random() * 35000) }); }
        else if (st.ph === "tick") { cur.d.boom = 0; this.tick(cur); }
        else nextRound(() => this.arm({}));
      },
      cmd(st, type, arg, from) {
        if (st.ph !== "tick" || st.paused) return;
        if (type === "give" && from === st.d.who && store.now() - st.d.since > 250) this.give(st, null);
      },
    },
  };
  E.bruit = E.mime;                                        // même déroulement, avec des bruits au lieu des gestes
  /* ---------- Le Krampus : défis éclair (v = plus petit est meilleur) ---------- */
  E.kr = {
    done: (st) => (st.d.a === "ordre" ? false : null),
    /* dort : durées alternées sommeil / réveil en ms · dit : 1 = le Krampus l'a dit */
    plan(id) {
      if (id === "dort") { const l = []; for (let t = 0; t < 26000; ) { const a = 1300 + Math.round(Math.random() * 2600), b = 1100 + Math.round(Math.random() * 900); l.push(a, b); t += a + b; } return l.join(","); }
      if (id === "dit") return shuffle([1, 1, 1, 1, 0, 0, 0, 0, Math.random() < 0.5 ? 1 : 0]).join("");
      if (id === "piege") { let s = ""; for (let i = 0, p = -1; i < 7; i++) { let w = Math.floor(Math.random() * 4), k = Math.floor(Math.random() * 4); while (k === w || k === p) k = Math.floor(Math.random() * 4); p = k; s += w + "" + k; } return s; }
      if (id === "suite") return shuffle([...Array(12)].map((_, i) => i + 1)).join(",");
      if (id === "taupe") { let s = "", p = -1; for (let i = 0; i < 26; i++) { let h = Math.floor(Math.random() * 9); while (h === p) h = Math.floor(Math.random() * 9); p = h; s += h + "" + (i > 1 && Math.random() < 0.27 ? 1 : 0); } return s; }
      if (id === "laby") {                                  // chaque case : 1 = ouverte à droite, 2 = ouverte en bas, 3 = les deux
        const { w, h } = LAB, o = Array(w * h).fill(0), seen = new Set([0]), pile = [0];
        while (pile.length) { const c = pile[pile.length - 1], x = c % w, y = Math.floor(c / w), l = [x < w - 1 && c + 1, x > 0 && c - 1, y < h - 1 && c + w, y > 0 && c - w].filter((n) => n !== false && !seen.has(n)); if (!l.length) { pile.pop(); continue; } const n = shuffle(l)[0]; seen.add(n); pile.push(n); if (n === c + 1) o[c] |= 1; else if (n === c - 1) o[n] |= 1; else if (n === c + w) o[c] |= 2; else o[n] |= 2; }
        return o.join("");
      }
      if (id === "pfc") return [0, 0, 0].map(() => Math.floor(Math.random() * 3)).join("");
      return null;
    },
    end(res, m) { if (Object.keys(m).length) store.set("mini/" + cur.run, m); go("reveal", 0, { nc: null, res, mini: m }); },
    cmd(st, type, arg) {
      if (type !== "rapide" || st.ph !== "kplay" || st.d.a !== "ordre" || !players()[arg]) return;
      if (!st.d.l1) return put(Object.assign({}, cur, { d: Object.assign({}, cur.d, { l1: arg }) }));
      if (arg !== st.d.l1) { cur = Object.assign({}, cur, { d: Object.assign({}, cur.d, { l2: arg }) }); this.next(cur); }
    },
    grace: 2600,
    open(id) {
      const a = ATTACKS.find((x) => x.id === id) || pick("kr2", ATTACKS, 1)[0], run = "kr" + uid();
      dress(); store.set("in", null);
      cur = { g: "kr", run, i: 0, pl: pids(), d: { a: a.id } }; go("kintro", 11);
    },
    next(st) {
      const a = attack(st);
      if (st.ph === "kintro") {
        const t0 = Math.round(store.now()), wait = 3000 + Math.round(Math.random() * 5000), pair = a.pairs ? shuffle(a.pairs)[0] : null;
        go("kplay", a.secs + (a.id === "reflexe" ? wait / 1000 : 0), { t0, wait, pair: pair ? shuffle(pair) : null, n: 13 + Math.floor(Math.random() * 15), nc: ["reflexe", "chrono", "dit"].includes(a.id) ? 1 : null, plan: this.plan(a.id), o: a.id === "ordre" ? pick("ordre", ORDERS, 1)[0] : null, l1: null, l2: null });
      } else if (st.ph === "kplay" && a.id === "ordre") {
        const m = {}; if (st.d.l1) m[st.d.l1] = KRAMPUS.win[0]; if (st.d.l2) m[st.d.l2] = KRAMPUS.win[1];
        this.end([].concat(st.d.l1 || [], st.d.l2 || [], here(st).filter((id) => !m[id])).map((id) => ({ id, raw: 0 })), m);
      } else if (st.ph === "kplay" && a.id === "pet") {
        const c = tally(st), l = here(st).map((id) => ({ id, raw: c[id] || 0 })).sort((x, y) => y.raw - x.raw), top = l.length ? l[0].raw : 0, m = {};
        for (const id of here(st)) { const v = val(st, id); if (top > 1 && v != null && c[v] === top) m[id] = KRAMPUS.win[1]; }        // accuser comme la majorité
        this.end(l, m);
      } else if (st.ph === "kplay" && a.id === "pfc") {
        const m = {}, l = here(st).map((id) => { const v = val(st, id), raw = v ? [0, 1, 2].filter((i) => (+v[i] - +st.d.plan[i] + 3) % 3 === 1).length : null; if (raw) m[id] = raw; return { id, raw, mv: v || null }; }).sort((x, y) => (y.raw || 0) - (x.raw || 0));
        this.end(l, m);
      } else if (st.ph === "kplay") {
        const l = here(st).map((id) => { const v = val(st, id); return { id, v: v == null ? 1e9 : a.id === "compte" ? Math.abs(v - st.d.n) : v, raw: v == null ? null : v, t: (inputs(st.key)[id] || {}).t || 0 }; }).sort((x, y) => x.v - y.v || x.t - y.t);
        const m = {}; l.slice(0, 3).forEach((x, i) => { if (x.v < 1e9 && !(["reflexe", "jauge"].includes(a.id) && x.v >= 9999)) m[x.id] = KRAMPUS.win[i]; });
        this.end(l.map((x) => ({ id: x.id, raw: x.raw })), m);
      } else put({ ph: "lobby", d: { x: 1 } });
    },
  };
  /* ---------- Le tirage au sort des personnages ---------- */
  function deal(ids, taken) {
    const out = {}, free = PERSONAS.filter((p) => !taken.includes(p.id)), who = shuffle(ids);
    for (const pass of [1, 2]) for (const id of who) {
      if (out[id]) continue;
      const g = players()[id].g, l = shuffle(free.filter((p) => pass === 2 || p.g === g))[0];     // d'abord selon le genre, puis ce qui reste
      if (l) { out[id] = l.id; free.splice(free.indexOf(l), 1); }
    }
    for (const id of who) if (!out[id]) out[id] = shuffle(PERSONAS.filter((p) => p.g === players()[id].g || !players()[id].g))[0].id;
    return out;
  }
  const naked = () => pids().filter((id) => !persona(players()[id].persona));
  const worn = () => pids().map((id) => players()[id].persona).filter(Boolean);
  const dress = () => { const m = deal(naked(), worn()); for (const id in m) store.set("players/" + id + "/persona", m[id]); };       // retardataires : attribution discrète
  E.tir = {
    done: () => null,
    open(all) {
      if (all) for (const id of pids()) if (players()[id].persona) store.set("players/" + id + "/persona", null);
      const m = deal(naked(), all ? [] : worn()), l = shuffle(Object.keys(m)); if (!l.length) return;
      cur = { g: "tir", run: "tir" + uid(), i: 0, pl: pids(), d: { ids: l, cards: l.map((id) => m[id]), k: 0 } }; this.show(0);
    },
    show(k) { go("tirage", 6.5, { k, t0: Math.round(store.now()) }); },
    give(st) { const id = st.d.ids[st.d.k]; if (players()[id] && players()[id].persona !== st.d.cards[st.d.k]) store.set("players/" + id + "/persona", st.d.cards[st.d.k]); },
    tick(st) { if (st.ph === "tirage" && store.now() > st.d.t0 + 3000) this.give(st); },
    next(st) {
      if (st.ph !== "tirage") return put({ ph: "lobby", d: { x: 1 } });
      this.give(st); st.d.k + 1 < st.d.ids.length ? this.show(st.d.k + 1) : go("cast", 0);
    },
  };
  const totalsOf = (p) => { const o = totals(p); for (const id in o) if (!o[id]) delete o[id]; return o; };

  function command(c) {
    const st = cur || {}, mj = c.from === "mj", G = E[st.g];
    if (mj) switch (c.type) {
      case "open": {
        if (!GAMES.some((g) => g.id === c.arg) || pids().length < 1) return;
        const run = c.arg + uid(); dress(); store.set("in", null); store.set("played/" + c.arg, true);
        return put({ g: c.arg, run, ph: "intro", i: 0, ends: 0, key: run + "_intro", pl: pids(), d: { x: 1 } });
      }
      case "next": if (!G) return; return st.ph === "intro" ? G.begin() : st.ph === "scores" ? put({ ph: "lobby", d: { x: 1 } }) : G.next(st);
      case "krampus": return pids().length && (!G || st.ph === "scores") ? E.kr.open(c.arg) : null;      // jamais au milieu d'une épreuve
      case "draw": return E.tir.open(c.arg === "all");
      case "stop": if (st.g === "tir") { dress(); return put({ ph: "lobby", d: { x: 1 } }); } return G && st.g !== "kr" && st.ph !== "scores" ? over() : put({ ph: "lobby", d: { x: 1 } });
      case "pause":
        if (st.paused) { const s = store.now() - st.pausedAt, n = Object.assign({}, st, { paused: 0, ends: st.ends ? Math.round(st.ends + s) : 0 }); if (n.d.boom) n.d = Object.assign({}, n.d, { boom: n.d.boom + s }); if (n.d.t0) n.d = Object.assign({}, n.d, { t0: Math.round(n.d.t0 + s) }); return put(n); }
        return st.ends || st.ph === "tick" ? put(Object.assign({}, st, { paused: 1, pausedAt: Math.round(store.now()) })) : null;
      case "final": return put({ ph: "final", d: { x: 1 } });
      case "lobby": return put({ ph: "lobby", d: { x: 1 } });
      case "say": return store.set("fx", { id: c.id, type: "say", text: String(c.arg).slice(0, 140) });
      case "reset": for (const k of ["pts", "used", "played", "in", "fx", "btq", "mini"]) store.set(k, null); return put({ ph: "lobby", d: { x: 1 } });
    }
    if (G && G.cmd) G.cmd(st, c.type, c.arg, c.from);
  }

  function voters(st) { const G = E[st.g]; return G && G.voters && ["guess", "repeat", "mission", "answer"].includes(st.ph) ? G.voters(st) : here(st); }
  let beatAt = 0;
  const beat = () => { beatAt = Date.now(); store.set("hb", SV); };                     // signe de vie, lu par le téléphone du maître du jeu
  function tick() {
    if (!active || !store.ready) return;
    if (Date.now() - beatAt > 5000) beat();
    if (DATA().engine && DATA().engine !== me) { active = false; if (api.lost) api.lost(); return; }
    for (const [id, c] of Object.entries(DATA().cmds || {}).sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
      if (seen.has(id)) continue; seen.add(id);
      store.set("cmds/" + id, null); command(Object.assign({ id }, c));
    }
    const st = cur, G = st && E[st.g];
    if (!G || st.paused || ["intro", "scores"].includes(st.ph)) return;
    if (G.tick) G.tick(st);
    if (cur !== st) return;
    if (st.ends && store.now() > st.ends + (G.grace && ["kplay", "stop"].includes(st.ph) ? G.grace : 700)) return G.next(st);          // 0,7 s de marge pour les dernières réponses
    const auto = G.done ? G.done(st) : null, ask = ASK.includes(st.ph);
    if (auto || (auto === null && ask && voters(st).length && voters(st).every((id) => inputs(st.key)[id]))) G.next(st);
  }
  const api = {
    get st() { return active && cur ? cur : DATA().st || { ph: "lobby", d: {} }; },
    get active() { return active; },
    voters,
    find: async () => null,                                // fourni par la TV : cherche un extrait
    mute: (u) => E.blind.mute(u),
    start() { active = true; cur = DATA().st || { ph: "lobby", d: { x: 1 } }; store.set("engine", me); for (const id in DATA().cmds || {}) { seen.add(id); store.set("cmds/" + id, null); } if (!DATA().st || cur.ph === "final" || !pids().length) put({ ph: "lobby", d: { x: 1 } });      /* jamais de reprise sur un ancien podium ou une partie vide */ beat();
      /* horloge dans un « worker » : le jeu continue même si l'onglet de la TV passe à l'arrière-plan */
      try { const w = new Worker(URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0),120)"], { type: "text/javascript" }))); w.onmessage = tick; w.onerror = () => setInterval(tick, 120); } catch (e) { setInterval(tick, 120); } },
    films(list) { films = list; if (active) store.set("films", list.length); },
  };
  return api;
})();
const zoomScale = (st) => {                                // de ×11 à ×1 sur 45 s
  const left = st.ph === "zoom" ? (st.paused ? st.ends - st.pausedAt : st.ends - store.now()) : st.ph === "buzz" ? st.d.left : 0;
  const p = Math.max(0, Math.min(1, left / 45000)); return Math.pow(11, p);
};
