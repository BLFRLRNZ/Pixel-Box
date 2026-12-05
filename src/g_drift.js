// ===================== PIXEL DRIFT =====================
// Derapate a punti viste dall'alto. La mappa è a pixel (10 per metro) e gira sotto l'auto: lo schermo guarda sempre dove l'auto sta andando,
// così il muso di traverso si vede. Auto, coni e alberi sono pile di fette orizzontali disegnate una sull'altra (danno il volume senza 3D vero).
// Le due auto sono inventate, come i loro nomi.
GAMES.push((() => {
const PXM = 10, TS = 512;                    // punti della mappa per metro; lato di un riquadro di mappa
const lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const angd = a => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };   // un angolo riportato tra -180° e 180°
const LS = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v === null ? d : v; } catch (e) { return d; } };
const salvaLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

// ---------- il carattere, 5×7 punti ----------
const F57 = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 14], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31], '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31], '3': [30, 1, 1, 14, 1, 1, 30],
  '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14], '6': [14, 16, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8], '8': [14, 17, 17, 14, 17, 17, 14], '9': [14, 17, 17, 15, 1, 1, 14],
  ' ': [0, 0, 0, 0, 0, 0, 0], '!': [4, 4, 4, 4, 4, 0, 4], '.': [0, 0, 0, 0, 0, 12, 12], ':': [0, 12, 12, 0, 12, 12, 0], '-': [0, 0, 0, 31, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0],
  '/': [1, 1, 2, 4, 8, 16, 16], '?': [14, 17, 1, 2, 4, 0, 4], 'x': [0, 0, 17, 10, 4, 10, 17], '<': [2, 4, 8, 16, 8, 4, 2], '>': [8, 4, 2, 1, 2, 4, 8], '=': [0, 0, 31, 0, 31, 0, 0],
  'Ù': [8, 4, 17, 17, 17, 17, 14], 'À': [8, 4, 14, 17, 31, 17, 17], 'È': [8, 4, 31, 16, 30, 16, 31], "'": [4, 4, 8, 0, 0, 0, 0], '°': [12, 18, 18, 12, 0, 0, 0], ',': [0, 0, 0, 0, 12, 4, 8], 'É': [2, 4, 31, 16, 30, 16, 31]
};
function txt(c, s, x, y, k, col, al, om) {   // k: punti veri per punto del carattere; al: 0 da sinistra, 1 centrato, 2 da destra; om: con l'ombra
  s = String(s); const wd = (s.length * 6 - 1) * k;
  x = Math.round(al === 1 ? x - wd / 2 : al === 2 ? x - wd : x); y = Math.round(y);
  for (let pass = om ? 0 : 1; pass < 2; pass++) {
    c.fillStyle = pass ? col : 'rgba(0,0,0,0.6)'; const o = pass ? 0 : k;
    for (let n = 0; n < s.length; n++) { const g = F57[s[n]] || F57['?']; for (let r = 0; r < 7; r++) for (let i = 0; i < 5; i++) if (g[r] & (16 >> i)) c.fillRect(x + o + (n * 6 + i) * k, y + o + r * k, k, k); }
  }
}
const kFit = (s, kmax, maxW) => Math.max(1, Math.min(kmax, Math.floor(maxW / (String(s).length * 6 - 1))));
const fmtT = (s, dec) => { s = Math.floor(s * 10 + 1e-6) / 10; const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + (dec ? r.toFixed(1) : String(Math.floor(r))); };
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, t, b) => { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; };

// ---------- FISICA ----------
// Le due auto. Misure in metri e secondi.
//  spinta: accelerazione massima (limite di trazione) · pot: potenza per chilo (oltre una certa velocità la spinta cala) · cx: resistenza dell'aria
//  grip: tenuta di lato delle gomme · picco: angolo oltre il quale le gomme scivolano · scivola: quanta tenuta resta quando scivolano · gasGrip: quanta ne resta col gas giù
//  gasDer: spinta in più a ruote che slittano. Gas e tenuta sono tarati perché, col gas giù, a ogni posizione della leva corrisponda una derapata stabile:
//  leva a metà = poco angolo, veloce e larga; leva in fondo = tanto angolo, e l'auto rallenta e stringe
//  raggio: raggio minimo di sterzata · k0: quanto il muso può girare oltre la tenuta, in presa · kGas, kMano: lo stesso col gas a fondo e col freno a mano
//  giroMax: giri del muso al massimo (rad/s) · tau: prontezza della rotazione · ang: angolo di derapata che l'auto tiene da sola (a bassa e ad alta velocità)
//  mezzaL, mezzaW: ingombro per gli urti
const AUTO = [
  { nome: 'KAMINARI GT', sotto: 'COUPÉ BITURBO: PESANTE E POTENTE', voti: [5, 2, 4],
    spinta: 6.6, pot: 150, cx: 0.0012, rotol: 0.25, motore: 1.3, freno: 10.5, retro: 4, vRetro: 9, grip: 10.5, picco: 0.13, scivola: 0.86, gasGrip: 0.87, gasDer: 1.0, manoGrip: 0.5, manoFreno: 3.2,
    raggio: 6.2, k0: 1.2, kGas: 2.3, kMano: 2.6, giroMax: 2.3, tau: 0.15, angBasso: 1.2, angAlto: 0.96, mezzaL: 2.3, mezzaW: 0.98, voce: [46, 150, 'sawtooth'], turbo: 1 },
  { nome: 'FURETTO', sotto: 'LEGGERA E NERVOSA: GIRA IN UN FAZZOLETTO', voti: [3, 5, 5],
    spinta: 5.3, pot: 88, cx: 0.00118, rotol: 0.25, motore: 1.1, freno: 10.5, retro: 4, vRetro: 9, grip: 10.0, picco: 0.14, scivola: 0.88, gasGrip: 0.87, gasDer: 1.15, manoGrip: 0.5, manoFreno: 3.0,
    raggio: 5.2, k0: 1.25, kGas: 2.0, kMano: 2.8, giroMax: 2.8, tau: 0.1, angBasso: 1.3, angAlto: 1.08, mezzaL: 2.0, mezzaW: 0.86, voce: [68, 215, 'square'], turbo: 0 }
];
// Un passo dell'auto. c: { x, y, vx, vy, a, w } (a: direzione del muso, cresce girando a destra) · inp: { st, gas, freno, mano } · mu: tenuta del fondo (1 asfalto)
// Ritorna l'angolo di derapata: quanto la corsa è spostata rispetto al muso (negativo quando il muso punta a destra della corsa).
function passoAuto(c, P, inp, mu, dt, erba) {
  const ca = Math.cos(c.a), sa = Math.sin(c.a);
  const u = c.vx * ca + c.vy * sa, w = -c.vx * sa + c.vy * ca, sp = Math.hypot(c.vx, c.vy);   // velocità in avanti e di lato (verso destra)
  const beta = sp > 0.8 ? Math.atan2(w, Math.abs(u) + 0.4) : 0;
  const gG = P.grip * mu;
  // le gomme, di lato: fino all'angolo di picco tengono sempre di più, oltre scivolano
  const x = w / (P.picco * Math.max(sp, 6)), ax = Math.abs(x);
  const T = ax <= 1 ? Math.sin(ax * Math.PI / 2) : P.scivola + (1 - P.scivola) * Math.exp(-(ax - 1) * (ax - 1) / 2.2);
  const aLat = -Math.sign(x) * gG * T * (inp.mano ? P.manoGrip : 1) * (1 - (1 - P.gasGrip) * inp.gas * Math.min(1, ax));
  // in avanti: motore, aria, freni
  let aLon = -(P.cx * u * Math.abs(u)) - (Math.abs(u) > 0.3 ? P.rotol * Math.sign(u) : 0) - (erba ? erba * Math.max(-1, Math.min(1, u / 8)) : 0);   // erba e sabbia frenano di più quanto più si va forte (da fermi se ne esce)
  if (inp.freno > 0) aLon -= u > 0.6 ? inp.freno * P.freno * mu : (u > -P.vRetro ? inp.freno * P.retro : 0);
  else if (inp.gas > 0) aLon += inp.gas * Math.min(P.spinta * mu, P.pot / Math.max(Math.abs(u), 3)) * (1 + (P.gasDer - 1) * sstep(0.8, 1.6, ax));
  else aLon -= Math.max(-1, Math.min(1, u)) * P.motore;
  let axw = ca * aLon - sa * aLat, ayw = sa * aLon + ca * aLat;
  if (inp.mano && sp > 0.2) { const k = P.manoFreno * mu / sp; axw -= c.vx * k; ayw -= c.vy * k; }   // ruote dietro bloccate: frena lungo la corsa
  c.vx += axw * dt; c.vy += ayw * dt;
  if (!inp.gas && !inp.freno && Math.hypot(c.vx, c.vy) < 0.25) { c.vx = 0; c.vy = 0; }
  // il muso: quanto in fretta può girare
  const s = inp.st, as = Math.abs(s);
  let wMax = Math.min(Math.abs(u) / P.raggio, P.k0 * gG / Math.max(sp, 1));
  if (u > -1) {   // col gas a fondo o col freno a mano il retrotreno parte: il muso gira più in fretta di quanto la corsa possa seguirlo
    const forza = Math.max(inp.mano ? 1 : 0, inp.gas), wSl = Math.min(P.giroMax, (inp.mano ? P.kMano : P.kGas) * gG / Math.max(sp, 5));
    if (wSl > wMax) wMax += (wSl - wMax) * forza * Math.max(sstep(0.45, 0.9, as), sstep(0.1, 0.25, Math.abs(beta)));
  }
  let wT = s * wMax * (u < -0.5 ? -1 : 1);
  // l'auto tiene da sola un angolo massimo: più sterzo non la fa girare su se stessa (col freno a mano tirato sì)
  if (sp > 1 && !inp.mano) {
    const oV = (c.vx * ayw - c.vy * axw) / (sp * sp), lim = lerp(P.angBasso, P.angAlto, sstep(5, 15, sp));
    if (s * beta < 0) {   // sterzo dalla parte della derapata: più è di traverso meno gira ancora, così ogni posizione della leva ha il suo angolo
      const r = Math.min(1, Math.abs(beta) / lim), tieni = sstep(0.8, 1, r);
      wT = wT * (1 - 0.55 * Math.pow(r, 1.3)) * (1 - tieni) + oV * tieni;
    }
    const fuori = beta - Math.max(-lim, Math.min(lim, beta)); if (fuori) wT += 4 * fuori;
  }
  c.w += (wT - c.w) * (1 - Math.exp(-dt / P.tau));
  c.a += c.w * dt;
  c.x += c.vx * dt; c.y += c.vy * dt;
  return beta;
}

