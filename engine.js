/* Guiñote aragonés — motor de reglas e IA.
   Funciona en el navegador (window.Guinote) y en Node (module.exports).
   Reglas según el reglamento de guiñote.org:
   - 40 cartas. Orden: As, 3, Rey, Sota, Caballo, 7, 6, 5, 4, 2. Valores 11/10/4/3/2. 10 de últimas.
   - 6 cartas por jugador, de tres en tres empezando por la derecha de quien reparte. La siguiente es el triunfo (pinta).
   - Reparte siempre quien hizo las diez últimas.
   - Con monte se juega libre. Al ganar baza se roba (primero el ganador); después la pareja ganadora
     puede cambiar el 7 de triunfo por la pinta y cantar (Rey y Sota: 20; de triunfo: 40). Un cante por baza.
   - Arrastre: asistir; si gana el rival, montar; sin palo, fallar (montando si se puede). Si gana el compañero, solo asistir.
   - Partida a 101. Sin 30 tantos de cartas no se gana nunca, aunque los cantes pasen de 101.
     Si las dos parejas pasan de 100, gana la que hizo las diez últimas (con 30 de cartas).
   - De vueltas: gana la primera pareja que llega a 101 y lo declara. Declarar sin tenerlas pierde la partida.
*/
(function (root) {
  'use strict';
  const SUITS = ['oros', 'copas', 'espadas', 'bastos'];
  const NUMS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
  const RANK = { 1: 9, 3: 8, 12: 7, 10: 6, 11: 5, 7: 4, 6: 3, 5: 2, 4: 1, 2: 0 };
  const VAL = { 1: 11, 3: 10, 12: 4, 10: 3, 11: 2 };
  const TARGET = 101, MINCARDS = 30, ULTIMAS = 10;
  const su = c => (c / 10) | 0, nu = c => NUMS[c % 10], rk = c => RANK[nu(c)], pt = c => VAL[nu(c)] || 0;
  const cid = (s, n) => s * 10 + NUMS.indexOf(n);
  const FIG = { 1: 'As', 10: 'Sota', 11: 'Caballo', 12: 'Rey' };
  const cname = c => (FIG[nu(c)] || String(nu(c))) + ' de ' + SUITS[su(c)];
  const SIETE = 6; // índice del 7 en NUMS

  function shuffle(a, rand) { rand = rand || Math.random; for (let i = a.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function mulberry(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const beats = (c, w, T) => su(c) === su(w) ? rk(c) > rk(w) : su(c) === T;
  function trickWinner(trick, T) { let bp = trick[0][0], bc = trick[0][1]; for (let i = 1; i < trick.length; i++) { const [p, c] = trick[i]; if (beats(c, bc, T)) { bp = p; bc = c; } } return [bp, bc]; }
  const mates = (n, p) => n === 4 ? [p, (p + 2) % 4] : [p];

  // ===================== MANO =====================
  function newHand(n, dealer, deck) {
    const hands = Array.from({ length: n }, () => []);
    let k = 0;
    for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const p = (dealer + 1 + i) % n; hands[p].push(deck[k], deck[k + 1], deck[k + 2]); k += 3; }
    const pinta = deck[k];
    const H = {
      n, dealer, trump: su(pinta), hands, stock: deck.slice(k + 1).concat([pinta]),
      trick: [], lead: (dealer + 1) % n, turn: (dealer + 1) % n,
      pts: [0, 0], cante: [0, 0], canted: 0, bazas: [0, 0], last: -1, over: false,
      phase: 'play', win: null, lastTrick: null, events: [],
      played: Array(40).fill(0), revealed: hands.map(() => []), voids: Array(n).fill(0),
    };
    return H;
  }
  const pinta = H => H.stock.length ? H.stock[H.stock.length - 1] : -1;

  function legal(H, p) {
    const h = H.hands[p];
    if (H.stock.length > 0 || H.trick.length === 0) return h.slice();
    const T = H.trump, L = su(H.trick[0][1]);
    const [wp, wc] = trickWinner(H.trick, T);
    const mate = H.n === 4 && wp % 2 === p % 2;
    const same = h.filter(c => su(c) === L);
    if (same.length) {
      if (mate || su(wc) !== L) return same;
      const hi = same.filter(c => rk(c) > rk(wc));
      return hi.length ? hi : same;
    }
    if (mate) return h.slice();
    const tr = h.filter(c => su(c) === T);
    if (!tr.length) return h.slice();
    if (su(wc) === T) { const hi = tr.filter(c => rk(c) > rk(wc)); return hi.length ? hi : h.slice(); }
    return tr;
  }

  function play(H, p, c) {
    if (H.phase !== 'play' || H.turn !== p) return false;
    if (!legal(H, p).includes(c)) return false;
    // inferencias públicas (para la IA): en arrastre, no asistir = fallo de ese palo
    if (!H.stock.length && H.trick.length) {
      const L = su(H.trick[0][1]); const [wp, wc] = trickWinner(H.trick, H.trump);
      const mate = H.n === 4 && wp % 2 === p % 2;
      if (su(c) !== L) { H.voids[p] |= 1 << L; if (!mate && su(c) !== H.trump && su(wc) !== H.trump) H.voids[p] |= 1 << H.trump; }
    }
    const h = H.hands[p]; h.splice(h.indexOf(c), 1);
    H.played[c] = 1; H.revealed[p] = H.revealed[p].filter(x => x !== c);
    H.trick.push([p, c]); H.turn = (p + 1) % H.n;
    if (H.trick.length === H.n) H.phase = 'trick';
    return true;
  }

  // Cierra la baza: suma, roba y abre la ventana de cantes. Devuelve {w, pts, drew}
  function resolveTrick(H) {
    const [w] = trickWinner(H.trick, H.trump); const t = w % 2;
    let s = 0; for (const [, c] of H.trick) s += pt(c);
    H.pts[t] += s; H.bazas[t]++; H.lastTrick = { t: H.trick.slice(), w }; H.trick = [];
    H.lead = H.turn = w; H.last = w;
    if (H.hands.every(h => !h.length)) { H.pts[t] += ULTIMAS; H.over = true; H.phase = 'end'; return { w, pts: s, ultimas: true }; }
    if (H.stock.length) {
      const pc = pinta(H);
      for (let i = 0; i < H.n; i++) { const q = (w + i) % H.n; const c = H.stock.shift(); H.hands[q].push(c); if (c === pc) H.revealed[q].push(c); }
      H.win = { w, team: t, canted: false };
      H.phase = 'window';
      return { w, pts: s, drew: true };
    }
    H.phase = 'play';
    return { w, pts: s };
  }

  function canCambio(H, p) { return H.phase === 'window' && H.win && H.win.team === p % 2 && H.stock.length > 0 && H.hands[p].includes(cid(H.trump, 7)); }
  function canteOpts(H, p) {
    if (H.phase !== 'window' || !H.win || H.win.team !== p % 2 || H.win.canted) return [];
    const r = [], h = H.hands[p];
    for (let s = 0; s < 4; s++) if (!((H.canted >> s) & 1) && h.includes(cid(s, 12)) && h.includes(cid(s, 10))) r.push({ s, v: s === H.trump ? 40 : 20 });
    return r.sort((a, b) => b.v - a.v);
  }
  function doCambio(H, p) {
    if (!canCambio(H, p)) return -1;
    const h = H.hands[p], i = h.indexOf(cid(H.trump, 7)), k = H.stock.length - 1, old = H.stock[k];
    h[i] = old; H.stock[k] = cid(H.trump, 7); if (H.revealed) H.revealed[p].push(old);
    return old;
  }
  function doCante(H, p, s) {
    if (!canteOpts(H, p).some(o => o.s === s)) return 0;
    const v = s === H.trump ? 40 : 20;
    H.canted |= 1 << s; H.cante[p % 2] += v; H.win.canted = true;
    if (H.revealed) for (const n of [12, 10]) { const c = cid(s, n); if (!H.revealed[p].includes(c)) H.revealed[p].push(c); }
    return v;
  }
  function closeWindow(H) { H.win = null; H.phase = 'play'; }

  // ===================== PARTIDA =====================
  function newMatch(n, opts) {
    opts = opts || {};
    const rand = opts.rand || Math.random;
    return { n, scores: [0, 0], cards: [0, 0], vueltas: false, handNo: 0, dealer: (rand() * n) | 0, winner: -1, reason: '', H: null, result: null, reached: -1 };
  }
  function startHand(M, rand) {
    M.handNo++; M.result = null; M.reached = -1;
    M.H = newHand(M.n, M.dealer, shuffle([...Array(40).keys()], rand));
    return M.H;
  }
  const liveTotal = (M, t) => M.scores[t] + M.H.pts[t] + M.H.cante[t];
  const liveCards = (M, t) => M.cards[t] + M.H.pts[t];
  const qualifies = (M, t) => liveTotal(M, t) >= TARGET && liveCards(M, t) >= MINCARDS;

  function handSummary(M) {
    const H = M.H;
    return [0, 1].map(t => ({ cards: H.pts[t], cantes: H.cante[t], hand: H.pts[t] + H.cante[t], total: liveTotal(M, t), cardsTotal: liveCards(M, t), ult: H.last >= 0 && H.last % 2 === t }));
  }
  function setWinner(M, t, reason) {
    M.result = handSummary(M); M.winner = t; M.reason = reason;
    M.scores = [liveTotal(M, 0), liveTotal(M, 1)]; M.cards = [liveCards(M, 0), liveCards(M, 1)];
    M.H.phase = 'end';
  }
  // De vueltas: declarar "¡partida!". Si no se tienen, se pierde.
  function declare(M, t) {
    if (!M.vueltas || M.winner >= 0 || !M.H) return false;
    if (qualifies(M, t)) setWinner(M, t, 'declara'); else setWinner(M, 1 - t, 'falsa');
    return true;
  }
  // Comprueba si alguna pareja llega a 101 de vueltas; autoDeclare(t) indica si esa pareja lo declara sola.
  function checkReach(M, autoDeclare) {
    if (!M.vueltas || M.winner >= 0) return -1;
    for (const t of [0, 1]) if (qualifies(M, t)) { if (M.reached < 0) M.reached = t; if (autoDeclare(t)) { declare(M, t); return t; } }
    return -1;
  }
  // Fin de mano (la mano se ha jugado entera)
  function finishHand(M) {
    const H = M.H;
    M.dealer = H.last >= 0 ? H.last : (M.dealer + 1) % M.n; // reparte quien hizo las últimas
    if (M.winner >= 0) return;
    const res = handSummary(M);
    const elig = [0, 1].map(t => res[t].total >= TARGET && res[t].cardsTotal >= MINCARDS);
    const ult = H.last % 2;
    let w = -1, reason = '';
    if (elig[0] && elig[1]) { w = ult; reason = 'ambas'; }
    else if (elig[0] || elig[1]) { w = elig[0] ? 0 : 1; reason = 'llega'; }
    if (w >= 0) { setWinner(M, w, reason); return; }
    M.result = res;
    M.reason = [0, 1].some(t => res[t].total >= TARGET && res[t].cardsTotal < MINCARDS) ? 'sin30' : 'vueltas';
    M.scores = [res[0].total, res[1].total]; M.cards = [res[0].cardsTotal, res[1].cardsTotal];
    M.vueltas = true;
  }
  function resetMatch(M) { M.scores = [0, 0]; M.cards = [0, 0]; M.vueltas = false; M.handNo = 0; M.winner = -1; M.reason = ''; M.result = null; M.reached = -1; }

  // ===================== IA =====================
  // Política heurística rápida (para simulaciones y nivel fácil)
  function cost(c, T) { return pt(c) * 10 + rk(c) + (su(c) === T ? 60 : 0); }
  function lowest(arr, S, p) {
    const T = S.trump; let b = arr[0], bc = 1e9;
    for (const c of arr) {
      let k = cost(c, T);
      if (S.stock.length && (nu(c) === 12 || nu(c) === 10) && !((S.canted >> su(c)) & 1) && S.hands[p].includes(cid(su(c), nu(c) === 12 ? 10 : 12))) k += 35; // no romper un cante
      if (S.stock.length && c === cid(T, 7) && rk(pinta(S)) > rk(c)) k += 25; // guardar el 7 para el cambio
      if (k < bc) { bc = k; b = c; }
    }
    return b;
  }
  function oppCanBeat(S, p, card) { const rem = S.n - 1 - S.trick.length; for (let i = 1; i <= rem; i++) { const q = (p + i) % S.n; if (q % 2 !== p % 2) for (const c of S.hands[q]) if (beats(c, card, S.trump)) return true; } return false; }
  function isTop(S, c, p) {
    const T = S.trump, s = su(c);
    for (let q = 0; q < S.n; q++) {
      if (q === p) continue; let has = false, hasT = false;
      for (const x of S.hands[q]) { if (su(x) === s) { has = true; if (rk(x) > rk(c)) return false; } if (su(x) === T) hasT = true; }
      if (q % 2 !== p % 2 && s !== T && !has && hasT) return false;
    }
    return true;
  }
  function pol(S, p) {
    const L = legal(S, p); if (L.length === 1) return L[0];
    const T = S.trump, stock = S.stock.length > 0;
    if (!S.trick.length) {
      if (stock) { const nt = L.filter(c => su(c) !== T && pt(c) < 10); return lowest(nt.length ? nt : L, S, p); }
      let best = -1, bc = null;
      for (const c of L) if (su(c) !== T && isTop(S, c, p) && pt(c) + rk(c) > best) { best = pt(c) + rk(c); bc = c; }
      if (bc !== null) return bc;
      const tr = L.filter(c => su(c) === T).sort((a, b) => rk(b) - rk(a));
      if (tr.length >= 2 && isTop(S, tr[0], p)) return tr[0];
      return lowest(L, S, p);
    }
    const [wp, wc] = trickWinner(S.trick, T); const mate = S.n === 4 && wp % 2 === p % 2; const last = S.trick.length === S.n - 1;
    let tp = 0; for (const x of S.trick) tp += pt(x[1]);
    if (mate) {
      if (last || !oppCanBeat(S, p, wc)) { const nt = L.filter(c => su(c) !== T); const pool = nt.length ? nt : L; let b = pool[0]; for (const c of pool) if (pt(c) > pt(b) || (pt(c) === pt(b) && rk(c) < rk(b))) b = c; return b; }
      return lowest(L, S, p);
    }
    const win = L.filter(c => beats(c, wc, T));
    if (win.length) {
      const cw = lowest(win, S, p); const safe = last || !oppCanBeat(S, p, cw); const gain = tp + pt(cw);
      if (!stock) { if (safe || gain >= 10) return cw; }
      else if ((safe && (gain >= 4 || su(cw) !== T)) || gain >= 11) return cw;
    }
    return lowest(L, S, p);
  }
  function botWindow(H, p) { // decisiones de cambio y cante de una máquina
    const out = [];
    if (canCambio(H, p) && rk(pinta(H)) > RANK[7]) out.push({ k: 'cambio', old: doCambio(H, p) });
    const o = canteOpts(H, p); if (o.length) { doCante(H, p, o[0].s); out.push({ k: 'cante', s: o[0].s, v: o[0].v }); }
    return out;
  }

  // ---- simulación rápida de una mano ----
  function simState(H, M) {
    return {
      n: H.n, trump: H.trump, hands: H.hands.map(h => h.slice()), stock: H.stock.slice(), trick: H.trick.map(x => x.slice()),
      turn: H.turn, pts: H.pts.slice(), cante: H.cante.slice(), canted: H.canted, last: H.last, over: false, phase: 'play', win: null,
      base: M ? M.scores.slice() : [0, 0], bcards: M ? M.cards.slice() : [0, 0], vueltas: !!(M && M.vueltas), reached: -1,
    };
  }
  function simReach(S) {
    if (!S.vueltas || S.reached >= 0) return;
    for (const t of [0, 1]) if (S.base[t] + S.pts[t] + S.cante[t] >= TARGET && S.bcards[t] + S.pts[t] >= MINCARDS) { S.reached = t; return; }
  }
  function simResolve(S) {
    const [w] = trickWinner(S.trick, S.trump); const t = w % 2; let s = 0;
    for (const x of S.trick) s += pt(x[1]);
    S.pts[t] += s; S.trick = []; S.turn = w; S.last = w;
    if (S.hands.every(h => !h.length)) { S.pts[t] += ULTIMAS; S.over = true; simReach(S); return; }
    simReach(S); if (S.reached >= 0) return;
    if (S.stock.length) {
      for (let i = 0; i < S.n; i++) S.hands[(w + i) % S.n].push(S.stock.shift());
      S.phase = 'window'; S.win = { team: t, canted: false };
      for (const q of mates(S.n, w)) botWindow(S, q);
      S.phase = 'play'; S.win = null; simReach(S);
    }
  }
  function simPlay(S, p, c) { const h = S.hands[p]; h.splice(h.indexOf(c), 1); S.trick.push([p, c]); S.turn = (p + 1) % S.n; }
  function rollout(S) {
    let guard = 0;
    while (!S.over && S.reached < 0 && guard++ < 300) {
      if (S.trick.length === S.n) { simResolve(S); continue; }
      simPlay(S, S.turn, pol(S, S.turn));
    }
  }
  function evaluate(S, t) {
    const tot = [0, 1].map(x => S.base[x] + S.pts[x] + S.cante[x]);
    let out = 0;
    if (S.reached >= 0) out = S.reached === t ? 1 : -1;
    else if (S.over) {
      const el = [0, 1].map(x => tot[x] >= TARGET && S.bcards[x] + S.pts[x] >= MINCARDS);
      if (el[0] && el[1]) out = S.last % 2 === t ? 1 : -1; else if (el[t]) out = 1; else if (el[1 - t]) out = -1;
    }
    return (tot[t] - tot[1 - t]) + (S.vueltas ? 150 : 60) * out;
  }
  // Reparte al azar lo que p no ve, respetando lo conocido (cartas jugadas, cantes, cambios, fallos)
  function determinize(H, p, M, rand) {
    const n = H.n, mine = new Set(H.hands[p]), pc = pinta(H);
    const known = new Set();
    for (let q = 0; q < n; q++) if (q !== p) for (const c of H.revealed[q]) known.add(c);
    const pool = [];
    for (let c = 0; c < 40; c++) if (!H.played[c] && !mine.has(c) && c !== pc && !known.has(c)) pool.push(c);
    for (const [, c] of H.trick) { const i = pool.indexOf(c); if (i >= 0) pool.splice(i, 1); }
    shuffle(pool, rand);
    const S = simState(H, M);
    const qs = []; for (let q = 0; q < n; q++) if (q !== p) qs.push(q);
    qs.sort((a, b) => popc(H.voids[b]) - popc(H.voids[a]));
    for (const q of qs) {
      const h = H.revealed[q].filter(c => H.hands[q].includes(c));
      let need = H.hands[q].length - h.length;
      for (let i = 0; i < pool.length && need > 0;) { const c = pool[i]; if (!((H.voids[q] >> su(c)) & 1)) { h.push(c); pool.splice(i, 1); need--; } else i++; }
      while (need > 0 && pool.length) { h.push(pool.pop()); need--; }
      S.hands[q] = h;
    }
    S.stock = pool.slice(0, Math.max(0, H.stock.length - 1)); if (pc >= 0) S.stock.push(pc);
    return S;
  }
  function popc(x) { let k = 0; while (x) { k += x & 1; x >>= 1; } return k; }

  const LEVELS = {
    facil: { iters: 0, blunder: 0.3 },
    normal: { iters: 24, ms: 120 },
    dificil: { iters: 500, ms: 550 },
  };
  function botPlay(H, p, M, level, rand) {
    rand = rand || Math.random;
    const L = legal(H, p); if (L.length === 1) return L[0];
    const cfg = LEVELS[level] || LEVELS.normal;
    if (!cfg.iters) {
      if (rand() < cfg.blunder) return L[(rand() * L.length) | 0];
      return pol(determinize(H, p, M, rand), p);
    }
    const t = p % 2, sc = new Float64Array(L.length), t0 = Date.now();
    let k = 0;
    while (k < cfg.iters && (k < 8 || Date.now() - t0 < cfg.ms)) {
      const D = determinize(H, p, M, rand);
      for (let i = 0; i < L.length; i++) {
        const S = { ...D, hands: D.hands.map(h => h.slice()), stock: D.stock.slice(), trick: D.trick.map(x => x.slice()), pts: D.pts.slice(), cante: D.cante.slice() };
        simPlay(S, p, L[i]); rollout(S); sc[i] += evaluate(S, t);
      }
      k++;
    }
    let bi = 0; for (let i = 1; i < L.length; i++) if (sc[i] > sc[bi]) bi = i;
    return L[bi];
  }

  const api = {
    SUITS, NUMS, TARGET, MINCARDS, ULTIMAS, su, nu, rk, pt, cid, cname, FIG, shuffle, mulberry, beats, trickWinner, mates,
    newHand, pinta, legal, play, resolveTrick, canCambio, canteOpts, doCambio, doCante, closeWindow,
    newMatch, startHand, liveTotal, liveCards, qualifies, declare, checkReach, finishHand, resetMatch, handSummary,
    botPlay, botWindow, pol, determinize, LEVELS,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Guinote = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