// ---------- modelli a strati ----------
// Un modello è una pila di fette orizzontali, una ogni 10 cm. pal: per ogni colore [r, g, b, luce sopra, luce di fianco].
function pila(NX, NY, NZ, riempi, pal, passo) {
  const v = new Uint8Array(NX * NY * NZ), I = (x, y, z) => (z * NY + y) * NX + x;
  const M = { NX, NY, NZ,
    set(x, y, z, c) { if (x >= 0 && x < NX && y >= 0 && y < NY && z >= 0 && z < NZ) v[I(x, y, z)] = c; },
    get(x, y, z) { return x >= 0 && x < NX && y >= 0 && y < NY && z >= 0 && z < NZ ? v[I(x, y, z)] : 0; },
    box(x0, x1, y0, y1, z0, z1, c) { for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) M.set(x, y, z, c); } };
  riempi(M);
  // le facce in vista dall'alto sono chiare, i fianchi più scuri; più in basso, più scuro
  const fette = [], ombra = document.createElement('canvas'); ombra.width = NX; ombra.height = NY;
  const og = ombra.getContext('2d'), od = og.createImageData(NX, NY);
  for (let z = 0; z < NZ; z++) {
    let pieno = false; const cv = document.createElement('canvas'); cv.width = NX; cv.height = NY;
    const g = cv.getContext('2d'), d = g.createImageData(NX, NY);
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const c = v[I(x, y, z)]; if (!c) continue; pieno = true;
      const p = pal[c] || [255, 0, 255], sopra = z === NZ - 1 || !v[I(x, y, z + 1)], k = (sopra ? p[3] || 1.06 : p[4] || 0.74) * (0.82 + 0.18 * z / Math.max(1, NZ - 1)), o = (y * NX + x) * 4;
      d.data[o] = Math.min(255, p[0] * k); d.data[o + 1] = Math.min(255, p[1] * k); d.data[o + 2] = Math.min(255, p[2] * k); d.data[o + 3] = 255; od.data[o + 3] = 255;
    }
    g.putImageData(d, 0, 0); fette.push(pieno ? cv : null);
  }
  og.putImageData(od, 0, 0);
  return { NX, NY, NZ, fette, ombra, passo: passo || 1 };
}
const K = { CORPO: 1, KIT: 2, VETRO: 3, GOMMA: 4, CERCHIO: 5, FARO: 6, STOP: 7, ACC: 8, NERO: 9, CARB: 10, CROMO: 11, RADIO: 12, GIUNTO: 13 };
// La scocca: un profilo di fianco (altezza del tetto lungo l'auto), una pianta (mezza larghezza in basso) e un abitacolo più stretto sopra la cintura.
function scocca(M, D) {
  const cy = (M.NY - 1) / 2, dentro = (y, hw) => Math.abs(y - cy) <= hw - 0.5 + 1e-6;
  for (let xr = 0; xr < D.L; xr++) {
    const top = D.prof(xr), x = D.x0 + xr;
    for (let z = 2; z <= top; z++) {
      const hw = z <= D.cint ? D.hb(xr) - (z === D.cint || z === 2 ? 0.5 : 0) : D.hc(z);
      for (let y = 0; y < M.NY; y++) if (dentro(y, hw)) M.set(x, y, z, K.CORPO);
    }
  }
  // i vetri: tutto ciò che dell'abitacolo si vede sotto il tetto, tranne i montanti
  for (let z = D.cint + 1; z < D.tetto; z++) for (let xr = 0; xr < D.L; xr++) for (let y = 0; y < M.NY; y++) {
    const x = D.x0 + xr; if (M.get(x, y, z) !== K.CORPO) continue;
    if (M.get(x, y, z + 1) && M.get(x - 1, y, z) && M.get(x + 1, y, z) && M.get(x, y - 1, z) && M.get(x, y + 1, z)) continue;
    const bordo = Math.abs(y - cy) > D.hc(z) - 1.5 + 1e-6, top = D.prof(xr), pend = top < D.tetto;
    if (pend && bordo && z >= top - (xr < D.L / 2 ? D.montDietro : 0)) continue;
    if (!pend && bordo && D.montanti.includes(xr)) continue;
    M.set(x, y, z, K.VETRO);
  }
  // i passaruota: un arco scavato nel fianco, con il parafango allargato sopra
  for (const a of D.assi) for (let xr = a - 6; xr <= a + 6; xr++) for (let z = 1; z <= 8; z++) {
    const d = Math.hypot(xr - a, z - 2.6), x = D.x0 + xr;
    for (const lato of [-1, 1]) {
      const yb = lato < 0 ? Math.ceil(cy - D.hb(a) + 0.5 - 1e-6) : Math.floor(cy + D.hb(a) - 0.5 + 1e-6);   // la fila del fianco
      if (d <= D.arco) { for (let k = 0; k < 4; k++) M.set(x, yb - lato * k, z, 0); M.set(x, yb + lato, z, 0); }
      else if (d <= D.arco + 1.5 && z >= 2 && z <= 7) M.set(x, yb + lato, z, D.parafango);
    }
  }
}
function autoGT(M) {   // KAMINARI GT: coupé grossa, coda alta, alettone alto su due sostegni
  const x0 = 2, L = 47, cy = (M.NY - 1) / 2, ay = d => [Math.round(cy - d), Math.round(cy + d)];
  const D = { x0, L, cint: 8, tetto: 12, assi: [10, 37], arco: 4.3, parafango: K.CORPO, montDietro: 1, montanti: [20, 21],
    prof: xr => xr <= 1 ? 7 : xr <= 8 ? 8 : xr <= 15 ? 8 + Math.round((xr - 8) * 4 / 7) : xr <= 26 ? 12 : xr <= 32 ? 12 - Math.round((xr - 26) * 4 / 6) : xr <= 38 ? 8 : xr <= 43 ? 7 : 50 - xr,
    hb: xr => xr >= 46 ? 8 : xr >= 44 ? 9 : xr <= 0 ? 9 : 10, hc: z => z <= 9 ? 8 : z <= 11 ? 7 : 6 };
  scocca(M, D);
  const X = xr => x0 + xr;
  // riga di vernice fuori asse, dal muso alla coda
  for (let xr = 0; xr < L; xr++) for (const y of [7, 8, 10]) { const z = D.prof(xr); if (M.get(X(xr), y, z) === K.CORPO && !M.get(X(xr), y, z + 1)) M.set(X(xr), y, z, K.ACC); }
  // muso: presa d'aria con lo scambiatore, fari, lama sotto il paraurti, gancio di traino
  for (let y = 0; y < M.NY; y++) { const d = Math.abs(y - cy);
    if (d <= 5.5) { M.set(X(46), y, 2, K.NERO); M.set(X(46), y, 3, d <= 3.5 ? K.RADIO : K.NERO); M.set(X(45), y, 2, K.NERO); }
    if (d >= 5.5 && d <= 8.5) { M.set(X(45), y, 5, K.FARO); M.set(X(44), y, 6, K.FARO); if (d <= 7.5) M.set(X(46), y, 4, K.FARO); }
    if (d <= 9.5) for (let xr = 43; xr <= 47; xr++) if (xr <= 46 || d <= 8.5) M.set(X(xr), y, 1, K.KIT);
    if (d <= 7.5) for (let xr = 0; xr <= 3; xr++) M.set(X(xr), y, 1, d === 1.5 || d === 4.5 ? K.NERO : K.KIT);     // estrattore
    if (d <= 8.5) M.set(X(0), y, 7, K.STOP); if (d >= 5.5 && d <= 8.5) M.set(X(0), y, 6, K.STOP);                   // una barra di luce a tutta larghezza
    if (d === 2.5) M.set(X(0), y, 2, K.CROMO);                                                                         // due scarichi al centro
    if (d >= 3.5 && d <= 4.5) for (let xr = 35; xr <= 38; xr++) M.set(X(xr), y, 8, K.NERO);                             // sfoghi sul cofano
  }
  M.set(X(47), Math.round(cy + 6), 2, K.ACC); M.set(X(48), Math.round(cy + 6), 2, K.ACC);
  for (let xr = 15; xr <= 32; xr++) for (const y of ay(9.5)) { M.set(X(xr), y, 1, K.KIT); M.set(X(xr), y, 2, K.KIT); }   // minigonne
  for (const y of ay(9.5)) M.set(X(31), y, 9, K.CORPO); for (const y of ay(10.5)) M.set(X(31), y, 9, K.NERO);            // specchietti
  // alettone: due sostegni, la pala in carbonio, le paratie col colore d'accento
  for (const y of ay(5.5)) for (let z = 9; z <= 13; z++) M.set(X(3), y, z, K.CARB);
  for (let y = 1; y <= M.NY - 2; y++) { for (let xr = -1; xr <= 5; xr++) M.set(X(xr), y, 14, xr === 5 ? K.CARB : K.CORPO); M.set(X(-1), y, 13, K.CARB); }
  for (const y of [1, M.NY - 2]) for (let xr = -1; xr <= 6; xr++) for (let z = 12; z <= 14; z++) M.set(X(xr), y, z, K.ACC);
  // giunture: cofano, baule, tetto
  for (let y = 3; y <= M.NY - 4; y++) { for (const xr of [33, 4]) if (M.get(X(xr), y, D.prof(xr)) === K.CORPO) M.set(X(xr), y, D.prof(xr), K.GIUNTO); }
}
function autoFuretto(M) {   // FURETTO: tre porte squadrata e leggera, cofano nero, parafanghi neri avvitati, codina alzata
  const x0 = 2, L = 41, cy = (M.NY - 1) / 2, ay = d => [Math.round(cy - d), Math.round(cy + d)];
  const D = { x0, L, cint: 8, tetto: 12, assi: [7, 32], arco: 3.8, parafango: K.NERO, montDietro: 0, montanti: [15],
    prof: xr => xr === 0 ? 7 : xr === 1 ? 9 : xr <= 9 ? 8 + Math.round((xr - 1) * 4 / 9) : xr <= 20 ? 12 : xr <= 25 ? 12 - Math.round((xr - 20) * 4 / 5) : xr <= 31 ? 8 : xr <= 39 ? 7 : 6,
    hb: xr => xr <= 0 ? 8 : 8.5, hc: z => z <= 10 ? 7.5 : 6.5 };
  scocca(M, D);
  const X = xr => x0 + xr;
  for (let xr = 26; xr <= 38; xr++) for (let y = 0; y < M.NY; y++) { const z = D.prof(xr); if (Math.abs(y - cy) <= 6 && M.get(X(xr), y, z) === K.CORPO && !M.get(X(xr), y, z + 1)) M.set(X(xr), y, z, K.CARB); }   // cofano in carbonio
  for (let y = 0; y < M.NY; y++) { const d = Math.abs(y - cy);
    if (d <= 4) { M.set(X(40), y, 4, K.NERO); M.set(X(40), y, 5, K.NERO); M.set(X(40), y, 3, d <= 2 ? K.RADIO : K.NERO); }             // calandra
    if (d >= 5 && d <= 7) { M.set(X(40), y, 5, K.FARO); M.set(X(40), y, 6, K.FARO); M.set(X(39), y, 7, K.FARO); }                       // fari rettangolari
    if (d <= 8) for (let xr = 38; xr <= 41; xr++) { M.set(X(xr), y, 1, K.KIT); if (xr >= 40) M.set(X(xr), y, 2, d >= 6 ? K.ACC : K.KIT); }   // labbro davanti
    if (d >= 4 && d <= 7) { M.set(X(0), y, 6, K.STOP); M.set(X(0), y, 7, K.STOP); }
    if (d <= 7) M.set(X(0), y, 1, K.KIT);
    if (y - cy === 5) M.set(X(0), y, 2, K.CROMO);                                                                                        // uno scarico solo, a destra
  }
  for (let xr = 3; xr <= 36; xr++) for (const y of ay(8)) if (M.get(X(xr), y, 5) === K.CORPO) M.set(X(xr), y, 5, K.ACC);                   // fascia sul fianco
  for (let xr = 11; xr <= 28; xr++) for (const y of ay(8)) { M.set(X(xr), y, 1, K.KIT); M.set(X(xr), y, 2, K.KIT); }
  for (const y of ay(8)) M.set(X(24), y, 9, K.CORPO); for (const y of ay(9)) M.set(X(24), y, 9, K.NERO);
  // codina e alettone basso
  for (const y of ay(4)) for (let z = 10; z <= 11; z++) M.set(X(1), y, z, K.CARB);
  for (let y = 1; y <= M.NY - 2; y++) for (let xr = -1; xr <= 3; xr++) M.set(X(xr), y, 12, xr === 3 ? K.CARB : K.CORPO);
  for (const y of [1, M.NY - 2]) for (let xr = -1; xr <= 3; xr++) for (let z = 10; z <= 12; z++) M.set(X(xr), y, z, K.ACC);
  for (let y = 3; y <= M.NY - 4; y++) if (M.get(X(10), y, 12) === K.CORPO) M.set(X(10), y, 12, K.GIUNTO);
}
function ruota(M) {   // una ruota: battistrada scuro, cerchio colorato sulle due facce
  const r = M.NZ / 2, cx = (M.NX - 1) / 2;
  for (let z = 0; z < M.NZ; z++) for (let x = 0; x < M.NX; x++) {
    const d = Math.hypot((x - cx) * (M.NZ / M.NX), z - r + 0.5); if (d > r) continue;
    for (let y = 0; y < M.NY; y++) M.set(x, y, z, (y === 0 || y === M.NY - 1) && d <= r * 0.62 ? (d <= r * 0.2 ? K.NERO : K.CERCHIO) : K.GOMMA);
  }
}
// i colori della carrozzeria: [nome, vernice, accento]
const COLORI = [['BIANCO', '#e8eaee', '#e0483c'], ['GRIGIO', '#5d6470', '#ffd23f'], ['BLU', '#2f6fd8', '#f2f2f2'], ['ROSSO', '#d83a34', '#f2f2f2'], ['GIALLO', '#f2c230', '#22242a'],
  ['VIOLA', '#8a4fd8', '#58e0c0'], ['VERDE', '#3fae5a', '#f2f2f2'], ['NERO', '#2a2c33', '#ff5fa8'], ['ARANCIO', '#f07a28', '#22242a'], ['CELESTE', '#6fc7e8', '#e0483c']];
const FUMI = [['BIANCO', '#eeeeee'], ['ROSA', '#ff8ac4'], ['AZZURRO', '#7fd0ff'], ['VERDE', '#8fe07a'], ['VIOLA', '#c59bff'], ['GIALLO', '#ffe066'], ['ROSSO', '#ff7a6a']];
const MODELLI = {};
function modelloAuto(tipo, col) {
  const key = tipo + ':' + col; if (MODELLI[key]) return MODELLI[key];
  const [, vern, acc] = COLORI[col], pal = [];
  pal[K.CORPO] = [...hex(vern), 1.08, 0.74]; pal[K.KIT] = [44, 46, 52, 1.0, 0.8]; pal[K.VETRO] = [56, 78, 108, 1.25, 0.62]; pal[K.GOMMA] = [30, 31, 35, 1.1, 0.85];
  pal[K.CERCHIO] = [...hex(acc), 1.0, 0.95]; pal[K.FARO] = [255, 226, 110, 1, 1]; pal[K.GIUNTO] = [...hex(vern), 0.84, 0.7]; pal[K.STOP] = [240, 48, 44, 1, 0.95]; pal[K.ACC] = [...hex(acc), 1.05, 0.8];
  pal[K.NERO] = [22, 23, 27, 1, 0.9]; pal[K.CARB] = [50, 52, 60, 1.08, 0.72]; pal[K.CROMO] = [200, 205, 214, 1, 0.9]; pal[K.RADIO] = [150, 158, 170, 1, 0.9];
  const m = tipo === 0
    ? { corpo: pila(52, 24, 15, autoGT, pal), ruota: pila(7, 3, 7, ruota, pal), ruote: [[-1.35, -0.85, 0], [-1.35, 0.85, 0], [1.35, -0.85, 1], [1.35, 0.85, 1]] }
    : { corpo: pila(46, 21, 13, autoFuretto, pal), ruota: pila(6, 3, 6, ruota, pal), ruote: [[-1.25, -0.72, 0], [-1.25, 0.72, 0], [1.25, -0.72, 1], [1.25, 0.72, 1]] };
  return MODELLI[key] = m;
}
// coni, gomme, barili, alberi
let OGG = null;
function oggetti() {
  if (OGG) return OGG;
  const disco = (M, z, r, c, cx, cy) => { for (let y = 0; y < M.NY; y++) for (let x = 0; x < M.NX; x++) if (Math.hypot(x - cx, y - cy) <= r) M.set(x, y, z, c); };
  const cono = pila(7, 7, 8, M => { M.box(0, 6, 0, 6, 0, 0, 1); for (const [x, y] of [[0, 0], [6, 0], [0, 6], [6, 6]]) M.set(x, y, 0, 0);
    for (let z = 1; z < 8; z++) disco(M, z, z < 3 ? 2.3 : z < 6 ? 1.5 : 0.6, z === 3 || z === 4 ? 2 : 1, 3, 3); }, [null, [240, 110, 30, 1.05, 0.8], [240, 240, 235, 1, 0.85]]);
  const gomme = pila(9, 9, 7, M => { for (let z = 0; z < 7; z++) disco(M, z, 4.2, z % 2 ? 2 : 1, 4, 4); disco(M, 6, 1.6, 0, 4, 4); }, [null, [28, 29, 33, 1.5, 0.9], [46, 48, 55, 1.5, 0.9]]);
  const barile = pila(8, 8, 9, M => { for (let z = 0; z < 9; z++) disco(M, z, 3.6, z >= 3 && z <= 5 ? 2 : 1, 3.5, 3.5); }, [null, [216, 68, 60, 1.05, 0.8], [236, 236, 232, 1, 0.85]]);
  const albero = (R, seme) => pila(R * 2 + 1, R * 2 + 1, 9, M => { const r = rng(seme), prof = [0.55, 0.8, 0.95, 1, 0.95, 0.85, 0.7, 0.5, 0.28];
    for (let z = 0; z < 9; z++) for (let y = 0; y < M.NY; y++) for (let x = 0; x < M.NX; x++) if (Math.hypot(x - R, y - R) <= R * prof[z] - (r() < 0.22 ? 1.2 : 0)) M.set(x, y, z, z > 5 ? 3 : z > 2 ? 2 : 1); },
    [null, [34, 96, 46, 1, 0.9], [48, 122, 54, 1, 0.9], [72, 152, 64, 1, 0.92]], 3);
  const cesp = pila(11, 11, 4, M => { const r = rng(9); for (let z = 0; z < 4; z++) for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) if (Math.hypot(x - 5, y - 5) <= [5, 4.6, 3.6, 2.2][z] - (r() < 0.2 ? 1 : 0)) M.set(x, y, z, z > 1 ? 2 : 1); },
    [null, [44, 112, 50, 1, 0.9], [66, 142, 60, 1, 0.92]], 2);
  return OGG = { cono, gomme, barile, alberi: [albero(15, 1), albero(19, 2), albero(12, 3)], cesp };
}

// ---------- piste ----------
// Una pista si disegna a "tartaruga": dritti ['d', metri] e curve ['c', raggio, gradi] (gradi > 0: a destra). Un punto per metro; q: di quale tratto fa parte.
function percorso(x, y, h, segs) {
  const out = []; let s = 0;
  for (let q = 0; q < segs.length; q++) {
    const sg = segs[q];
    if (sg[0] === 'd') { const n = Math.max(1, Math.round(sg[1])), dl = sg[1] / n; for (let i = 0; i < n; i++) { out.push({ x, y, h, s, k: 0, q }); x += Math.cos(h) * dl; y += Math.sin(h) * dl; s += dl; } }
    else { const R = sg[1], ang = sg[2] * Math.PI / 180, len = Math.abs(ang) * R, n = Math.max(1, Math.round(len)), da = ang / n, dl = len / n;
      for (let i = 0; i < n; i++) { out.push({ x, y, h, s, k: Math.sign(ang) / R, q }); const hm = h + da / 2, ch = 2 * R * Math.sin(Math.abs(da) / 2); x += Math.cos(hm) * ch; y += Math.sin(hm) * ch; h += da; s += dl; } }
  }
  return { pts: out, x, y, h, len: s };
}
// i muri: colore della base (disegnata sulla mappa), del fianco e della cima (disegnati sopra, a più altezze, per dare lo spessore), altezza in punti
const MURI = {
  nj: { base: '#6f737a', fianco: '#8a8e96', top: '#e6e6e0', tratti: '#d8443c', alt: 8 },      // blocchi di cemento bianchi e rossi
  gomme: { base: '#17181c', fianco: '#24252a', top: '#3a3c44', tratti: '#e6e6e0', alt: 7 },   // file di gomme
  guard: { base: '#5d636b', fianco: '#8b9199', top: '#cfd4db', alt: 5 }                        // guardrail
};
let TRAME = null;
function trame() {
  if (TRAME) return TRAME;
  const fai = (base, sparsi, seme) => { const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = rng(seme); g.fillStyle = base; g.fillRect(0, 0, n, n);
    for (const [col, quanti, w, h] of sparsi) { g.fillStyle = col; for (let i = 0; i < quanti; i++) g.fillRect(Math.floor(r() * n), Math.floor(r() * n), w || 1, h || 1); } return c; };
  return TRAME = { asf: fai('#3b3d44', [['#40424a', 420], ['#36383e', 300], ['#4a4c54', 36]], 11), cem: fai('#5b5e65', [['#62656c', 380], ['#54575d', 300], ['#6b6e76', 30]], 12),
    erba: fai('#3f8a3a', [['#4a9a42', 150, 2, 1], ['#367c33', 150, 1, 2], ['#57a84c', 40]], 13), sab: fai('#c9b27c', [['#bfa66e', 260], ['#d6c391', 200]], 14) };
}
// Costruisce una pista: la mappa a riquadri, la griglia dei fondi (per sapere su cosa poggiano le ruote), i muri, gli oggetti.
// Ogni disegno è una funzione (g, m): con m = 0 dipinge la mappa che si vede, con m = 1 la maschera dei fondi
// (rosso: fondo duro; rosso+verde: cordolo; rosso+blu: zona a punti; solo verde: sabbia; nero: erba).
function costruisci(def) {
  const N = def.lato, Wm = N * TS / PXM, T = trame(), tmp = document.createElement('canvas').getContext('2d');
  const pat = k => { const p = tmp.createPattern(T[k], 'repeat'); p.setTransform(new DOMMatrix([1 / PXM, 0, 0, 1 / PXM, 0, 0])); return p; };
  const STILI = { erba: [pat('erba'), '#000000'], asfalto: [pat('asf'), '#ff0000'], cemento: [pat('cem'), '#ff0000'], sabbia: [pat('sab'), '#00ff00'] };
  const ops = [], muri = [], props = [], corde = [], bersagli = [], vieMuri = {};
  const via = (pts, chiuso, k = 1) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0] * k, q[1] * k) : p.moveTo(q[0] * k, q[1] * k)); if (chiuso) p.closePath(); return p; };
  const B = { Wm, via, linea: null, chiuso: true, partenza: { x: 10, y: 10, a: 0 },
    op(f) { ops.push(f); },
    segno(f) { ops.push((g, m) => { if (!m) f(g); }); },
    fondo(tipo) { ops.push((g, m) => { g.fillStyle = STILI[tipo][m]; g.fillRect(0, 0, Wm, Wm); }); },
    poli(pts, tipo) { const p = via(pts, true); ops.push((g, m) => { g.fillStyle = STILI[tipo][m]; g.fill(p); }); },
    fascia(pts, larg, tipo, chiuso) { const p = via(pts, chiuso); ops.push((g, m) => { g.strokeStyle = STILI[tipo][m]; g.lineWidth = larg; g.lineJoin = 'round'; g.lineCap = chiuso ? 'butt' : 'round'; g.stroke(p); }); },
    zona(pts) { const p = via(pts, true); ops.push((g, m) => { if (m) { g.fillStyle = '#ff00ff'; g.fill(p); return; } g.fillStyle = 'rgba(255,210,63,0.17)'; g.fill(p); g.strokeStyle = 'rgba(255,214,80,0.85)'; g.lineWidth = 0.22; g.setLineDash([1.6, 1.1]); g.stroke(p); g.setLineDash([]); }); },
    muro(pts, tipo, chiuso) {
      const n = pts.length; for (let i = 0; i < (chiuso ? n : n - 1); i++) { const a = pts[i], b = pts[(i + 1) % n]; muri.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1] }); }
      (vieMuri[tipo] = vieMuri[tipo] || new Path2D()).addPath(via(pts, chiuso, PXM));
      const p = via(pts, chiuso); ops.push((g, m) => { if (m) return; g.lineJoin = 'round'; g.lineCap = 'round'; g.save(); g.translate(0.4, 0.55); g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 1.2; g.stroke(p); g.restore(); g.strokeStyle = MURI[tipo].base; g.lineWidth = 0.8; g.stroke(p); });
    },
    cosa(t, x, y, extra) { const o = Object.assign({ t, x, y, a: 0, vx: 0, vy: 0, x0: x, y0: y }, extra); props.push(o); if (t === 'albero' || t === 'cesp') { const r = t === 'cesp' ? 0.6 : [1.5, 1.9, 1.2][o.k || 0]; ops.push((g, m) => { if (m) return; g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(x + r * 0.5, y + r * 0.7, r * 1.05, r * 0.95, 0, 0, 7); g.fill(); }); } return o; },
    corda(x, y) { corde.push({ x, y, t: -9 }); B.cosa('cono', x, y); ops.push((g, m) => { if (m) return; g.strokeStyle = 'rgba(255,214,80,0.8)'; g.lineWidth = 0.2; g.setLineDash([0.9, 0.7]); g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.stroke(); g.setLineDash([]); }); },
    bersaglio(x, y, r) { bersagli.push({ x, y, r, t: -9 }); ops.push((g, m) => { if (m) return; g.strokeStyle = 'rgba(255,214,80,0.85)'; g.lineWidth = 0.3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = 0.18; g.beginPath(); g.arc(x, y, r * 0.55, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,214,80,0.85)'; g.beginPath(); g.arc(x, y, 0.5, 0, 7); g.fill(); }); }
  };
  def.fai(B);
  // la maschera dei fondi, due caselle per metro
  const GS = 2, mw = Math.ceil(Wm * GS), mc = document.createElement('canvas'); mc.width = mc.height = mw;
  const mg = mc.getContext('2d', { willReadFrequently: true }); mg.setTransform(GS, 0, 0, GS, 0, 0); for (const op of ops) op(mg, 1);
  const md = mg.getImageData(0, 0, mw, mw).data, surf = new Uint8Array(mw * mw);   // 0 erba, 1 asfalto, 2 cordolo, 3 sabbia, 5 zona
  for (let i = 0; i < mw * mw; i++) { const r = md[i * 4] > 127, v = md[i * 4 + 1] > 127, b = md[i * 4 + 2] > 127; surf[i] = r ? (b ? 5 : v ? 2 : 1) : v ? 3 : 0; }
  mc.width = mc.height = 0;
  // la mappa, a riquadri (ognuno con un punto di bordo in più per lato: così tra un riquadro e l'altro non restano fessure)
  const tiles = [];
  for (let ty = 0; ty < N; ty++) for (let tx = 0; tx < N; tx++) {
    const cv = document.createElement('canvas'); cv.width = cv.height = TS + 2; const g = cv.getContext('2d');
    g.setTransform(PXM, 0, 0, PXM, 1 - tx * TS, 1 - ty * TS); for (const op of ops) op(g, 0);
    g.setTransform(1, 0, 0, 1, 0, 0); tiles.push({ cv, g, px: tx * TS, py: ty * TS });
  }
  // i muri in una griglia a caselle di 8 metri, per trovare in fretta quelli vicini
  const CG = 8, gn = Math.ceil(Wm / CG), griglia = Array.from({ length: gn * gn }, () => []);
  muri.forEach((s, i) => { s.dx = s.bx - s.ax; s.dy = s.by - s.ay; s.l2 = s.dx * s.dx + s.dy * s.dy || 1e-9;
    const cx0 = clamp(Math.floor((Math.min(s.ax, s.bx) - 4.5) / CG), 0, gn - 1), cx1 = clamp(Math.floor((Math.max(s.ax, s.bx) + 4.5) / CG), 0, gn - 1), cy0 = clamp(Math.floor((Math.min(s.ay, s.by) - 4.5) / CG), 0, gn - 1), cy1 = clamp(Math.floor((Math.max(s.ay, s.by) + 4.5) / CG), 0, gn - 1);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) griglia[cy * gn + cx].push(i); });
  // la piantina
  const ms = 4, mn = Math.ceil(mw / ms), mini = document.createElement('canvas'); mini.width = mini.height = mn; const ig = mini.getContext('2d'), idd = ig.createImageData(mn, mn);
  for (let y = 0; y < mn; y++) for (let x = 0; x < mn; x++) { const v = surf[Math.min(mw - 1, y * ms + 1) * mw + Math.min(mw - 1, x * ms + 1)], o = (y * mn + x) * 4; if (v === 1 || v === 2 || v === 5) { idd.data[o] = 214; idd.data[o + 1] = 220; idd.data[o + 2] = 230; idd.data[o + 3] = 235; } }
  ig.putImageData(idd, 0, 0);
  return { def, N, Wm, tiles, surf, mw, GS, muri, griglia, gn, CG, props, corde, bersagli, vieMuri, mini, linea: B.linea, chiuso: B.chiuso, partenza: B.partenza };
}
const MV = { d: 0, nx: 0, ny: 0 };
function muroVicino(V, x, y) {   // il muro più vicino a un punto (entro 4 metri circa): distanza dalla sua superficie e direzione dal muro al punto
  const lista = V.griglia[clamp(Math.floor(y / V.CG), 0, V.gn - 1) * V.gn + clamp(Math.floor(x / V.CG), 0, V.gn - 1)];
  let best = 1e9, bx = 0, by = 0;
  for (let q = 0; q < lista.length; q++) { const s = V.muri[lista[q]]; let t = ((x - s.ax) * s.dx + (y - s.ay) * s.dy) / s.l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const px = s.ax + s.dx * t, py = s.ay + s.dy * t, d = (x - px) * (x - px) + (y - py) * (y - py); if (d < best) { best = d; bx = px; by = py; } }
  if (best > 1e8) return null;
  const d = Math.sqrt(best) || 1e-6; MV.d = d - 0.4; MV.nx = (x - bx) / d; MV.ny = (y - by) / d; MV.px = bx; MV.py = by; return MV;
}
const fondoIn = (V, x, y) => { const gx = Math.floor(x * V.GS), gy = Math.floor(y * V.GS); return gx < 0 || gy < 0 || gx >= V.mw || gy >= V.mw ? 0 : V.surf[gy * V.mw + gx]; };

// --- L'ANELLO: un circuito di 710 metri, da fare in senso antiorario ---
const SEGS_ANELLO = [['d', 105], ['c', 36, -180], ['d', 68], ['c', 22, 90], ['d', 14], ['c', 26, 90], ['d', 25], ['c', 15, -180], ['d', 60], ['c', 26, -90], ['d', 21.6325], ['c', 24, -45], ['d', 6], ['c', 24, 90], ['d', 6], ['c', 24, -45], ['d', 20], ['c', 20, -90]];
function faiCircuito(B, P, hw, O) {   // tutto quello che un circuito chiuso ha in comune: asfalto, righe, cordoli, muri alla giusta distanza, sabbia fuori dalle curve
  const n = P.length, I = i => ((i % n) + n) % n;
  const off = (i, d) => {   // un punto a d metri dalla mezzeria (a destra se d > 0); l'indice può avere la virgola
    const f = Math.floor(i), t = i - f, p = P[I(f)]; if (!t) return [p.x - Math.sin(p.h) * d, p.y + Math.cos(p.h) * d];
    const q = P[I(f + 1)], h = p.h + angd(q.h - p.h) * t; return [lerp(p.x, q.x, t) - Math.sin(h) * d, lerp(p.y, q.y, t) + Math.cos(h) * d]; };
  const tratto = q => { let a = -1, b = -1; for (let i = 0; i < n; i++) if (P[i].q === q) { if (a < 0) a = i; b = i; } return [a, b]; };
  const banda = (i0, i1, lato, d0, d1) => { const sg = lato ? 1 : -1, a = [], f = (d, i) => typeof d === 'function' ? d(I(i)) : d; for (let i = i0; i <= i1; i++) a.push(off(i, sg * f(d0, i))); for (let i = i1; i >= i0; i--) a.push(off(i, sg * f(d1, i))); return a; };
  B.linea = P; B.chiuso = true;
  // i muri stanno alla distanza voluta, ma mai oltre metà strada verso un altro tratto di pista
  const dist = [0, 1].map(lato => { const sg = lato ? 1 : -1, a = new Float32Array(n);
    for (let i = 0; i < n; i++) { const p = P[i], nx = -Math.sin(p.h) * sg, ny = Math.cos(p.h) * sg; let m = 80;
      for (let j = 0; j < n; j += 2) { const ds = Math.abs(j - i); if (Math.min(ds, n - ds) < 50) continue; const ex = P[j].x - p.x, ey = P[j].y - p.y, d = Math.hypot(ex, ey); if (d < m && ex * nx + ey * ny > d * 0.5) m = d; }
      const dentro = p.k !== 0 && (p.k > 0) === (lato === 1); a[i] = Math.min(hw + (p.k === 0 ? 5 : dentro ? 6 : 8), m / 2); }
    return a; });
  if (O.vicino) for (const [q, lato, d] of O.vicino) { const [a, b] = tratto(q); for (let i = a + 8; i <= b - 8; i++) dist[lato][i] = Math.min(dist[lato][i], hw + d); }
  for (const a of dist) for (let it = 0; it < 3; it++) { const b = Float32Array.from(a); for (let i = 0; i < n; i++) a[i] = (b[I(i - 3)] + b[I(i - 1)] + b[i] + b[I(i + 1)] + b[I(i + 3)]) / 5; }
  B.dist = dist; B.off = off; B.tratto = tratto; B.banda = banda;
  B.fondo('erba');
  // sabbia fuori dalle curve strette
  for (let q = 0; q < O.segs.length; q++) { const sg = O.segs[q]; if (sg[0] !== 'c' || sg[1] > 30) continue; const [a, b] = tratto(q), lato = sg[2] > 0 ? 0 : 1; if (dist[lato][I((a + b) >> 1)] - hw < 3.4) continue;
    B.poli(banda(a - 2, b + 10, lato, hw + 0.5, i => Math.max(hw + 0.6, dist[lato][i] - 0.8)), 'sabbia'); }
  const centro = P.map(p => [p.x, p.y]);
  B.fascia(centro, hw * 2, 'asfalto', true);
  // gomma vecchia sulla traiettoria e righe bianche ai bordi
  const vL = B.via(P.map((p, i) => off(i, -(hw - 0.4))), true), vR = B.via(P.map((p, i) => off(i, hw - 0.4)), true);
  const scure = [-2.2, 0, 2.2].map(d => B.via(P.map((p, i) => off(i, d)), true));
  B.segno(g => { g.lineJoin = 'round'; g.strokeStyle = 'rgba(16,16,20,0.07)'; g.lineWidth = 3.4; for (const v of scure) g.stroke(v);
    g.strokeStyle = '#deded8'; g.lineWidth = 0.18; g.stroke(vL); g.stroke(vR); });
  // segni di derapate passate, all'uscita delle curve
  const r = rng(O.seme || 5);
  for (let q = 0; q < O.segs.length; q++) { if (O.segs[q][0] !== 'c') continue; const [a, b] = tratto(q), dentro = O.segs[q][2] > 0 ? 1 : -1;
    for (let k = 0; k < 5; k++) { const i0 = a + Math.floor(r() * (b - a) * 0.5), len = 14 + Math.floor(r() * 26), d0 = dentro * (hw - 2 - r() * 3), d1 = -dentro * (r() * (hw - 2)), larg = 1.5 + r() * 0.3, al = 0.1 + r() * 0.16;
      const riga = sp => { const a2 = []; for (let i = 0; i <= len; i++) { const t = i / len; a2.push(off(i0 + i, lerp(d0, d1, t * t) + sp)); } return B.via(a2, false); }, v1 = riga(-larg / 2), v2 = riga(larg / 2);
      B.segno(g => { g.strokeStyle = 'rgba(14,14,18,' + al.toFixed(2) + ')'; g.lineWidth = 0.26; g.lineCap = 'round'; g.stroke(v1); g.stroke(v2); }); } }
  // cordoli all'interno delle curve
  for (let q = 0; q < O.segs.length; q++) { if (O.segs[q][0] !== 'c') continue; const [a, b] = tratto(q), sg = O.segs[q][2] > 0 ? 1 : -1, quad = [];
    for (let i = a - 3; i < b + 4; i++) quad.push([off(i, sg * (hw - 0.25)), off(i + 1.12, sg * (hw - 0.25)), off(i + 1.12, sg * (hw + 1.1)), off(i, sg * (hw + 1.1)), (I(i) >> 1) & 1]);
    B.op((g, m) => { for (const c of quad) { g.fillStyle = m ? '#ffff00' : c[4] ? '#d8443c' : '#ececec'; g.beginPath(); g.moveTo(c[0][0], c[0][1]); g.lineTo(c[1][0], c[1][1]); g.lineTo(c[2][0], c[2][1]); g.lineTo(c[3][0], c[3][1]); g.closePath(); g.fill(); } }); }
  // muri: fuori blocchi di cemento, dentro file di gomme
  const giro = (lato) => { const a = []; for (let i = 0; i < n; i += 2) a.push(off(i, (lato ? 1 : -1) * dist[lato][i])); return a; };
  B.muro(giro(O.fuori), 'nj', true); B.muro(giro(1 - O.fuori), 'gomme', true);
}
function faiAnello(B) {
  const P = percorso(70, 228, 0, SEGS_ANELLO).pts, hw = 6.5;
  faiCircuito(B, P, hw, { segs: SEGS_ANELLO, fuori: 1, vicino: [[1, 1, 1.5]], seme: 5 });
  const n = P.length, { off, tratto, banda, dist } = B;
  // la zona a punti lungo il muro della curva grande; i coni alla corda delle altre curve
  const [g0, g1] = tratto(1); B.zona(banda(g0 + 14, g1 - 14, 1, hw - 3.1, hw - 0.5));
  for (const q of [3, 7, 9, 13, 17]) { const [a, b] = tratto(q), sg = SEGS_ANELLO[q][2] > 0 ? 1 : -1, p = off((a + b) >> 1, sg * (hw + 0.5)); B.corda(p[0], p[1]); }
  // traguardo a scacchi e piazzole di partenza
  B.segno(g => { for (let i = 0; i < 2; i++) for (let j = 0; j < 20; j++) { g.fillStyle = (i + j) % 2 ? '#101114' : '#f0f0ea'; g.fillRect(70 + i * 0.65, 228 - hw + j * 0.65, 0.66, 0.66); }
    g.strokeStyle = '#deded8'; g.lineWidth = 0.16; for (let k = 0; k < 3; k++) { const x = 81 + k * 9, y = 228 + (k % 2 ? 2.6 : -2.6); g.beginPath(); g.moveTo(x - 2.6, y - 1.4); g.lineTo(x, y - 1.4); g.lineTo(x, y + 1.4); g.lineTo(x - 2.6, y + 1.4); g.stroke(); } });
  // la tribuna lungo il rettilineo, alberi e cespugli dove c'è spazio
  B.segno(g => { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(92.6, 242.4, 70, 9); g.fillStyle = '#7b2f2c'; g.fillRect(92, 241.5, 70, 9); for (let x = 92; x < 162; x += 5) { g.fillStyle = '#93403a'; g.fillRect(x, 241.5, 2.5, 9); } g.fillStyle = '#e6e6e0'; g.fillRect(92, 241.5, 70, 0.5); g.fillRect(92, 246, 70, 0.3); });
  const r = rng(21), lontano = (x, y) => { let m = 1e9; for (let i = 0; i < n; i += 3) { const d = Math.hypot(P[i].x - x, P[i].y - y); if (d < m) m = d; } return m; };
  for (let k = 0; k < 420; k++) { const x = 6 + r() * (B.Wm - 12), y = 6 + r() * (B.Wm - 12), d = lontano(x, y); if (y > 238 && x > 88 && x < 166) continue; if (d > 20) B.cosa('albero', x, y, { k: k % 3 }); else if (d > 15.5 && k % 3 === 0) B.cosa('cesp', x, y); }
  B.partenza = { x: 78.4, y: 225.4, a: 0, i: 8 };
}
// --- IL PIAZZALE: un grande spiazzo di cemento con coni e bersagli, per girare liberi ---
function faiPiazzale(B) {
  const x0 = 22, y0 = 40, x1 = 183, y1 = 165;
  const tondo = (x0, y0, x1, y1, r) => { const a = [], arco = (cx, cy, a0) => { for (let i = 0; i <= 8; i++) { const t = a0 + i / 8 * Math.PI / 2; a.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } }; arco(x1 - r, y1 - r, 0); arco(x0 + r, y1 - r, Math.PI / 2); arco(x0 + r, y0 + r, Math.PI); arco(x1 - r, y0 + r, Math.PI * 1.5); return a; };
  B.chiuso = false;
  B.fondo('erba');
  B.poli(tondo(x0 - 1, y0 - 1, x1 + 1, y1 + 1, 13), 'cemento');
  B.segno(g => {   // giunti del cemento, stalli lungo i due lati lunghi, una traccia a otto da seguire
    g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 0.14; g.beginPath(); for (let x = x0 + 11.5; x < x1; x += 11.5) { g.moveTo(x, y0); g.lineTo(x, y1); } for (let y = y0 + 12.5; y < y1; y += 12.5) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke();
    g.strokeStyle = 'rgba(232,232,224,0.8)'; g.lineWidth = 0.14; g.beginPath(); for (let x = 46; x <= 160; x += 2.7) { g.moveTo(x, y0 + 0.8); g.lineTo(x, y0 + 5.6); g.moveTo(x, y1 - 0.8); g.lineTo(x, y1 - 5.6); } g.stroke();
    g.strokeStyle = 'rgba(255,214,80,0.55)'; g.lineWidth = 0.3; g.setLineDash([2.4, 2.4]); g.beginPath(); g.arc(62, 76, 13, 0, 7); g.stroke(); g.beginPath(); g.arc(62, 129, 13, 0, 7); g.stroke();
    g.beginPath(); g.arc(138, 104, 30, Math.PI * 0.65, Math.PI * 2.35); g.stroke(); g.setLineDash([]);
  });
  B.muro(tondo(x0, y0, x1, y1, 12), 'nj', true);
  // due cerchi di coni per fare l'otto, una fila per lo slalom
  for (const cy of [76, 129]) for (let k = 0; k < 8; k++) B.cosa('cono', 62 + Math.cos(k * Math.PI / 4) * 6.5, cy + Math.sin(k * Math.PI / 4) * 6.5);
  for (let k = 0; k < 7; k++) B.cosa('cono', 96 + k * 11, 60);
  // la mezzaluna a punti attorno all'isola, e l'isola con le gomme
  const mezza = []; for (let i = 0; i <= 40; i++) { const t = Math.PI * 0.7 + i / 40 * Math.PI * 1.6; mezza.push([138 + Math.cos(t) * 33, 104 + Math.sin(t) * 33]); } for (let i = 40; i >= 0; i--) { const t = Math.PI * 0.7 + i / 40 * Math.PI * 1.6; mezza.push([138 + Math.cos(t) * 28.5, 104 + Math.sin(t) * 28.5]); }
  B.zona(mezza);
  B.poli(tondo(131, 98, 145, 110, 5), 'erba');
  for (let k = 0; k < 10; k++) B.cosa('gomme', 138 + Math.cos(k * Math.PI / 5) * 8.2, 104 + Math.sin(k * Math.PI / 5) * 7);
  B.cosa('albero', 138, 104, { k: 2 });
  for (const [x, y] of [[36, 56], [36, 150], [96, 140], [170, 56], [170, 152], [100, 96]]) B.bersaglio(x, y, 4.6);
  for (const [x, y] of [[92, 118], [92, 121.2], [176, 104], [176, 107.2], [120, 150], [123.2, 150]]) B.cosa('barile', x, y);
  // attorno: un capannone e alberi
  B.segno(g => { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(60.8, 12, 84, 20.6); g.fillStyle = '#737984'; g.fillRect(60, 11, 84, 20); g.fillStyle = '#858b96'; for (let x = 60; x < 144; x += 4) g.fillRect(x, 11, 2, 20); g.fillStyle = '#4c5059'; g.fillRect(60, 20.6, 84, 0.8); });
  const r = rng(33); for (let k = 0; k < 150; k++) { const x = 5 + r() * (B.Wm - 10), y = 5 + r() * (B.Wm - 10); if (x > x0 - 5 && x < x1 + 5 && y > y0 - 5 && y < y1 + 5) continue; if (x > 56 && x < 148 && y < 36) continue; if (k % 4) B.cosa('albero', x, y, { k: k % 3 }); else B.cosa('cesp', x, y); }
  B.partenza = { x: 34, y: 102, a: 0 };
}
const PISTE = [
  { id: 'piazzale', nome: 'IL PIAZZALE', sotto: '90 SECONDI A RUOTA LIBERA', lato: 4, tempo: 90, medaglie: [5000, 14000, 28000], fai: faiPiazzale },
  { id: 'anello', nome: "L'ANELLO", sotto: 'DUE GIRI DI CIRCUITO', lato: 5, giri: 2, medaglie: [3000, 9000, 18000], fai: faiAnello }
];

// ---------- stato ----------
const opt = Object.assign({ auto: 0, colori: [0, 4], fumo: 0, pista: 0, libera: 0, gasAuto: 0, mus: 1 }, LS('dr_opt', {}));
const rec = LS('dr_rec', {});
opt.auto = clamp(opt.auto | 0, 0, AUTO.length - 1); opt.pista = clamp(opt.pista | 0, 0, PISTE.length - 1); opt.fumo = clamp(opt.fumo | 0, 0, FUMI.length - 1);
if (!Array.isArray(opt.colori)) opt.colori = [0, 4]; for (let i = 0; i < AUTO.length; i++) opt.colori[i] = clamp(opt.colori[i] | 0, 0, COLORI.length - 1);
let stato = 'garage', paused = false, time = 0, stT = 0, attiva = false, daFare = 0;
let V = null, car = null, G = null, pilota = null;
const cam = { x: 0, y: 0, a: 0, z: 2, sx: 0, sy: 0 };
let fumo = [], scosse = 0, msg = null, vista = { w: 0, h: 0 };
const MU = [0.55, 1, 0.96, 0.42, 1, 1];   // tenuta dei fondi: erba, asfalto, cordolo, sabbia, -, zona a punti
const zBase = () => Math.max(1.2, Math.min(vista.w / 350, vista.h / 480));
function libera() { if (V) for (const t of V.tiles) t.cv.width = t.cv.height = 0; V = null; }
function nuovaCorsa() {
  const def = PISTE[opt.pista];
  if (!V || V.def !== def) { libera(); V = costruisci(def); }
  for (const o of V.props) { o.x = o.x0; o.y = o.y0; o.vx = o.vy = 0; o.a = 0; o.volo = 0; }
  for (const c of V.corde) c.t = -9; for (const b of V.bersagli) b.t = -9;
  const s = V.partenza, P = AUTO[opt.auto];
  car = { P, m: modelloAuto(opt.auto, opt.colori[opt.auto]), x: s.x, y: s.y, vx: 0, vy: 0, a: s.a, w: 0, beta: 0, st: 0, gas: 0, freno: 0, mano: 0, sp: 0, u: 0, slip: 0, fuori: 0, zona: 0, fuoriT: 0,
    sterzoVis: 0, rpm: 0.15, marcia: 0, muroD: 9, prec: [null, null, null, null], accF: 0, gasPrima: 0, sx: 0, sy: 0 };
  G = { tempo: 0, punti: 0, best: 0, coni: 0, der: { on: false, p: 0, m: 1, lato: 0, fine: 0, dur: 0 }, idx: s.i || 0, prog: 0, progMax: 0, contro: 0, medaglia: -1, nuovoRec: false, zonaT: 0, sfioraT: 0 };
  if (V.linea && G.idx > V.linea.length / 2) G.prog = G.idx - V.linea.length; else G.prog = G.idx;
  cam.x = car.x; cam.y = car.y; cam.a = car.a; cam.z = zBase() * 1.18;
  fumo = []; msg = null; scosse = 0; paused = false; stato = 'conta'; stT = 0;
}

// ---------- comandi ----------
function comandi(dt) {
  if (pilota) { const r = pilota(car, V, G); car.st = clamp(r.st, -1, 1); car.gas = r.gas ? 1 : 0; car.freno = r.freno ? 1 : 0; car.mano = r.mano ? 1 : 0; return; }
  const an = STICK.on, tgt = an ? clamp(STICK.x / 0.92, -1, 1) : (BTN.right ? 1 : 0) - (BTN.left ? 1 : 0);   // la leva è lineare: tutta la corsa del pollice serve a dosare l'angolo
  const rate = an ? 16 : (tgt === 0 || tgt * car.st < 0) ? 9 : 5.5;   // con i tasti lo sterzo arriva in fondo in un attimo, non di colpo
  car.st += clamp(tgt - car.st, -rate * dt, rate * dt);
  const giu = an ? STICK.y > 0.72 && Math.abs(STICK.x) < 0.6 : BTN.down;   // la leva tirata dritta indietro frena (e poi fa retromarcia)
  car.mano = (opt.gasAuto ? BTN.a || BTN.b : BTN.b) ? 1 : 0;
  car.freno = giu ? 1 : 0;
  car.gas = giu ? 0 : opt.gasAuto ? (car.mano ? 0 : 1) : BTN.a ? 1 : 0;
}

// ---------- urti ----------
function contatto(px, py, nx, ny, prof, molla) {   // l'auto tocca qualcosa nel punto (px, py): esce, perde la velocità verso l'ostacolo, striscia e ruota un po'
  car.x += nx * prof; car.y += ny * prof;
  const rx = px - car.x, ry = py - car.y, vn = (car.vx - car.w * ry) * nx + (car.vy + car.w * rx) * ny;
  if (vn >= 0) return 0;
  const k2 = 2.4, rn = rx * ny - ry * nx, j = -(1 + molla) * vn / (1 + rn * rn / k2);
  car.vx += j * nx; car.vy += j * ny; car.w += j * rn / k2 * 0.5;
  const tx = -ny, ty = nx, vt = car.vx * tx + car.vy * ty, jt = clamp(-vt * 0.22, -0.3 * j, 0.3 * j); car.vx += jt * tx; car.vy += jt * ty;
  return -vn;
}
const ORLO = [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1], [0.5, 1], [0.5, -1], [-0.5, 1], [-0.5, -1]];
function urti() {
  const P = car.P; let colpo = 0, cx = 0, cy = 0;
  for (let it = 0; it < 3; it++) {
    const ca = Math.cos(car.a), sa = Math.sin(car.a); let peggio = 0, bx = 0, by = 0, bnx = 0, bny = 0;
    for (const [fx, fy] of ORLO) {
      const lx = fx * P.mezzaL, ly = fy * P.mezzaW, px = car.x + ca * lx - sa * ly, py = car.y + sa * lx + ca * ly, mv = muroVicino(V, px, py);
      if (!mv || mv.d >= 0) continue;
      let pr = -mv.d, nx = mv.nx, ny = mv.ny;
      if ((car.x - mv.px) * nx + (car.y - mv.py) * ny < 0) { nx = -nx; ny = -ny; pr = mv.d + 0.8; }   // il punto è finito oltre il muro: si torna dalla parte dell'auto
      if (pr > peggio) { peggio = pr; bx = px; by = py; bnx = nx; bny = ny; }
    }
    if (!peggio) break;
    const v = contatto(bx, by, bnx, bny, peggio, 0.22); if (v > colpo) { colpo = v; cx = bx; cy = by; }
  }
  const ca = Math.cos(car.a), sa = Math.sin(car.a);
  for (const o of V.props) {
    if (o.t === 'albero' || o.t === 'cesp') continue;
    const dx = o.x - car.x, dy = o.y - car.y; if (dx * dx + dy * dy > 12) continue;
    const lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca, r = o.t === 'cono' ? 0.32 : 0.42;
    const qx = clamp(lx, -P.mezzaL, P.mezzaL), qy = clamp(ly, -P.mezzaW, P.mezzaW), ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey);
    if (d >= r) continue;
    if (o.t === 'cono') {   // i coni volano via
      if (!(o.volo > 0) && car.sp > 0.6) { o.vx = car.vx * 1.15 + (Math.random() - 0.5) * 3; o.vy = car.vy * 1.15 + (Math.random() - 0.5) * 3; o.volo = 0.5; o.gira = (Math.random() - 0.5) * 16; G.coni++; suoni.cono(); }
      continue;
    }
    let nx, ny; if (d > 1e-4) { nx = -(ex * ca - ey * sa) / d; ny = -(ex * sa + ey * ca) / d; } else { const m = Math.hypot(dx, dy) || 1; nx = -dx / m; ny = -dy / m; }
    const px = car.x + ca * qx - sa * qy, py = car.y + sa * qx + ca * qy, v = contatto(px, py, nx, ny, r - d, 0.3); if (v > colpo) { colpo = v; cx = px; cy = py; }
  }
  if (colpo > 0.8) { car.colpo = Math.max(car.colpo || 0, colpo); car.colpoX = cx; car.colpoY = cy; }
}
function coniInVolo(dt) {
  for (const o of V.props) {
    if (o.t !== 'cono' || !(o.vx || o.vy)) continue;
    o.x += o.vx * dt; o.y += o.vy * dt; o.a += (o.gira || 0) * dt; if (o.volo > 0) o.volo -= dt;
    const v = Math.hypot(o.vx, o.vy), k = Math.max(0, v - 7 * dt) / (v || 1); o.vx *= k; o.vy *= k; if (v < 0.3) { o.vx = o.vy = 0; o.gira = 0; }
    const mv = muroVicino(V, o.x, o.y); if (mv && mv.d < 0.3) { const vn = o.vx * mv.nx + o.vy * mv.ny; o.x += mv.nx * (0.3 - mv.d); o.y += mv.ny * (0.3 - mv.d); if (vn < 0) { o.vx -= 1.5 * vn * mv.nx; o.vy -= 1.5 * vn * mv.ny; } }
  }
}

// ---------- segni delle gomme e fumo ----------
const NERI = [0.1, 0.16, 0.22, 0.3, 0.38].map(a => 'rgba(13,13,17,' + a + ')'), TERRA = [0.12, 0.2, 0.28, 0.36, 0.44].map(a => 'rgba(74,54,30,' + a + ')');
function segna(x0, y0, x1, y1, forza, sterro) {   // una riga di gomma (o un solco nell'erba) sulla mappa, da un punto al successivo
  const ax = x0 * PXM, ay = y0 * PXM, bx = x1 * PXM, by = y1 * PXM, col = (sterro ? TERRA : NERI)[clamp(Math.floor(forza * 5), 0, 4)];
  const lo = Math.min(ax, bx) - 3, hi = Math.max(ax, bx) + 3, lo2 = Math.min(ay, by) - 3, hi2 = Math.max(ay, by) + 3;
  for (const t of V.tiles) {
    if (t.px - 1 > hi || t.px + TS + 1 < lo || t.py - 1 > hi2 || t.py + TS + 1 < lo2) continue;
    const g = t.g; g.strokeStyle = col; g.lineWidth = sterro ? 3.2 : 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax - t.px + 1, ay - t.py + 1); g.lineTo(bx - t.px + 1, by - t.py + 1); g.stroke();
  }
}
const SBUFFI = {};
function sbuffo(col) {   // una nuvoletta a pixel, tinta
  if (SBUFFI[col]) return SBUFFI[col];
  const n = 26, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), [r, v, b] = hex(col), d = g.createImageData(n, n), rr = rng(4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = Math.hypot(x - 12.5, y - 12.5) / 13; if (q > 1 || (q > 0.6 && rr() < (q - 0.6) * 2.4)) continue; const o = (y * n + x) * 4, k = 1 - 0.16 * (y / n); d.data[o] = r * k; d.data[o + 1] = v * k; d.data[o + 2] = b * k; d.data[o + 3] = 255; }
  g.putImageData(d, 0, 0); return SBUFFI[col] = c;
}
function nuvola(x, y, vx, vy, col, a, vita, cresce, r0) { if (fumo.length > 170) fumo.shift(); fumo.push({ x, y, vx, vy, r: r0 || 0.3 + Math.random() * 0.2, cresce: cresce || 1.5 + Math.random() * 1.3, l: 0, max: vita || 0.7 + Math.random() * 0.6, a: a || 0.45, col }); }

// ---------- un passo di gioco ----------
function passoGioco(dt) {
  const P = car.P, m = car.m, D = G.der;
  if (stato === 'conta' || stato === 'fine') { car.st += clamp(0 - car.st, -4 * dt, 4 * dt); car.mano = 1; car.freno = 0; car.gasFinto = stato === 'conta' && !pilota && !opt.gasAuto && BTN.a ? 1 : 0; car.gas = 0; }   // ferma (alla partenza si può sgasare)
  else { comandi(dt); car.gasFinto = car.gas; }
  car.colpo = 0;
  for (let sub = 0; sub < 2; sub++) {
    const ca = Math.cos(car.a), sa = Math.sin(car.a); let mu = 0, fuori = 0, zona = 0, attr = 0;
    for (let k = 0; k < 4; k++) { const [lx, ly] = m.ruote[k], f = fondoIn(V, car.x + ca * lx - sa * ly, car.y + sa * lx + ca * ly); mu += MU[f]; if (f === 0 || f === 3) { fuori++; attr += f === 3 ? 5 : 2.4; } if (f === 5 && k < 2) zona++; }
    car.fuori = fuori; car.zona = zona;
    car.beta = passoAuto(car, P, car, mu / 4, dt / 2, attr / 4);
    urti();
  }
  coniInVolo(dt);
  const ca = Math.cos(car.a), sa = Math.sin(car.a), wl = -car.vx * sa + car.vy * ca;
  car.u = car.vx * ca + car.vy * sa; car.sp = Math.hypot(car.vx, car.vy);
  // quanto scivolano le ruote dietro (per segni, fumo e suono): di lato, col freno a mano, o in partenza a ruote che slittano
  let slip = sstep(0.75, 1.5, Math.abs(wl) / (P.picco * Math.max(car.sp, 6)));
  if (car.mano && car.sp > 2) slip = Math.max(slip, 0.75);
  if (car.gas && car.u > -1 && car.sp < 6 && P.spinta > 6) slip = Math.max(slip, 0.6 * (1 - car.sp / 6));
  car.slip = slip;
  // i giri del motore: salgono con la velocità dentro ogni marcia; a ruote che slittano restano alti
  const MARCE = [0, 9, 16, 24, 33, 43, 60]; let mg = 1; while (mg < 6 && Math.abs(car.u) > MARCE[mg]) mg++;
  let giri = 0.34 + 0.6 * (Math.abs(car.u) - MARCE[mg - 1]) / (MARCE[mg] - MARCE[mg - 1]); if (mg === 1) giri = 0.16 + 0.78 * Math.abs(car.u) / MARCE[1];
  if (car.gasFinto && (slip > 0.4 || stato === 'conta')) giri = Math.max(giri, 0.86 + 0.08 * Math.sin(time * 38));
  car.rpm += (clamp(giri, 0.14, 1) - car.rpm) * Math.min(1, dt * (car.gasFinto ? 7 : 4)); car.marcia = mg;
  if (car.gasPrima && !car.gasFinto && car.rpm > 0.62 && stato === 'corsa') { suoni.sfiato(P.turbo); for (let k = 0; k < 2; k++) nuvola(car.x - ca * (P.mezzaL + 0.2), car.y - sa * (P.mezzaL + 0.2), car.vx * 0.9 - ca * 2, car.vy * 0.9 - sa * 2, k ? '#ffd76a' : '#ff9a3c', 0.95, 0.1 + k * 0.04, 1.2, 0.16 + k * 0.08); }
  car.gasPrima = car.gasFinto;
  // sterzo che si vede: in presa segue la leva, di traverso le ruote davanti puntano dove l'auto sta andando (controsterzo)
  const der = sstep(0.1, 0.35, Math.abs(car.beta)), sv = clamp(lerp(car.st * 0.5, car.beta * 0.85 + car.st * 0.22, der), -0.72, 0.72);
  car.sterzoVis += (sv - car.sterzoVis) * Math.min(1, dt * 14);
  // segni e fumo
  const sterro = car.fuori >= 2;
  for (let k = 0; k < 4; k++) {
    const [lx, ly, dav] = m.ruote[k], wx = car.x + ca * lx - sa * ly, wy = car.y + sa * lx + ca * ly, f = dav ? (Math.abs(car.beta) > 0.45 ? slip * 0.6 : 0) + (car.freno && car.u > 6 ? 0.5 : 0) : slip, p = car.prec[k];
    const su = fondoIn(V, wx, wy), terra = su === 0 || su === 3;
    if ((f > 0.22 || (terra && car.sp > 3)) && p && Math.hypot(wx - p[0], wy - p[1]) < 3) segna(p[0], p[1], wx, wy, terra ? 0.3 + f * 0.5 : f * 0.9, terra);
    car.prec[k] = [wx, wy];
    if (!dav) {
      if (terra && car.sp > 4) { car.accF += dt * car.sp * 0.5; }
      else car.accF += dt * slip * (5 + Math.min(car.sp, 30) * 0.9);
      if (car.accF >= 1) { car.accF -= 1; const col = terra ? (su === 3 ? '#d9c79a' : '#8a7447') : FUMI[opt.fumo][1];
        nuvola(wx + (Math.random() - 0.5) * 0.4, wy + (Math.random() - 0.5) * 0.4, car.vx * 0.18 + (Math.random() - 0.5) * 1.4, car.vy * 0.18 + (Math.random() - 0.5) * 1.4, col, terra ? 0.5 : 0.3 + slip * 0.25); }
    }
  }
  for (const p of fumo) { p.l += dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = Math.max(0, 1 - 1.6 * dt); p.vx *= k; p.vy *= k; p.r += p.cresce * dt; }
  if (fumo.length && fumo[0].l >= fumo[0].max) fumo = fumo.filter(p => p.l < p.max);
  // botte
  if (car.colpo > 1.2) {
    const forte = car.colpo > 5;
    suoni.botta(car.colpo); scosse = Math.max(scosse, forte ? 0.3 : 0.12);
    for (let k = 0; k < (forte ? 8 : 3); k++) nuvola(car.colpoX, car.colpoY, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, '#ffd76a', 1, 0.16 + Math.random() * 0.12, 0.3, 0.1);
    if (forte && stato === 'corsa') perdi('BOTTA!');
  }
  // il muro più vicino alla coda (sfiorarlo di traverso vale di più)
  const mv = muroVicino(V, car.x - ca * P.mezzaL * 0.8, car.y - sa * P.mezzaL * 0.8); car.muroD = mv ? Math.max(0, mv.d - P.mezzaW * 0.6) : 9;
  // la visuale: guarda dove l'auto sta andando, un po' avanti, e si allarga con la velocità
  // (sotto i 30 all'ora non segue la corsa: nelle ciambelle il mondo non deve girare attorno all'auto; piano e senza girare, si allinea al muso)
  let versoA = cam.a, presa = 0;
  if (car.u > 0 && car.sp > 8.5) { versoA = Math.atan2(car.vy, car.vx); presa = 0.5 + 3.9 * sstep(8.5, 14, car.sp); }
  else if (Math.abs(car.w) < 0.6 && car.u >= -0.3) { versoA = car.a; presa = 1.5; }
  cam.a += clamp(angd(versoA - cam.a) * (1 - Math.exp(-dt * presa)), -2.3 * dt, 2.3 * dt);
  const av = Math.min(1, car.sp / 30) * 7, k = 1 - Math.exp(-dt * 9);
  cam.x += (car.x + Math.cos(cam.a) * av - cam.x) * k; cam.y += (car.y + Math.sin(cam.a) * av - cam.y) * k;
  cam.z += (zBase() * lerp(1.18, 0.8, sstep(3, 34, car.sp)) - cam.z) * (1 - Math.exp(-dt * 2.2));
  if (scosse > 0) scosse -= dt;
  if (stato === 'corsa') { G.tempo += dt; punteggio(dt); avanzamento(); }
}

// ---------- punti ----------
// Si fanno punti mentre l'auto va di traverso: più veloce e più di traverso, di più. Con la coda vicina al muro o sulle zone gialle valgono il doppio.
// Il moltiplicatore sale cambiando lato senza raddrizzare, passando di traverso su un cono di corda o su un bersaglio.
// I punti della derapata si incassano quando l'auto si raddrizza; una botta forte, l'erba o un testacoda li fanno perdere.
function dici(t, col, grande) { msg = { t, col: col || '#ffffff', l: 0, grande }; }
function incassa() {
  const D = G.der; if (D.p <= 0) return;
  const tot = Math.round(D.p * D.m); G.punti += tot; G.best = Math.max(G.best, tot);
  if (tot >= 60) { dici((tot >= 8000 ? 'MOSTRUOSA! ' : tot >= 3500 ? 'GRANDE! ' : tot >= 1200 ? 'BELLA! ' : '') + '+' + tot, '#ffd23f', tot >= 3500); suoni.incasso(tot); }
  D.p = 0; D.m = 1; D.dur = 0; D.fine = 0; D.on = false; D.lato = 0;
}
function perdi(perche) {
  const D = G.der; if (D.p > 40) { dici(perche + ' PERSI ' + Math.round(D.p * D.m), '#ff7a6a'); suoni.perso(); }
  D.p = 0; D.m = 1; D.dur = 0; D.fine = 0; D.on = false; D.lato = 0;
}
function punteggio(dt) {
  const D = G.der, ang = Math.abs(car.beta), P = car.P;
  const der = car.fuori < 2 && car.u > 1 && ((ang > 0.19 && car.sp > 6) || (ang > 0.3 && Math.abs(car.w) > 1.1 && car.sp > 2.5));
  if (der) {
    const lato = car.beta < 0 ? -1 : 1, su = () => { D.m = Math.min(9, D.m + 1); suoni.bonus(D.m); };
    if (D.p > 0 && D.lato && lato !== D.lato && ang > 0.26) { su(); dici('CAMBIO! x' + D.m, '#7fd0ff'); }
    if (ang > 0.26 || !D.lato) D.lato = lato;
    D.on = true; D.fine = 1.2;
    let rate = 11 * (Math.max(0, car.sp - 3) * Math.min(ang, 1.05) + (car.sp < 9 ? 2.6 * Math.abs(car.w) : 0));
    if (car.muroD < 2) { rate *= 1 + (1 - car.muroD / 2) * 1.2; G.sfioraT = 0.4; }
    if (car.zona) { rate *= 2; G.zonaT = 0.4; }
    D.p += rate * dt; D.dur += dt;
    const fx = car.x + Math.cos(car.a) * P.mezzaL, fy = car.y + Math.sin(car.a) * P.mezzaL;
    for (const c of V.corde) if (G.tempo - c.t > 8 && Math.hypot(c.x - fx, c.y - fy) < 3.3) { c.t = G.tempo; D.p += 300; su(); dici('CORDA! x' + D.m, '#8fe07a'); }
    for (const b of V.bersagli) if (G.tempo - b.t > 6 && Math.hypot(b.x - car.x, b.y - car.y) < b.r + 0.8) { b.t = G.tempo; D.p += 400; su(); dici('BERSAGLIO! x' + D.m, '#8fe07a'); }
  } else {
    D.on = false;
    if (D.p > 0) { D.fine -= dt; if (D.fine <= 0) incassa(); }
  }
  if (G.zonaT > 0) G.zonaT -= dt; if (G.sfioraT > 0) G.sfioraT -= dt;
  if (D.p > 0) {
    if (car.fuori >= 3) { car.fuoriT += dt; if (car.fuoriT > 0.3) perdi('FUORI PISTA!'); } else car.fuoriT = 0;
    if (car.u < -3 && car.sp > 4) perdi('TESTACODA!');
  }
  const def = V.def;
  if (!opt.libera) { if (def.tempo && G.tempo >= def.tempo) fine(); else if (def.giri && V.linea && G.prog >= V.linea.length * def.giri) fine(); }
}
function avanzamento() {   // a che punto del giro è l'auto: il punto della mezzeria più vicino, cercato attorno a quello di prima
  const L = V.linea; if (!L) return;
  const n = L.length; let best = 1e9, bi = G.idx;
  for (let d = -12; d <= 30; d++) { const j = ((G.idx + d) % n + n) % n, q = L[j], dd = (q.x - car.x) * (q.x - car.x) + (q.y - car.y) * (q.y - car.y); if (dd < best) { best = dd; bi = j; } }
  let dl = bi - G.idx; if (dl > n / 2) dl -= n; else if (dl < -n / 2) dl += n;
  G.idx = bi; G.prog += dl; if (G.prog > G.progMax) G.progMax = G.prog;
  G.contro = G.prog < G.progMax - 25 ? G.contro + 1 / 60 : 0;
}
function fine() {
  if (G.der.p > 0) incassa();
  stato = 'fine'; stT = 0; fineSel = 0;
  const def = V.def, key = def.id + ':' + opt.auto;
  G.medaglia = G.punti >= def.medaglie[2] ? 2 : G.punti >= def.medaglie[1] ? 1 : G.punti >= def.medaglie[0] ? 0 : -1;
  if (G.punti > (rec[key] || 0)) { rec[key] = G.punti; G.nuovoRec = true; salvaLS('dr_rec', rec); }
  suoni.fine(G.medaglia);
}

// ---------- suoni ----------
function soffio(freq, dur, vol, tipo) {   // rumore filtrato: sfiati, colpi
  if (!aok() || !noiseBuf) return;
  const t = actx.currentTime, s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf; f.type = tipo || 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
}
const suoni = {
  menu() { tone(1318, 0.03, 'square', 0.03); },
  via() { seq([784, 1046, 1318], 0.07, 0.07); },
  cono() { tone(520, 0.05, 'triangle', 0.05, 240); },
  botta(v) { noise(0.16, Math.min(0.3, 0.06 + v * 0.02)); tone(90, 0.12, 'triangle', 0.1, 50); },
  sfiato(turbo) { if (turbo) { soffio(3200, 0.24, 0.05, 'bandpass'); tone(1900, 0.16, 'sine', 0.012, 800); } tone(120, 0.035, 'square', 0.035, 70, 0.06); tone(105, 0.03, 'square', 0.03, 60, 0.15); },
  bonus(m) { tone(620 + m * 80, 0.07, 'square', 0.04); tone(930 + m * 120, 0.1, 'square', 0.035, null, 0.07); },
  incasso(tot) { seq(tot >= 3500 ? [784, 988, 1175, 1568] : [784, 1175], 0.06, 0.06, 0.04); },
  perso() { tone(300, 0.22, 'sawtooth', 0.04, 110); },
  conta(v) { tone(v ? 1318 : 659, v ? 0.35 : 0.12, 'square', 0.045); },
  fine(m) { seq(m >= 2 ? [784, 988, 1175, 1568, 1976] : m >= 0 ? [784, 988, 1175, 1568] : [523, 659, 784], 0.1, 0.1, 0.045); }
};
// il motore e lo stridio delle gomme: due oscillatori e un rumore sempre accesi, di cui cambiano nota e volume
let mot = null;
function motore() {
  const vuole = (stato === 'conta' || stato === 'corsa') && !paused && attiva && aok() && car;
  if (vuole && !mot && actx && noiseBuf) {
    const o1 = actx.createOscillator(), o2 = actx.createOscillator(), f = actx.createBiquadFilter(), g = actx.createGain(), s = actx.createBufferSource(), fs = actx.createBiquadFilter(), gs = actx.createGain();
    o1.type = car.P.voce[2]; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0; o1.connect(f); o2.connect(f); f.connect(g); g.connect(master);
    s.buffer = noiseBuf; s.loop = true; fs.type = 'bandpass'; fs.frequency.value = 1000; fs.Q.value = 2.2; gs.gain.value = 0; s.connect(fs); fs.connect(gs); gs.connect(master);
    o1.start(); o2.start(); s.start(); mot = { o1, o2, f, g, s, fs, gs };
  }
  if (!mot) return;
  const t = actx.currentTime;
  if (vuole) {
    const fr = car.P.voce[0] + car.rpm * car.P.voce[1];
    mot.o1.frequency.setTargetAtTime(fr, t, 0.03); mot.o2.frequency.setTargetAtTime(fr / 2, t, 0.03);
    mot.f.frequency.setTargetAtTime(420 + car.rpm * (car.gasFinto ? 2100 : 900), t, 0.05);
    mot.g.gain.setTargetAtTime((car.gasFinto ? 0.03 : 0.015) * (opt.mus ? 0.8 : 1), t, 0.05);
    mot.gs.gain.setTargetAtTime(car.fuori >= 2 ? 0 : Math.min(0.045, car.slip * 0.05 * Math.min(1, car.sp / 8)), t, 0.06);
    mot.fs.frequency.setTargetAtTime(820 + Math.min(car.sp, 32) * 20, t, 0.08);
  } else {
    mot.g.gain.setTargetAtTime(0, t, 0.04); mot.gs.gain.setTargetAtTime(0, t, 0.04);
    if (stato === 'garage' || stato === 'fine' || !attiva) { const e = mot; mot = null; setTimeout(() => { try { e.o1.stop(); e.o2.stop(); e.s.stop(); } catch (err) {} }, 300); }
  }
}
// la musica: un motivo originale in la minore, svelto, otto battute che girano
const BATTUTE = [   // [sedicesimo, nota, durata]
  [[0, 76, 2], [2, 76, 1], [3, 72, 1], [4, 76, 2], [6, 79, 2], [8, 81, 3], [11, 79, 1], [12, 76, 2], [14, 72, 2]],
  [[0, 77, 2], [2, 77, 1], [3, 72, 1], [4, 77, 2], [6, 81, 2], [8, 84, 3], [11, 81, 1], [12, 77, 2], [14, 76, 2]],
  [[0, 79, 2], [2, 79, 1], [3, 74, 1], [4, 79, 2], [6, 83, 2], [8, 86, 3], [11, 83, 1], [12, 79, 2], [14, 74, 2]],
  [[0, 76, 3], [3, 79, 1], [4, 83, 2], [6, 79, 2], [8, 76, 4], [12, 71, 2], [14, 74, 2]],
  [[0, 81, 2], [2, 84, 2], [4, 81, 1], [5, 79, 1], [6, 76, 2], [8, 81, 2], [10, 84, 2], [12, 88, 4]],
  [[0, 84, 2], [2, 81, 2], [4, 77, 1], [5, 81, 1], [6, 84, 2], [8, 89, 3], [11, 84, 1], [12, 81, 4]],
  [[0, 86, 2], [2, 83, 2], [4, 79, 1], [5, 83, 1], [6, 86, 2], [8, 91, 3], [11, 86, 1], [12, 83, 4]],
  [[0, 88, 2], [2, 86, 2], [4, 83, 2], [6, 80, 2], [8, 76, 2], [10, 80, 2], [12, 83, 2], [14, 88, 2]]
];
const BASSI = [45, 41, 43, 40, 45, 41, 43, 40];
const LEAD = new Array(128).fill(null); BATTUTE.forEach((b, i) => b.forEach(([s, n, d]) => { LEAD[i * 16 + s] = [n, d]; }));
const MUS = { on: false, step: 0, next: 0, out: null, w: null };
const mfreq = n => 440 * Math.pow(2, (n - 69) / 12);
function musicaVia() {
  if (!actx || !master) return;
  if (!MUS.out) { MUS.out = actx.createGain(); MUS.out.connect(master); const N = 24, re = new Float32Array(N), im = new Float32Array(N); for (let k = 1; k < N; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * 0.25); MUS.w = actx.createPeriodicWave(re, im); }
  MUS.out.gain.cancelScheduledValues(actx.currentTime); MUS.out.gain.value = 0.26; MUS.step = 0; MUS.next = actx.currentTime + 0.08; MUS.on = true;
}
function musicaFerma() { MUS.on = false; if (MUS.out && actx) MUS.out.gain.setTargetAtTime(0, actx.currentTime, 0.05); }
function mNota(wave, tipo, f, t, dur, vol) {
  const o = actx.createOscillator(), gn = actx.createGain(); if (wave) o.setPeriodicWave(wave); else o.type = tipo;
  o.frequency.setValueAtTime(f, t); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(vol, t + 0.005); gn.gain.setValueAtTime(vol, t + Math.max(0.01, dur - 0.025)); gn.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(gn); gn.connect(MUS.out); o.start(t); o.stop(t + dur + 0.02);
}
function mColpo(kind, t) {
  if (kind === 0) { const o = actx.createOscillator(), gn = actx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.08); gn.gain.setValueAtTime(0.42, t); gn.gain.exponentialRampToValueAtTime(0.001, t + 0.11); o.connect(gn); gn.connect(MUS.out); o.start(t); o.stop(t + 0.13); return; }
  if (!noiseBuf) return;
  const s = actx.createBufferSource(), f = actx.createBiquadFilter(), gn = actx.createGain(), dur = kind === 1 ? 0.09 : 0.028;
  s.buffer = noiseBuf; f.type = kind === 1 ? 'bandpass' : 'highpass'; f.frequency.value = kind === 1 ? 1900 : 7200; gn.gain.setValueAtTime(kind === 1 ? 0.17 : 0.055, t); gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(gn); gn.connect(MUS.out); s.start(t); s.stop(t + dur + 0.01);
}
function musicaTick() {
  if (!opt.mus || !attiva || stato === 'fine') { if (MUS.on) musicaFerma(); return; }
  if (!MUS.on) { if (actx && master) musicaVia(); return; }
  if (!aok() || paused) { MUS.next = actx.currentTime + 0.1; return; }
  const corre = stato === 'corsa' || stato === 'conta', spb = 60 / (corre ? 150 : 124) / 4;
  if (MUS.next < actx.currentTime - 0.2) MUS.next = actx.currentTime + 0.05;
  while (MUS.next < actx.currentTime + 0.12) {
    const st = MUS.step, t = MUS.next, b = st % 16, fond = BASSI[st >> 4];
    if (LEAD[st]) mNota(MUS.w, null, mfreq(LEAD[st][0]), t, LEAD[st][1] * spb * 0.88, corre ? 0.04 : 0.045);
    if (b % 2 === 0) mNota(null, 'triangle', mfreq(fond + ((b >> 1) % 2 ? 12 : 0)), t, spb * 1.6, 0.13);
    if (b % 4 === 0) mColpo(0, t);
    if (b === 4 || b === 12) mColpo(1, t);
    if (b % 4 === 2) mColpo(2, t);
    MUS.step = (st + 1) % 128; MUS.next += spb;
  }
}

// ---------- disegno ----------
function misure(w, h) { const S = Math.min(w, h * 0.7), kS = Math.max(1, Math.round(S / 230)), kM = Math.max(2, Math.round(S / 160)), kB = Math.max(2, Math.round(S / 104)); return { S, kS, kM, kB, hS: kS * 7, hM: kM * 7, hB: kB * 7, u: kS, m: Math.round(S * 0.022) }; }
function pilaSu(c, m, sx, sy, rot, zz) {   // una pila di fette: ogni fetta un po' più in alto sullo schermo
  const co = Math.cos(rot) * zz, si = Math.sin(rot) * zz, hx = m.NX / 2, hy = m.NY / 2, st = zz * m.passo;
  for (let z = 0; z < m.NZ; z++) { const f = m.fette[z]; if (!f) continue; c.setTransform(co, si, -si, co, sx, sy - z * st); c.drawImage(f, -hx, -hy); }
}
function autoSu(c, m, sx, sy, rot, zz, sterzo, phi) {   // ombra (il sole sta a nord-ovest), ruote, scocca
  const co = Math.cos(rot), si = Math.sin(rot), ox = zz * (Math.cos(phi) * 4 - Math.sin(phi) * 6), oy = zz * (Math.sin(phi) * 4 + Math.cos(phi) * 6);
  c.globalAlpha = 0.3; c.setTransform(co * zz, si * zz, -si * zz, co * zz, sx + ox, sy + oy); c.drawImage(m.corpo.ombra, -m.corpo.NX / 2, -m.corpo.NY / 2); c.globalAlpha = 1;
  for (const [lx, ly, dav] of m.ruote) pilaSu(c, m.ruota, sx + (co * lx - si * ly) * PXM * zz, sy + (si * lx + co * ly) * PXM * zz, rot + (dav ? sterzo : 0), zz);
  pilaSu(c, m.corpo, sx, sy, rot, zz);
}
function disegnaMondo(c, w, h) {
  const zz = cam.z, phi = -cam.a - Math.PI / 2, co = Math.cos(phi), si = Math.sin(phi);
  const sk = scosse > 0 ? Math.min(1, scosse / 0.3) * zz * 3 : 0, ax = w / 2 + (Math.random() - 0.5) * sk, ay = h * (h > w ? 0.66 : 0.6) + (Math.random() - 0.5) * sk;
  const cx = cam.x * PXM, cy = cam.y * PXM, e = ax - zz * (co * cx - si * cy), f = ay - zz * (si * cx + co * cy);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#3a8236'; c.fillRect(0, 0, w, h);
  c.imageSmoothingEnabled = false;
  c.setTransform(zz * co, zz * si, -zz * si, zz * co, e, f);
  const R = Math.hypot(Math.max(ax, w - ax), Math.max(ay, h - ay)) / zz + 4;   // il cerchio di mappa che contiene lo schermo
  for (const t of V.tiles) { if (t.px > cx + R || t.px + TS < cx - R || t.py > cy + R || t.py + TS < cy - R) continue; c.drawImage(t.cv, t.px - 1, t.py - 1); }
  // i muri, alzati a strati
  c.lineJoin = 'round'; c.lineCap = 'round';
  for (const tipo in V.vieMuri) {
    const S = MURI[tipo], p = V.vieMuri[tipo]; c.lineWidth = 8; c.strokeStyle = S.fianco;
    for (let k = 2; k < S.alt; k += 2) { c.setTransform(zz * co, zz * si, -zz * si, zz * co, e, f - k * zz); c.stroke(p); }
    c.setTransform(zz * co, zz * si, -zz * si, zz * co, e, f - S.alt * zz); c.strokeStyle = S.top; c.stroke(p);
    if (S.tratti) { c.lineCap = 'butt'; c.strokeStyle = S.tratti; if (tipo === 'gomme') { c.setLineDash([3, 9]); c.lineWidth = 3; } else c.setLineDash([20, 20]); c.stroke(p); c.setLineDash([]); c.lineCap = 'round'; }
  }
  // oggetti e auto, dal più lontano al più vicino
  const O = oggetti(), Rm = R / PXM + 3, lista = [car];
  const SX = (x, y) => zz * (co * x - si * y) * PXM + e, SY = (x, y) => zz * (si * x + co * y) * PXM + f;
  for (const o of V.props) { const dx = o.x - cam.x, dy = o.y - cam.y; if (dx * dx + dy * dy > Rm * Rm) continue; o.sx = SX(o.x, o.y); o.sy = SY(o.x, o.y); lista.push(o); }
  car.sx = SX(car.x, car.y); car.sy = SY(car.x, car.y);
  lista.sort((a, b) => a.sy - b.sy);
  for (const o of lista) {
    if (o === car) autoSu(c, car.m, car.sx, car.sy, car.a + phi, zz, car.sterzoVis, phi);
    else pilaSu(c, o.t === 'albero' ? O.alberi[o.k || 0] : O[o.t], o.sx, o.sy - (o.volo > 0 ? Math.sin(o.volo * 6.28) * 5 * zz : 0), o.a + phi, zz);
  }
  // fumo, polvere, scintille
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const p of fumo) { const r = p.r * PXM * zz, q = p.l / p.max; c.globalAlpha = p.a * (1 - q * q); c.drawImage(sbuffo(p.col), SX(p.x, p.y) - r, SY(p.x, p.y) - r - p.l * 9 * zz, r * 2, r * 2); }
  c.globalAlpha = 1;
}
let zone = [];
function riquadro(c, x, y, w, h, col, u) {
  c.fillStyle = 'rgba(8,10,16,0.82)'; c.fillRect(x, y, w, h);
  c.fillStyle = col; c.fillRect(x, y, w, u); c.fillRect(x, y + h - u, w, u); c.fillRect(x, y + u, u, h - 2 * u); c.fillRect(x + w - u, y + u, u, h - 2 * u);
}
function disegnaHUD(c, w, h) {
  const M = misure(w, h), { kS, kM, kB, u, m } = M, D = G.der, def = V.def;
  c.setTransform(1, 0, 0, 1, 0, 0);
  txt(c, 'PUNTI', m, m, kS, '#c9d6ee', 0, 1); txt(c, G.punti, m, m + M.hS + u * 2, kM, '#ffffff', 0, 1);
  let et, va, rosso = false;
  if (opt.libera) { et = 'PROVA'; va = 'LIBERA'; }
  else if (def.tempo) { const r = Math.max(0, def.tempo - G.tempo); et = 'TEMPO'; va = fmtT(r, r < 10); rosso = r < 10 && Math.floor(time * 4) % 2 === 1; }
  else { et = 'GIRO'; va = Math.min(def.giri, Math.floor(Math.max(0, G.prog) / V.linea.length) + 1) + '/' + def.giri; }
  txt(c, et, w - m, m, kS, '#c9d6ee', 2, 1); txt(c, va, w - m, m + M.hS + u * 2, kM, rosso ? '#ff7a6a' : '#ffffff', 2, 1);
  if (D.p >= 25 && stato === 'corsa') {   // la derapata in corso, con il moltiplicatore
    const y = Math.round(h * 0.13), col = ['#ffffff', '#ffe680', '#ffd23f', '#ffab3d', '#ff7a4a', '#ff5fa8'][Math.min(5, D.m - 1)], s = '+' + Math.round(D.p) + (D.m > 1 ? ' x' + D.m : ''), k = kFit(s, kB, w * 0.8);
    txt(c, s, w / 2, y, k, col, 1, 1);
    const tag = !D.on ? 'INCASSO...' : car.zona ? 'ZONA x2' : G.sfioraT > 0 ? 'SFIORA IL MURO!' : Math.round(Math.abs(car.beta) * 57.3) + '°';
    txt(c, tag, w / 2, y + k * 9, kS, !D.on ? '#8fe07a' : car.zona || G.sfioraT > 0 ? '#ffd23f' : '#c9d6ee', 1, 1);
    if (!D.on) { const bw = Math.round(w * 0.3 * clamp(D.fine / 1.2, 0, 1)); c.fillStyle = '#8fe07a'; c.fillRect(Math.round(w / 2 - bw / 2), y + k * 9 + M.hS + u * 2, bw, u); }
  }
  if (msg) { c.globalAlpha = msg.l < 1 ? 1 : Math.max(0, 1 - (msg.l - 1) / 0.5); const k = kFit(msg.t, msg.grande ? kB : kM, w * 0.92); txt(c, msg.t, w / 2, Math.round(h * 0.27 - Math.min(1, msg.l * 5) * u * 4), k, msg.col, 1, 1); c.globalAlpha = 1; }
  if (G.contro > 1 && Math.floor(time * 3) % 2) txt(c, 'CONTROMANO!', w / 2, Math.round(h * 0.4), kM, '#ff7a6a', 1, 1);
  // velocità e giri del motore
  const yb = h - m - M.hM, vel = String(Math.round(car.sp * 3.6));
  txt(c, vel, m, yb, kM, '#ffffff', 0, 1); txt(c, 'KM/H', m + (vel.length * 6 + 1) * kM, yb + M.hM - M.hS, kS, '#c9d6ee', 0, 1);
  const bw = Math.round(M.S * 0.26), by = yb - u * 4; c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(m, by, bw, u * 2); c.fillStyle = car.rpm > 0.84 ? '#ff5f4a' : '#ffd23f'; c.fillRect(m, by, Math.round(bw * car.rpm), u * 2);
  // la piantina
  const ms = Math.round(M.S * 0.25), mx = w - m - ms, my = h - m - ms; c.fillStyle = 'rgba(8,10,16,0.45)'; c.fillRect(mx - u, my - u, ms + 2 * u, ms + 2 * u);
  c.imageSmoothingEnabled = false; c.drawImage(V.mini, mx, my, ms, ms);
  const px = mx + car.x / V.Wm * ms, py = my + car.y / V.Wm * ms, r = Math.max(2, u * 1.2); c.fillStyle = '#ff5f4a'; c.fillRect(Math.round(px - r), Math.round(py - r), Math.round(r * 2), Math.round(r * 2));
  if (stato === 'conta') {
    const n = Math.floor(stT / 0.8), s = String(3 - n), k = Math.round(kB * 2.2 * (1.25 - 0.25 * Math.min(1, (stT - n * 0.8) * 5))); txt(c, s, w / 2, Math.round(h * 0.3), k, '#ffd23f', 1, 1);
    const dritte = [opt.gasAuto ? 'LEVA A FONDO = DI TRAVERSO' : 'GAS + LEVA A FONDO = DI TRAVERSO', (opt.gasAuto ? 'A' : 'B') + ': FRENO A MANO PER INNESCARE', 'PIÙ LEVA: STRINGE E RALLENTA'], kd = kFit(dritte[0], kS, w * 0.9);
    dritte.forEach((r, i) => txt(c, r, w / 2, Math.round(h * 0.46) + i * kd * 11, kd, '#e6ecf7', 1, 1));
  }
}
function pannello(c, w, h, titolo, colT, righe, voci, sel) {   // un riquadro al centro: titolo, righe (etichetta e valore), voci da scegliere
  const M = misure(w, h), { kS, kM, kB, u } = M, pw = Math.min(w - M.m * 2, Math.round(M.S * 0.86)), rh = M.hM + u * 3, vh = M.hM + u * 5;
  const ph = u * 5 + M.hB + u * 5 + righe.length * rh + u * 3 + voci.length * (vh + u * 2) + u * 3, px = Math.round((w - pw) / 2), py = Math.round((h - ph) / 2);
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(6,8,12,0.55)'; c.fillRect(0, 0, w, h);
  riquadro(c, px, py, pw, ph, colT, u);
  let y = py + u * 5; txt(c, titolo, w / 2, y, kFit(titolo, kB, pw - u * 8), colT, 1, 1); y += M.hB + u * 5;
  for (const [l, v, col] of righe) { if (v === undefined) txt(c, l, w / 2, y, kFit(l, kM, pw - u * 8), col || '#ffd23f', 1, 1); else { txt(c, l, px + u * 5, y, kM, '#9fb0cc', 0, 1); txt(c, v, px + pw - u * 5, y, kM, col || '#ffffff', 2, 1); } y += rh; }
  y += u * 3;
  voci.forEach(([t, f], i) => { const on = sel === i; c.fillStyle = on ? '#2b4470' : '#1b2230'; c.fillRect(px + u * 5, y, pw - u * 10, vh); if (on) { c.fillStyle = '#ffd23f'; c.fillRect(px + u * 5, y, u, vh); c.fillRect(px + pw - u * 6, y, u, vh); }
    txt(c, t, w / 2, y + Math.round((vh - M.hM) / 2), kFit(t, kM, pw - u * 14), on ? '#ffffff' : '#9fb0cc', 1, 1); zone.push({ x: px, y, w: pw, h: vh, f }); y += vh + u * 2; });
}
// il garage: l'auto che gira sulla pedana, le scelte, i record
const VOCI = ['AUTO', 'COLORE', 'FUMO', 'PISTA', 'MODO', 'GAS', 'MUSICA'];
let gSel = 0, pausaSel = 0, fineSel = 0, gFumo = [];
const valore = i => [AUTO[opt.auto].nome, COLORI[opt.colori[opt.auto]][0], FUMI[opt.fumo][0], PISTE[opt.pista].nome, opt.libera ? 'PROVA LIBERA' : 'A PUNTI', opt.gasAuto ? 'AUTOMATICO' : 'TASTO A', opt.mus ? 'SI' : 'NO'][i];
function cambia(i, d) {
  const giro = (v, n) => (v + d + n) % n;
  if (i === 0) opt.auto = giro(opt.auto, AUTO.length); else if (i === 1) opt.colori[opt.auto] = giro(opt.colori[opt.auto], COLORI.length); else if (i === 2) opt.fumo = giro(opt.fumo, FUMI.length);
  else if (i === 3) opt.pista = giro(opt.pista, PISTE.length); else if (i === 4) opt.libera = opt.libera ? 0 : 1; else if (i === 5) opt.gasAuto = opt.gasAuto ? 0 : 1; else { opt.mus = opt.mus ? 0 : 1; if (!opt.mus) musicaFerma(); }
  suoni.menu(); salvaLS('dr_opt', opt);
}
const aiuto = i => i === 0 ? 'SINISTRA E DESTRA PER CAMBIARE' : i === 1 ? 'OGNI AUTO RICORDA IL SUO COLORE' : i === 3 ? PISTE[opt.pista].sotto : i === 4 ? (opt.libera ? 'SENZA TEMPO E SENZA RECORD, PER PROVARE' : 'FAI PIÙ PUNTI CHE PUOI') : i === 5 ? (opt.gasAuto ? 'ACCELERA DA SOLA: A O B FRENO A MANO' : 'A ACCELERA, B FRENO A MANO') : i === 2 ? 'IL COLORE DEL FUMO DELLE GOMME' : 'LEVA: STERZO. INDIETRO: FRENO E RETRO';
function parti() { suoni.via(); if (V && V.def === PISTE[opt.pista]) nuovaCorsa(); else { stato = 'prep'; stT = 0; daFare = 2; } }
function alGarage() { stato = 'garage'; stT = 0; paused = false; gSel = 0; suoni.menu(); }
function disegnaGarage(c, w, h) {
  zone = [];
  const M = misure(w, h), { kS, kM, kB, u, m } = M, largo = w > h * 1.15, P = AUTO[opt.auto], def = PISTE[opt.pista];
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#222733'); gr.addColorStop(1, '#0d0f15'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  const cw = largo ? Math.round(w * 0.46) : w, cx = Math.round(cw / 2), rx = largo ? cw : 0, rw = w - rx;
  // titolo, con un cordolo sotto
  let y = Math.round(h * (largo ? 0.05 : 0.03)); const kt = kFit('PIXEL DRIFT', Math.round(kB * 1.4), cw * 0.86);
  txt(c, 'PIXEL', cx - 3 * kt, y, kt, '#ffffff', 2, 1); txt(c, 'DRIFT', cx + 3 * kt, y, kt, '#ffd23f', 0, 1); y += kt * 7 + u * 3;
  const sw = 65 * kt, sq = Math.max(2, Math.round(sw / 26)); for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? '#ececec' : '#d8443c'; c.fillRect(cx - Math.round(sw / 2) + i * sq, y, sq, u * 2); } y += u * 6;
  // la pedana e l'auto
  const pr = Math.round(Math.min(cw * 0.36, h * (largo ? 0.27 : 0.145))), py = y + pr;
  c.fillStyle = '#2c313d'; c.beginPath(); c.arc(cx, py, pr, 0, 7); c.fill(); c.fillStyle = '#353b49'; c.beginPath(); c.arc(cx, py, pr - u * 2, 0, 7); c.fill();
  c.strokeStyle = '#464d5e'; c.lineWidth = u; for (let k = 0; k < 12; k++) { const a = time * 0.7 + k * Math.PI / 6; c.beginPath(); c.moveTo(cx + Math.cos(a) * pr * 0.82, py + Math.sin(a) * pr * 0.82); c.lineTo(cx + Math.cos(a) * pr * 0.94, py + Math.sin(a) * pr * 0.94); c.stroke(); }
  const mod = modelloAuto(opt.auto, opt.colori[opt.auto]), zt = Math.max(2, Math.floor(pr * 1.62 / mod.corpo.NX)), rot = time * 0.7;
  c.imageSmoothingEnabled = false;
  autoSu(c, mod, cx, py + zt * 4, rot, zt, Math.sin(time * 1.3) * 0.45, 0);
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const p of gFumo) { const r = p.r * zt * PXM, q = p.l / p.max; c.globalAlpha = 0.5 * (1 - q * q); c.drawImage(sbuffo(FUMI[opt.fumo][1]), cx + p.x * zt * PXM - r, py + zt * 4 + p.y * zt * PXM - r - p.l * 14 * zt, r * 2, r * 2); }
  c.globalAlpha = 1; y = py + pr + u * 4;
  txt(c, P.nome, cx, y, kFit(P.nome, kM, cw * 0.9), '#ffffff', 1, 1); y += M.hM + u * 2;
  txt(c, P.sotto, cx, y, kFit(P.sotto, kS, cw - m * 2), '#9fb0cc', 1, 1); y += M.hS + u * 4;
  ['POTENZA', 'AGILITÀ', 'ANGOLO'].forEach((l, i) => { const x = cx + (i - 1) * Math.round(cw * 0.31); txt(c, l, x, y, kS, '#c9d6ee', 1, 1);
    for (let k = 0; k < 5; k++) { c.fillStyle = k < P.voti[i] ? '#ffd23f' : '#3a4152'; c.fillRect(x - u * 12 + k * u * 5, y + M.hS + u * 2, u * 4, u * 3); } });
  y += M.hS + u * 9;
  // le scelte
  if (largo) y = Math.round(h * 0.07);
  const bw = Math.min(rw - m * 2, Math.round(M.S * 0.94)), bx = rx + Math.round((rw - bw) / 2), rh = M.hM + u * 4, bh = rh * VOCI.length + u * 2, rcx = rx + rw / 2;
  riquadro(c, bx, y, bw, bh, '#4a69bd', u);
  VOCI.forEach((l, i) => {
    const yy = y + u + i * rh, on = gSel === i, ty = yy + Math.round((rh - M.hM) / 2), v = valore(i), mostra = on ? '< ' + v + ' >' : v, kv = kFit(mostra, kM, bw - u * 10 - (l.length * 6 + 3) * kM);
    if (on) { c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(bx + u, yy, bw - 2 * u, rh); }
    txt(c, l, bx + u * 4, ty, kM, on ? '#ffffff' : '#9fb0cc', 0, 1); txt(c, mostra, bx + bw - u * 4, ty + Math.round((kM - kv) * 3.5), kv, on ? '#ffd23f' : '#e6ecf7', 2, 1);
    const vw = (mostra.length * 6 - 1) * kv;
    zone.push({ x: bx, y: yy, w: bw, h: rh, f: px => { const era = gSel === i; gSel = i; if (!era && px < bx + bw * 0.4) suoni.menu(); else cambia(i, px < bx + bw - u * 4 - vw / 2 ? -1 : 1); } });
  });
  y += bh + u * 3;
  txt(c, aiuto(gSel), rcx, y, kFit(aiuto(gSel), kS, rw - m * 2), '#c9d6ee', 1, 1); y += M.hS + u * 4;
  // record e medaglie della pista scelta con quest'auto
  const r = rec[def.id + ':' + opt.auto] || 0, med = ['#c98a4a', '#cfd4db', '#ffd23f'];
  if (opt.libera) txt(c, 'IN PROVA LIBERA I RECORD NON CONTANO', rcx, y, kFit('IN PROVA LIBERA I RECORD NON CONTANO', kS, rw - m * 2), '#7f8aa3', 1, 1);
  else { const s = 'RECORD ' + r, sw2 = (s.length * 6 - 1) * kS, tot = sw2 + u * 4 + 3 * u * 8, x0 = Math.round(rcx - tot / 2); txt(c, s, x0, y, kS, '#ffd23f', 0, 1);
    for (let k = 0; k < 3; k++) { c.fillStyle = r >= def.medaglie[k] ? med[k] : '#333a49'; c.fillRect(x0 + sw2 + u * 4 + k * u * 8, y - u, u * 6, M.hS + u * 2); } }
  y += M.hS + u * 3;
  if (!opt.libera) { const s = 'BRONZO ' + def.medaglie[0] + '  ARGENTO ' + def.medaglie[1] + '  ORO ' + def.medaglie[2]; txt(c, s, rcx, y, kFit(s, kS, rw - m * 2), '#7f8aa3', 1, 1); }
  y += M.hS + u * 5;
  const gw = Math.round(bw * 0.7), gh = M.hM + u * 8, gx = Math.round(rcx - gw / 2), acceso = Math.floor(time * 2.5) % 2 === 0;
  c.fillStyle = '#7a1f1c'; c.fillRect(gx, y, gw, gh); c.fillStyle = acceso ? '#e8554c' : '#d8443c'; c.fillRect(gx, y, gw - u, gh - u); c.fillStyle = '#b5332d'; c.fillRect(gx + u, y + u, gw - 2 * u, gh - 2 * u);
  txt(c, 'A: VIA!', rcx, y + u * 4, kM, acceso ? '#ffffff' : '#ffe680', 1, 1); zone.push({ x: gx, y, w: gw, h: gh, f: () => parti() });
  y += gh + u * 4;
  const guida = opt.gasAuto ? ['LEVA: STERZO   A O B: FRENO A MANO', 'LEVA INDIETRO: FRENO E RETROMARCIA'] : ['LEVA: STERZO   A: GAS   B: FRENO A MANO', 'LEVA INDIETRO: FRENO E RETROMARCIA'], kg = kFit(guida[0], kS, rw - m * 2);
  if (y + kg * 18 < h - m) guida.forEach((r, i) => txt(c, r, rcx, y + i * kg * 10, kg, '#7f8aa3', 1, 1));
  if (stato === 'prep') { c.fillStyle = 'rgba(6,8,12,0.72)'; c.fillRect(0, 0, w, h); txt(c, 'PREPARO LA PISTA...', w / 2, Math.round(h * 0.46), kFit('PREPARO LA PISTA...', kM, w * 0.9), '#ffd23f', 1, 1); }
}
function garageFumo(dt) {   // sulla pedana, qualche sbuffo dalle ruote dietro, per vedere il colore scelto
  const m = modelloAuto(opt.auto, opt.colori[opt.auto]), rot = time * 0.7;
  if (Math.random() < dt * 9) { const [lx, ly] = m.ruote[Math.random() < 0.5 ? 0 : 1], co = Math.cos(rot), si = Math.sin(rot); gFumo.push({ x: co * lx - si * ly, y: si * lx + co * ly, r: 0.25, l: 0, max: 0.9 + Math.random() * 0.5 }); }
  for (const p of gFumo) { p.l += dt; p.r += dt * 0.9; } if (gFumo.length && gFumo[0].l >= gFumo[0].max) gFumo.shift();
}
const pausaOk = () => { if (pausaSel === 0) { paused = false; tone(880, 0.05); } else if (pausaSel === 1) nuovaCorsa(); else alGarage(); };
const fineOk = () => { if (fineSel === 0) parti(); else alGarage(); };

const ICONA = ['................', '.ww.............', 'wwww............', 'wwwwk...........', '.wwkk...........', '..kk.kk.........', '.kk...kkrrr.....', '.k.....rrrrr....',
  '......krrgrrr...', '.......rgggrr...', '.......rrggrrr..', '........rrrrryy.', '.........rrryy..', '................', 'aaa.aaa.aaa.aaa.', '................'];
const gioco = {
  id: 'drift', name: 'PIXEL DRIFT', desc: 'DERAPATE A PUNTI',
  pad8: true, pad360: true, padMenu: () => !(stato === 'corsa' || stato === 'conta') || paused,   // in corsa la leva è libera (sterzo proporzionale)
  get keys() { return opt.gasAuto ? [['D', 'sterzo'], ['A', 'freno a mano'], ['START', 'pausa']] : [['D', 'sterzo'], ['A', 'gas'], ['B', 'freno a mano'], ['START', 'pausa']]; },
  icon(c, x, y, s) { drawIcon(c, ICONA, { w: '#e8e8e8', k: '#17181c', r: '#d83a34', g: '#38506e', y: '#fff6c8', a: '#ffd23f' }, x, y, s, '#4a4d56'); },
  enter() { attiva = true; if (stato === 'fine') stato = 'garage'; if (stato === 'corsa' || stato === 'conta') { paused = true; pausaSel = 0; } },
  leave() { attiva = false; musicaFerma(); if (stato === 'corsa' || stato === 'conta') paused = true; else libera(); motore(); salvaLS('dr_opt', opt); },
  hidden() { if (stato === 'corsa' || stato === 'conta') { paused = true; pausaSel = 0; } },
  update(dt) {
    time += dt; stT += dt;
    if (msg && (msg.l += dt) > 1.5) msg = null;
    musicaTick();
    if (stato === 'prep') { if (--daFare <= 0) nuovaCorsa(); return; }
    if (stato === 'garage') { garageFumo(dt); motore(); return; }
    if (paused) { motore(); return; }
    if (stato === 'conta') { const n = Math.floor(stT / 0.8); if (n !== G.contaN && n < 3) { G.contaN = n; suoni.conta(0); } if (stT >= 2.4) { stato = 'corsa'; stT = 0; suoni.conta(1); dici('VIA!', '#8fe07a', true); } }
    passoGioco(dt);
    motore();
  },
  draw(c, w, h) {
    vista.w = w; vista.h = h;
    if (stato === 'garage' || stato === 'prep' || !V || !car) { disegnaGarage(c, w, h); return; }
    zone = [];
    disegnaMondo(c, w, h); disegnaHUD(c, w, h);
    if (paused) pannello(c, w, h, 'PAUSA', '#ffd23f', [], [['RIPRENDI', () => { pausaSel = 0; pausaOk(); }], ['RICOMINCIA', () => { pausaSel = 1; pausaOk(); }], ['GARAGE', () => { pausaSel = 2; pausaOk(); }]], pausaSel);
    else if (stato === 'fine' && stT > 1) {
      const def = V.def, righe = [['PUNTI', String(G.punti)], ['DERAPATA MIGLIORE', String(G.best)], ['RECORD', String(rec[def.id + ':' + opt.auto] || 0)]];
      if (G.medaglia >= 0) righe.push([['MEDAGLIA DI BRONZO', "MEDAGLIA D'ARGENTO", "MEDAGLIA D'ORO"][G.medaglia], undefined, ['#c98a4a', '#cfd4db', '#ffd23f'][G.medaglia]]);
      if (G.nuovoRec && Math.floor(time * 4) % 2 === 0) righe.push(['NUOVO RECORD!']); else if (G.nuovoRec) righe.push(['']);
      pannello(c, w, h, def.tempo ? 'TEMPO SCADUTO' : 'TRAGUARDO!', '#ffd23f', righe, [['ANCORA', () => { fineSel = 0; fineOk(); }], ['GARAGE', () => { fineSel = 1; fineOk(); }]], fineSel);
    }
  },
  button(name, down) {
    if (stato === 'prep') return;
    const su = name === 'up', giu = name === 'down', ok = name === 'a' || name === 'start';
    if (stato === 'garage') {
      if (!down) return;
      if (su) { gSel = (gSel + VOCI.length - 1) % VOCI.length; suoni.menu(); } else if (giu) { gSel = (gSel + 1) % VOCI.length; suoni.menu(); }
      else if (name === 'left') cambia(gSel, -1); else if (name === 'right') cambia(gSel, 1); else if (ok) parti();
      return;
    }
    if (paused) { if (!down) return; if (su) { pausaSel = (pausaSel + 2) % 3; suoni.menu(); } else if (giu) { pausaSel = (pausaSel + 1) % 3; suoni.menu(); } else if (name === 'a') pausaOk(); else if (name === 'start') { paused = false; tone(880, 0.05); } return; }
    if (stato === 'fine') { if (!down || stT < 1.3) return; if (su || giu) { fineSel = 1 - fineSel; suoni.menu(); } else if (ok) fineOk(); else if (name === 'b') alGarage(); return; }
    if (name === 'start' && down) { paused = true; pausaSel = 0; tone(660, 0.05); }
  },
  pointer(type, x, y, id) {
    if (type === 'down') { gioco.dito = { id, x, y }; return; }
    if (type !== 'up' || !gioco.dito || gioco.dito.id !== id) { if (type === 'cancel') gioco.dito = null; return; }
    const d = gioco.dito; gioco.dito = null; if (Math.hypot(x - d.x, y - d.y) > vista.w * 0.05) return;
    if (stato === 'fine' && stT < 1.3) return;
    for (const z of zone) if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) { z.f(x); return; }
  }
};
if (window.__DR_DEBUG) window.__dr = {
  gioco, opt, rec, AUTO, PISTE, COLORI, FUMI, passoAuto, costruisci, muroVicino, fondoIn, modelloAuto, oggetti, cam, MUS, percorso, nuovaCorsa, parti, alGarage, fine,
  get stato() { return stato; }, set stato(v) { stato = v; }, get paused() { return paused; }, get V() { return V; }, get car() { return car; }, get G() { return G; }, get fumo() { return fumo; }, get zone() { return zone; }, get msg() { return msg; },
  set pilota(f) { pilota = f; }, get pilota() { return pilota; },
  avanti(n) { for (let i = 0; i < n; i++) gioco.update(1 / 60); return stato; }
};
return gioco;
})());
