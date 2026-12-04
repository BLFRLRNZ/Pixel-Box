// ===================== INCASTRO =====================
// Il rompicapo dei blocchi che cadono: i pezzi si incastrano, le righe piene spariscono.
// È disegnato alla definizione vera dello schermo (niente tela piccola ingrandita): la casella misura un numero intero di punti,
// così i bordi restano netti su qualunque telefono. Nome, disegni, colori e musica sono originali.
GAMES.push((() => {
const COLS = 10, ROWS = 20, HID = 2, TOT = ROWS + HID;   // due righe nascoste in cima, dove nascono i pezzi
// i sette pezzi: quattro caselle dentro un riquadro di lato n, ruotate di un quarto di giro per volta
const FORME = [
  { n: 4, c: [[0, 1], [1, 1], [2, 1], [3, 1]] },   // 0 barra
  { n: 2, c: [[0, 0], [1, 0], [0, 1], [1, 1]] },   // 1 quadrato
  { n: 3, c: [[1, 0], [0, 1], [1, 1], [2, 1]] },   // 2 a T
  { n: 3, c: [[1, 0], [2, 0], [0, 1], [1, 1]] },   // 3 a S
  { n: 3, c: [[0, 0], [1, 0], [1, 1], [2, 1]] },   // 4 a Z
  { n: 3, c: [[0, 0], [0, 1], [1, 1], [2, 1]] },   // 5 a J
  { n: 3, c: [[2, 0], [0, 1], [1, 1], [2, 1]] }    // 6 a L
];
const ROT = FORME.map(f => { const r = [f.c]; for (let k = 1; k < 4; k++) r.push(r[k - 1].map(([x, y]) => [f.n - 1 - y, x])); return r; });
// quando un pezzo ruotando sbatte, prova a scostarsi (verso il lato opposto alla rotazione, poi l'altro, poi in su)
const CALCI = [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [0, 1]], CALCI_I = CALCI.concat([[-2, 0], [2, 0], [0, -2], [-1, -2], [1, -2]]);
// colori dei sette pezzi, delle macerie (7) e del lampo (8); ogni pezzo ha anche un suo segno, così si riconosce senza il colore
const COL = ['#ef5d60', '#62d08a', '#f59e42', '#4fb3ff', '#a678f0', '#f6d24a', '#f078b4', '#8a93a6', '#ffffff'];
const MOTIVI = [
  ['....', 'hhhh', 'ssss', '....'], ['hhhs', 'h..s', 'h..s', 'ssss'], ['hhhh', '.ss.', '.ss.', '....'], ['...h', '..hs', '.hs.', 'hs..'],
  ['h...', 'sh..', '.sh.', '..sh'], ['h...', 'h...', 'h...', 'hsss'], ['...h', '...h', '...h', 'sssh'], ['s..s', '.ss.', '.ss.', 's..s']
];
const MODI = [
  { id: 'mara', nome: 'MARATONA', sotto: 'SENZA FINE E SEMPRE PIÙ VELOCE' },
  { id: 'r40', nome: '40 RIGHE', sotto: 'FAI 40 RIGHE NEL MINOR TEMPO', righe: 40, aTempo: 1 },
  { id: 'd2', nome: '2 MINUTI', sotto: 'PIÙ PUNTI CHE PUOI IN 2 MINUTI', durata: 120 },
  { id: 'scavo', nome: 'SCAVO', sotto: 'LIBERA IL CAMPO DALLE MACERIE', macerie: 10, aTempo: 1 }
];
// un colore di fondo per livello: [in alto, in basso, cornice]
const TEMI = [
  ['#1b2a4a', '#0d1426', '#4a69bd'], ['#2a1b4a', '#130d26', '#8e5bd8'], ['#123a3a', '#081c1e', '#2fb5a8'], ['#4a1b2e', '#260d18', '#e0567a'],
  ['#3a3212', '#1e1a08', '#d8b02f'], ['#1b3a1e', '#0d1e10', '#58b85a'], ['#3a2412', '#1e1208', '#e08a3c'], ['#262a33', '#12141a', '#9aa5bd']
];
const DAS = 0.15, ARR = 0.04, SOFT = 0.03, MOSSE = 15;       // attesa e ritmo dello spostamento tenuto, ritmo della discesa, mosse che rimandano il blocco
const grav = l => Math.max(0.012, 0.85 * Math.pow(0.8, l - 1));   // secondi per riga
const tLock = l => l > 12 ? Math.max(0.3, 0.5 - (l - 12) * 0.025) : 0.5;

const opt = { modo: 0, liv: 1, mus: 1, ombra: 1 }, rec = { mara: 0, r40: 0, d2: 0, scavo: 0 };
try { Object.assign(opt, JSON.parse(localStorage.getItem('in_opt') || '{}')); Object.assign(rec, JSON.parse(localStorage.getItem('in_rec') || '{}')); } catch (e) {}
opt.modo = clamp(opt.modo | 0, 0, MODI.length - 1); opt.liv = clamp(opt.liv | 0, 1, 15);
function salvaOpt() { try { localStorage.setItem('in_opt', JSON.stringify(opt)); localStorage.setItem('in_rec', JSON.stringify(rec)); } catch (e) {} }

// ---------- stato ----------
let state = 'menu', paused = false, time = 0, stT = 0, attiva = false;
let menuSel = 0, pausaSel = 0, modo = MODI[opt.modo];
const board = new Uint8Array(TOT * COLS);
let cur = null, coda = [], sacco = [], riserva = -1, riservaOk = true, buf = [];
let punti = 0, righe = 0, livello = 1, combo = -1, b2b = false, pezzi = 0, tempo = 0, nuovoRec = false, vinta = false;
let gravT = 0, lockT = 0, lockN = 0, dasDir = 0, dasT = 0, giuT = 0, giuFermo = false;
let pulizia = null, lampo = null, msg = null, fx = [], shake = 0, pericolo = false;
let zone = [], lay = null;

// ---------- suoni ----------
const sfx = {
  muovi() { tone(520, 0.025, 'square', 0.016); },
  ruota() { tone(760, 0.04, 'square', 0.024, 980); },
  no() { tone(170, 0.06, 'square', 0.028); },
  posa() { noise(0.06, 0.1); tone(140, 0.07, 'triangle', 0.09, 70); },
  cade() { noise(0.12, 0.2); tone(190, 0.12, 'triangle', 0.12, 55); },
  tieni() { seq([880, 1175], 0.045, 0.05, 0.03); },
  riga(n) { if (n >= 4) { seq([523, 659, 784, 1047, 1319, 1568], 0.08, 0.07, 0.05); noise(0.3, 0.16); } else seq([[660, 880], [660, 880, 1100], [660, 880, 1100, 1320]][n - 1], 0.06, 0.06, 0.045); },
  livello() { seq([784, 988, 1175, 1568], 0.07, 0.07, 0.04); },
  fine() { seq([523, 440, 349, 294, 220], 0.16, 0.14); },
  vinto() { seq([784, 988, 1175, 1568, 1976], 0.09, 0.09, 0.045); },
  menu() { tone(1318, 0.03, 'square', 0.03); },
  via() { seq([784, 1046, 1318], 0.07, 0.07); }
};

// ---------- musica (un motivo originale in re minore: otto battute che girano; accelera con il livello e quando il campo è quasi pieno) ----------
const BATTUTE = [   // [sedicesimo, nota, durata]
  [[0, 74, 2], [2, 77, 2], [4, 81, 3], [7, 79, 1], [8, 77, 2], [10, 74, 2], [12, 77, 3], [15, 76, 1]],
  [[0, 76, 2], [2, 79, 2], [4, 76, 3], [7, 74, 1], [8, 72, 2], [10, 76, 2], [12, 79, 4]],
  [[0, 77, 2], [2, 74, 2], [4, 70, 3], [7, 72, 1], [8, 74, 2], [10, 77, 2], [12, 82, 3], [15, 81, 1]],
  [[0, 81, 3], [3, 79, 1], [4, 76, 2], [6, 73, 2], [8, 76, 4], [12, 69, 2], [14, 73, 2]],
  [[0, 77, 2], [2, 81, 2], [4, 84, 3], [7, 81, 1], [8, 77, 2], [10, 81, 2], [12, 84, 4]],
  [[0, 79, 2], [2, 84, 2], [4, 79, 3], [7, 76, 1], [8, 72, 2], [10, 76, 2], [12, 79, 3], [15, 77, 1]],
  [[0, 79, 2], [2, 82, 2], [4, 79, 3], [7, 77, 1], [8, 74, 2], [10, 79, 2], [12, 82, 2], [14, 79, 2]],
  [[0, 81, 2], [2, 79, 2], [4, 76, 2], [6, 73, 2], [8, 69, 2], [10, 73, 2], [12, 76, 2], [14, 81, 2]]
];
const ACCORDI = [[50, 3], [48, 4], [46, 4], [45, 4], [53, 4], [48, 4], [55, 3], [45, 4]];   // fondamentale e terza (minore o maggiore) di ogni battuta
const LEAD = new Array(128).fill(null); BATTUTE.forEach((b, i) => b.forEach(([s, n, d]) => { LEAD[i * 16 + s] = [n, d]; }));
const MUS = { on: false, zitta: false, step: 0, next: 0, out: null, w: null };
const mfreq = n => 440 * Math.pow(2, (n - 69) / 12);
function musicaVia() {
  if (!actx || !master) return;
  if (!MUS.out) {
    MUS.out = actx.createGain(); MUS.out.connect(master);
    const pw = duty => { const N = 24, re = new Float32Array(N), im = new Float32Array(N); for (let k = 1; k < N; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * duty); return actx.createPeriodicWave(re, im); };
    MUS.w = [pw(0.25), pw(0.125)];
  }
  MUS.out.gain.cancelScheduledValues(actx.currentTime); MUS.out.gain.value = 0.3;
  MUS.step = 0; MUS.next = actx.currentTime + 0.08; MUS.on = true; MUS.zitta = false;
}
function musicaFerma(zitta) { MUS.on = false; if (zitta) MUS.zitta = true; if (MUS.out && actx) MUS.out.gain.setTargetAtTime(0, actx.currentTime, 0.05); }
function mNota(wave, f, t, dur, vol) {
  const o = actx.createOscillator(), gn = actx.createGain();
  if (wave) o.setPeriodicWave(wave); else o.type = 'triangle';
  o.frequency.setValueAtTime(f, t);
  gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(vol, t + 0.006);
  gn.gain.setValueAtTime(vol, t + Math.max(0.012, dur - 0.03)); gn.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(gn); gn.connect(MUS.out); o.start(t); o.stop(t + dur + 0.02);
}
function mColpo(kind, t) {
  if (kind === 0) { const o = actx.createOscillator(), gn = actx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.09); gn.gain.setValueAtTime(0.4, t); gn.gain.exponentialRampToValueAtTime(0.001, t + 0.12); o.connect(gn); gn.connect(MUS.out); o.start(t); o.stop(t + 0.14); return; }
  if (!noiseBuf) return;
  const s = actx.createBufferSource(), f = actx.createBiquadFilter(), gn = actx.createGain(), dur = kind === 1 ? 0.1 : 0.03;
  s.buffer = noiseBuf; f.type = kind === 1 ? 'bandpass' : 'highpass'; f.frequency.value = kind === 1 ? 1800 : 7000;
  gn.gain.setValueAtTime(kind === 1 ? 0.16 : 0.06, t); gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(gn); gn.connect(MUS.out); s.start(t); s.stop(t + dur + 0.01);
}
function musicaTick() {
  if (!opt.mus || !attiva) { if (MUS.on) musicaFerma(); return; }
  if (!MUS.on) { if (!MUS.zitta && actx && master) musicaVia(); return; }
  if (!aok() || (state === 'play' && paused)) { MUS.next = actx.currentTime + 0.1; return; }
  const bpm = state === 'play' ? (120 + Math.min(livello - 1, 14) * 3) * (pericolo ? 1.12 : 1) : 112, spb = 60 / bpm / 4;
  if (MUS.next < actx.currentTime - 0.2) MUS.next = actx.currentTime + 0.05;
  while (MUS.next < actx.currentTime + 0.12) {
    const st = MUS.step, t = MUS.next, b = st % 16, [fond, terza] = ACCORDI[st >> 4];
    if (LEAD[st]) mNota(MUS.w[0], mfreq(LEAD[st][0]), t, LEAD[st][1] * spb * 0.9, 0.05);
    if (b % 2 === 0) mNota(null, mfreq(fond + [0, 7, 12, 7][(b >> 1) % 4]), t, spb * 1.7, 0.12);
    else mNota(MUS.w[1], mfreq(fond + 12 + [0, terza, 7, 12][(b >> 1) % 4]), t, spb * 1.5, 0.02);
    if (b === 0 || b === 8) mColpo(0, t);
    if (b === 4 || b === 12) mColpo(1, t);
    if (b % 4 === 2) mColpo(2, t);
    MUS.step = (st + 1) % 128; MUS.next += spb;
  }
}

// ---------- regole ----------
function urta(t, r, x, y) {
  for (const [cx, cy] of ROT[t][r]) { const px = x + cx, py = y + cy; if (px < 0 || px >= COLS || py >= TOT) return true; if (py >= 0 && board[py * COLS + px]) return true; }
  return false;
}
function sacchetto() { const a = [0, 1, 2, 3, 4, 5, 6]; for (let i = 6; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function riempi() { while (coda.length < 5) { if (!sacco.length) sacco = sacchetto(); coda.push(sacco.pop()); } }
function prossimo() { riempi(); const t = coda.shift(); riempi(); return t; }
function macerieRimaste() { let n = 0; for (let y = 0; y < TOT; y++) for (let x = 0; x < COLS; x++) if (board[y * COLS + x] === 8) { n++; break; } return n; }
function nuova() {
  modo = MODI[opt.modo];
  board.fill(0); coda = []; riserva = -1; riservaOk = true; buf = [];
  do sacco = sacchetto(); while ([1, 3, 4].includes(sacco[6]));   // il primo pezzo non è mai un quadrato, una S o una Z
  punti = 0; righe = 0; livello = opt.liv; combo = -1; b2b = false; pezzi = 0; tempo = 0; nuovoRec = false; vinta = false;
  pulizia = null; lampo = null; msg = null; fx = []; shake = 0; dasDir = 0; dasT = 0; pericolo = false;
  if (modo.macerie) {
    let buco = -1;
    for (let i = 0; i < modo.macerie; i++) { let b; do b = Math.floor(Math.random() * COLS); while (b === buco); buco = b; for (let x = 0; x < COLS; x++) board[(TOT - 1 - i) * COLS + x] = x === b ? 0 : 8; }
  }
  state = 'play'; stT = 0; paused = false; pausaSel = 0;
  sfx.via(); salvaOpt(); if (opt.mus) musicaVia();
  nasce(prossimo());
}
function nasce(t) {
  const n = FORME[t].n;
  cur = { t, r: 0, x: (COLS - n) >> 1, y: 0, low: 0 };
  gravT = 0; lockT = 0; lockN = 0; giuT = 0; giuFermo = BTN.down;   // il tasto giù va ripremuto per ogni pezzo, così il prossimo non precipita
  // nasce in cima al campo, tutto in vista; se lì è occupato, più su (nelle due righe nascoste); se non c'è posto nemmeno lì, la partita è finita
  let y = HID - (t === 0 ? 1 : 0); while (y >= 0 && urta(t, 0, cur.x, y)) y--;
  if (y < 0) return finePartita(false);
  cur.y = cur.low = y;
  const b = buf; buf = [];   // i tasti premuti mentre le righe sparivano
  for (const k of b) { if (k === 'a') ruota(1); else if (k === 'b') ruota(-1); else if (k === 'c') tieni(); }
}
function toccato() {
  if (cur.y > cur.low) { cur.low = cur.y; lockN = 0; }
  if (urta(cur.t, cur.r, cur.x, cur.y + 1) && lockN < MOSSE) { lockT = 0; lockN++; }
}
function muovi(dx, zitto) {
  if (!cur || urta(cur.t, cur.r, cur.x + dx, cur.y)) return false;
  cur.x += dx; toccato(); if (!zitto) sfx.muovi(); else tone(520, 0.02, 'square', 0.01);
  return true;
}
function ruota(d) {
  if (!cur) return false;
  if (cur.t === 1) { sfx.ruota(); return true; }
  const r2 = (cur.r + d + 4) % 4;
  for (const [kx, ky] of (cur.t === 0 ? CALCI_I : CALCI)) {
    const x = cur.x + kx * d, y = cur.y + ky;
    if (!urta(cur.t, r2, x, y)) { cur.r = r2; cur.x = x; cur.y = y; toccato(); sfx.ruota(); return true; }
  }
  sfx.no(); return false;
}
function giu(soft) {
  if (!cur || urta(cur.t, cur.r, cur.x, cur.y + 1)) return false;
  cur.y++; gravT = 0; lockT = 0; if (soft) punti++;
  if (cur.y > cur.low) { cur.low = cur.y; lockN = 0; }
  return true;
}
function cade() {
  if (!cur) return;
  const y0 = cur.y; while (!urta(cur.t, cur.r, cur.x, cur.y + 1)) cur.y++;
  punti += 2 * (cur.y - y0);
  if (cur.y > y0) { const xs = new Set(ROT[cur.t][cur.r].map(c => c[0])); for (const x of xs) fx.push({ k: 1, x: cur.x + x, y0: y0, y1: cur.y, l: 0.18, l0: 0.18, c: cur.t }); }
  fissa(true);
}
function tieni() {
  if (!cur || !riservaOk) { sfx.no(); return; }
  const t = cur.t, r = riserva; riserva = t; riservaOk = false; sfx.tieni();
  nasce(r < 0 ? prossimo() : r);
}
function fissa(forte) {
  const celle = []; let visibili = 0;
  for (const [cx, cy] of ROT[cur.t][cur.r]) { const px = cur.x + cx, py = cur.y + cy; if (py < 0) continue; board[py * COLS + px] = cur.t + 1; celle.push([px, py]); if (py >= HID) visibili++; }
  lampo = { celle, t: 0.1 }; pezzi++; riservaOk = true; cur = null;
  if (forte) { sfx.cade(); shake = Math.max(shake, 0.07); } else sfx.posa();
  const piene = [];
  for (let y = 0; y < TOT; y++) { let k = 0; for (let x = 0; x < COLS; x++) if (board[y * COLS + x]) k++; if (k === COLS) piene.push(y); }
  if (!piene.length) { combo = -1; if (!visibili) return finePartita(false); return nasce(prossimo()); }
  const n = piene.length, testo = []; combo++;
  let p = [0, 100, 300, 500, 800][n] * livello;
  if (n === 4) { if (b2b) { p = Math.round(p * 1.5); testo.push('POKER DI FILA!'); } else testo.push('POKER!'); b2b = true; shake = 0.32; }
  else { b2b = false; if (n > 1) testo.push(n === 2 ? 'DOPPIA' : 'TRIPLA'); }
  if (combo > 0) { p += 50 * combo * livello; testo.push('COMBO x' + (combo + 1)); }
  punti += p; righe += n; testo.push('+' + p);
  msg = { righe: testo, t: 0 };
  for (const y of piene) for (let x = 0; x < COLS; x++) for (let k = 0; k < (n === 4 ? 2 : 1); k++)
    fx.push({ k: 0, x: x + 0.5, y: y + 0.5, vx: (Math.random() - 0.5) * 12, vy: -3 - Math.random() * 8, l: 0.45 + Math.random() * 0.35, l0: 0.8, c: board[y * COLS + x] - 1 });
  sfx.riga(n);
  pulizia = { rows: piene, t: 0, d: n === 4 ? 0.42 : 0.3 };
}
function crolla() {
  const rows = pulizia.rows; pulizia = null;
  for (const y of rows) { board.copyWithin(COLS, 0, y * COLS); board.fill(0, 0, COLS); }
  if (modo.id === 'mara') { const nl = opt.liv + Math.floor(righe / 10); if (nl > livello) { livello = nl; sfx.livello(); if (msg) msg.righe.push('LIVELLO ' + nl); } }
  if (board.every(v => !v)) { const p = 1500 * livello; punti += p; msg = { righe: ['CAMPO PULITO!', '+' + p], t: 0 }; }
  if (modo.righe && righe >= modo.righe) return finePartita(true);
  if (modo.macerie && !macerieRimaste()) return finePartita(true);
  nasce(prossimo());
}
function finePartita(v) {
  vinta = v; state = 'over'; stT = 0; pulizia = null; paused = false; nuovoRec = false;
  const id = modo.id;
  if (modo.aTempo) { if (v) { const ms = Math.round(tempo * 1000); if (!rec[id] || ms < rec[id]) { rec[id] = ms; nuovoRec = true; } } }
  else if (punti > (rec[id] || 0)) { rec[id] = punti; nuovoRec = true; }
  salvaOpt(); try { localStorage.removeItem('in_partita'); } catch (e) {}
  musicaFerma(true); if (v) sfx.vinto(); else sfx.fine();
}
// la partita in corso resta salvata: se il telefono chiude l'app, si riparte da dove si era (in pausa)
function salvaPartita() {
  try {
    if (state === 'play' && pulizia) crolla();
    if (state !== 'play' || !cur) { localStorage.removeItem('in_partita'); return; }
    localStorage.setItem('in_partita', JSON.stringify({ v: 1, b: Array.from(board), cur, coda, sacco, riserva, riservaOk, punti, righe, livello, combo, b2b, pezzi, tempo, modo: opt.modo, liv: opt.liv }));
  } catch (e) {}
}
function caricaPartita() {
  try {
    const o = JSON.parse(localStorage.getItem('in_partita') || 'null');
    if (!o || o.v !== 1 || !o.cur || !o.b || o.b.length !== TOT * COLS || !MODI[o.modo] || !ROT[o.cur.t]) return;
    opt.modo = o.modo; opt.liv = clamp(o.liv | 0, 1, 15); modo = MODI[o.modo];
    board.set(o.b); cur = o.cur; coda = o.coda || []; sacco = o.sacco || []; riserva = o.riserva; riservaOk = !!o.riservaOk;
    punti = o.punti | 0; righe = o.righe | 0; livello = Math.max(1, o.livello | 0); combo = o.combo | 0; b2b = !!o.b2b; pezzi = o.pezzi | 0; tempo = +o.tempo || 0;
    riempi(); state = 'play'; paused = true; pausaSel = 0;
  } catch (e) {}
}
caricaPartita();
function pausa(on) {
  if (state !== 'play') return;
  if (on) { salvaPartita(); if (state !== 'play') return; paused = true; pausaSel = 0; tone(660, 0.05); }
  else { paused = false; dasDir = 0; giuFermo = BTN.down; tone(880, 0.05); }
}
function pausaOk() {
  if (pausaSel === 0) pausa(false);
  else if (pausaSel === 1) nuova();
  else { state = 'menu'; stT = 0; paused = false; cur = null; try { localStorage.removeItem('in_partita'); } catch (e) {} MUS.zitta = false; sfx.menu(); }
}
function cambia(d) {
  if (menuSel === 0) opt.modo = (opt.modo + d + MODI.length) % MODI.length;
  else if (menuSel === 1) opt.liv = (opt.liv - 1 + d + 15) % 15 + 1;
  else if (menuSel === 2) { opt.mus = opt.mus ? 0 : 1; if (!opt.mus) musicaFerma(); }
  else opt.ombra = opt.ombra ? 0 : 1;
  sfx.menu(); salvaOpt();
}

// ---------- il tempo che passa ----------
const demo = []; for (let i = 0; i < 9; i++) demo.push({ t: i % 7, r: i % 4, x: (i * 0.37 + 0.05) % 0.9, y: 1 - i * 0.14, v: 0.05 + (i % 3) * 0.02 });
function update(dt) {
  time += dt; stT += dt;
  if (shake > 0) shake -= dt;
  if (lampo && (lampo.t -= dt) <= 0) lampo = null;
  if (msg && (msg.t += dt) > 1.5) msg = null;
  if (fx.length) { for (const p of fx) { p.l -= dt; if (p.k === 0) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 32 * dt; } } fx = fx.filter(p => p.l > 0); }
  musicaTick();
  if (state === 'menu') { for (const p of demo) { p.y += p.v * dt; if (p.y > 1.05) { p.y = -0.2; p.x = Math.random() * 0.9; p.t = Math.floor(Math.random() * 7); p.r = Math.floor(Math.random() * 4); } } return; }
  if (state !== 'play' || paused) return;
  tempo += dt;
  if (modo.durata && tempo >= modo.durata) { tempo = modo.durata; return finePartita(true); }
  // lo spostamento tenuto: una mossa subito, poi dopo una breve attesa va a raffica
  if (dasDir) {
    if (BTN[dasDir < 0 ? 'left' : 'right']) {
      dasT += dt;
      if (pulizia || !cur) dasT = Math.min(dasT, DAS);
      else while (dasT >= DAS) { dasT -= ARR; if (!muovi(dasDir, true)) { dasT = DAS; break; } }
    } else dasDir = 0;
  }
  if (pulizia) { pulizia.t += dt; if (pulizia.t >= pulizia.d) crolla(); return; }
  if (!cur) return;
  const scende = BTN.down && !giuFermo;
  if (scende) { giuT += dt; while (giuT >= SOFT) { giuT -= SOFT; if (!giu(true)) { giuT = 0; break; } } }
  if (!urta(cur.t, cur.r, cur.x, cur.y + 1)) {
    lockT = 0; gravT += dt; const g = grav(livello);
    while (gravT >= g) { gravT -= g; if (!giu(false)) break; }
  } else {
    gravT = 0; lockT += dt * (scende ? 3 : 1);
    if (lockT >= tLock(livello)) fissa(false);
  }
  pericolo = false;
  if (state === 'play') for (let i = HID * COLS; i < (HID + 4) * COLS; i++) if (board[i]) { pericolo = true; break; }
}

// ---------- disegno ----------
// il carattere del gioco, 5×7 punti (più leggibile di quello 3×5 degli schermi LCD): un numero per riga, un bit per punto
const F57 = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 14], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31], '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31], '3': [30, 1, 1, 14, 1, 1, 30],
  '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14], '6': [14, 16, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8], '8': [14, 17, 17, 14, 17, 17, 14], '9': [14, 17, 17, 15, 1, 1, 14],
  ' ': [0, 0, 0, 0, 0, 0, 0], '!': [4, 4, 4, 4, 4, 0, 4], '.': [0, 0, 0, 0, 0, 12, 12], ':': [0, 12, 12, 0, 12, 12, 0], '-': [0, 0, 0, 31, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0],
  '/': [1, 1, 2, 4, 8, 16, 16], '?': [14, 17, 1, 2, 4, 0, 4], 'x': [0, 0, 17, 10, 4, 10, 17], '<': [2, 4, 8, 16, 8, 4, 2], '>': [8, 4, 2, 1, 2, 4, 8], '=': [0, 0, 31, 0, 31, 0, 0], 'Ù': [8, 4, 17, 17, 17, 17, 14]
};
function mix(a, t, b) { const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], A = p(a), B = p(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }
const SPR = {};
function sprite(ci, s) {
  const key = ci * 4096 + s; if (SPR[key]) return SPR[key];
  const c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d'), base = COL[ci], R = i => Math.round(i * s / 8);
  const rect = (x0, y0, x1, y1, col) => { g.fillStyle = col; g.fillRect(R(x0), R(y0), R(x1) - R(x0), R(y1) - R(y0)); };
  rect(0, 0, 8, 8, mix(base, 0.5, '#000000'));      // spigoli in ombra (in basso e a destra)
  rect(0, 0, 7, 7, mix(base, 0.42, '#ffffff'));     // spigoli in luce (in alto e a sinistra)
  rect(1, 1, 7, 7, base);
  const M = MOTIVI[ci];
  if (M && s >= 8) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const ch = M[j][i]; if (ch !== '.') rect(2 + i, 2 + j, 3 + i, 3 + j, ch === 'h' ? mix(base, 0.3, '#ffffff') : mix(base, 0.24, '#000000')); }
  return SPR[key] = c;
}
function txt(c, s, x, y, k, col, al, om) {   // k: punti veri per punto del carattere; al: 0 da sinistra, 1 centrato, 2 da destra; om: con l'ombra
  s = String(s); const wd = (s.length * 6 - 1) * k;
  x = Math.round(al === 1 ? x - wd / 2 : al === 2 ? x - wd : x); y = Math.round(y);
  for (let pass = om ? 0 : 1; pass < 2; pass++) {
    c.fillStyle = pass ? col : 'rgba(0,0,0,0.55)'; const o = pass ? 0 : k;
    for (let n = 0; n < s.length; n++) { const g = F57[s[n]] || F57['?']; for (let r = 0; r < 7; r++) for (let i = 0; i < 5; i++) if (g[r] & (16 >> i)) c.fillRect(x + o + (n * 6 + i) * k, y + o + r * k, k, k); }
  }
}
const kFit = (s, kmax, maxW) => Math.max(1, Math.min(kmax, Math.floor(maxW / (String(s).length * 6 - 1))));
function riquadro(c, x, y, w, h, col, u) {
  c.fillStyle = 'rgba(6,9,16,0.62)'; c.fillRect(x, y, w, h);
  c.fillStyle = col; c.globalAlpha = 0.75; c.fillRect(x, y, w, u); c.fillRect(x, y + h - u, w, u); c.fillRect(x, y + u, u, h - 2 * u); c.fillRect(x + w - u, y + u, u, h - 2 * u); c.globalAlpha = 1;
}
const fmtT = (s, dec) => { s = Math.floor(s * 10 + 1e-6) / 10; const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + (dec ? r.toFixed(1) : String(Math.floor(r))); };
const recTxt = mo => mo.aTempo ? (rec[mo.id] ? fmtT(rec[mo.id] / 1000, 1) : '---') : String(rec[mo.id] || 0);

// le misure: tutto discende dalla casella (cs), che è il numero intero più grande che fa stare campo, pannello e testata
function layout(w, h) {
  if (lay && lay.w === w && lay.h === h) return lay;
  let aw = w, ah = h;
  if (aw / ah > 0.92) aw = Math.round(ah * 0.92); else if (aw / ah < 0.58) ah = Math.round(aw / 0.58);
  const x0 = Math.round((w - aw) / 2), y0 = Math.round((h - ah) / 2), m = Math.max(3, Math.round(aw * 0.02));
  const cs = Math.max(4, Math.floor(Math.min((aw - 3 * m) / (COLS + 4.6), (ah - 3 * m) / (ROWS + 2.1))));
  const u = Math.max(1, Math.round(cs / 10)), fw = cs * COLS, fh = cs * ROWS;
  const pw = Math.min(aw - 3 * m - fw, Math.round(cs * 5.4)), hh = Math.min(ah - 3 * m - fh, Math.round(cs * 2.6));
  const hw = fw + m + pw, hx = x0 + Math.round((aw - hw) / 2), hy = y0 + Math.round((ah - (hh + m + fh)) / 2);
  const kS = Math.max(1, Math.round(cs / 15)), kM = Math.max(2, Math.round(cs / 10.5)), kB = Math.max(2, Math.round(cs / 7.2)), hS = kS * 7, hM = kM * 7, hB = kB * 7;   // tre misure di scritta e le loro altezze
  const px = hx + fw + m, py = hy + hh + m, mc = Math.max(3, Math.floor(Math.min((pw - 4 * u) / 4.6, cs * 0.72)));
  const lh = hS + u * 2, nbY = py + lh, nbH = Math.round(mc * 8.3), ry = nbY + nbH + m, rbY = ry + lh, rbH = Math.round(mc * 3.1);
  const sy = rbY + rbH + m, sh = hS + u + hM + Math.round(m * 0.9);
  return lay = { w, h, x0, y0, aw, ah, m, cs, u, fw, fh, fx: hx, fy: py, px, py, pw, hx, hy, hw, hh, kS, kM, kB, hS, hM, hB, mc, lh, nbY, nbH, ry, rbY, rbH, sy, sh };
}
// lo strato fermo (fondo, cornici, etichette): si ridisegna solo quando cambiano misure, livello o modo
let stCv = null, stKey = '';
function strato(L, gioco) {
  const tema = ((gioco ? livello : opt.liv) - 1) % TEMI.length, key = L.w + 'x' + L.h + ':' + tema + ':' + (gioco ? modo.id : 'menu');
  if (key === stKey) return stCv;
  if (!stCv) stCv = document.createElement('canvas');
  if (stCv.width !== L.w || stCv.height !== L.h) { stCv.width = L.w; stCv.height = L.h; }
  stKey = key;
  const s = stCv.getContext('2d'), T = TEMI[tema], u = L.u, cs = L.cs;
  const gr = s.createLinearGradient(0, 0, 0, L.h); gr.addColorStop(0, T[0]); gr.addColorStop(1, T[1]); s.fillStyle = gr; s.fillRect(0, 0, L.w, L.h);
  const q = cs * 2; s.fillStyle = 'rgba(255,255,255,0.028)';
  for (let j = 0, y = (L.y0 % q) - q; y < L.h; y += q, j++) for (let i = 0, x = (L.x0 % q) - q; x < L.w; x += q, i++) if ((i + j) % 2 === 0) s.fillRect(x, y, q, q);
  if (!gioco) return stCv;
  // il campo: cornice in rilievo, fondo scuro, quadretti appena accennati
  const b = u * 2, X = L.fx, Y = L.fy;
  s.fillStyle = mix(T[2], 0.45, '#000000'); s.fillRect(X - b, Y - b, L.fw + 2 * b, L.fh + 2 * b);
  s.fillStyle = mix(T[2], 0.3, '#ffffff'); s.fillRect(X - b, Y - b, L.fw + 2 * b - u, L.fh + 2 * b - u);
  s.fillStyle = T[2]; s.fillRect(X - b + u, Y - b + u, L.fw + 2 * b - 2 * u, L.fh + 2 * b - 2 * u);
  s.fillStyle = '#070a12'; s.fillRect(X, Y, L.fw, L.fh);
  const lw = Math.max(1, Math.round(u / 3)); s.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 1; i < COLS; i++) s.fillRect(X + i * cs - (lw >> 1), Y, lw, L.fh);
  for (let j = 1; j < ROWS; j++) s.fillRect(X, Y + j * cs - (lw >> 1), L.fw, lw);
  // testata e pannello
  const pad = u * 2, soft = '#9fb0cc';
  riquadro(s, L.hx, L.hy, L.hw, L.hh, T[2], u);
  txt(s, 'PUNTI', L.hx + pad + u, L.hy + pad, L.kS, soft, 0);
  txt(s, modo.durata ? 'RESTANO' : 'TEMPO', L.hx + L.hw - pad - u, L.hy + pad, L.kS, soft, 2);
  txt(s, 'PROSSIMI', L.px, L.py, L.kS, soft, 0); riquadro(s, L.px, L.nbY, L.pw, L.nbH, T[2], u);
  txt(s, 'RISERVA', L.px, L.ry, L.kS, soft, 0); riquadro(s, L.px, L.rbY, L.pw, L.rbH, T[2], u);
  ['LIVELLO', modo.macerie ? 'MACERIE' : 'RIGHE', 'RECORD'].forEach((l, i) => txt(s, l, L.px, L.sy + i * L.sh, L.kS, soft, 0));
  txt(s, modo.nome, L.px + L.pw / 2, L.py + L.fh - L.hS, L.kS, mix(T[2], 0.35, '#ffffff'), 1);
  return stCv;
}
function mini(c, t, cx, cy, s) {   // un pezzo in piccolo, centrato
  const cells = ROT[t][0]; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (const [x, y] of cells) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const ox = Math.round(cx - (x0 + x1 + 1) / 2 * s), oy = Math.round(cy - (y0 + y1 + 1) / 2 * s), im = sprite(t, s);
  for (const [x, y] of cells) c.drawImage(im, ox + x * s, oy + y * s);
}
function ombra(c, x, y, s, col) {   // dove andrà a posarsi il pezzo
  const b = Math.max(1, Math.round(s / 8));
  c.fillStyle = col; c.globalAlpha = 0.14; c.fillRect(x, y, s, s);
  c.globalAlpha = 0.6; c.fillRect(x, y, s, b); c.fillRect(x, y + s - b, s, b); c.fillRect(x, y + b, b, s - 2 * b); c.fillRect(x + s - b, y + b, b, s - 2 * b); c.globalAlpha = 1;
}
function drawMenu(c, L) {
  zone = [];
  c.drawImage(strato(L, false), 0, 0);
  const T = TEMI[(opt.liv - 1) % TEMI.length], u = L.u, cx = L.x0 + L.aw / 2;
  const TIT = 'INCASTRO', bl = Math.max(2, Math.floor(L.aw * 0.9 / (TIT.length * 6 - 1))), tx = L.x0 + Math.round((L.aw - (TIT.length * 6 - 1) * bl) / 2), ty = L.y0 + Math.round(L.ah * 0.075);
  // sullo sfondo scendono dei pezzi, appena visibili (non dietro al titolo, che deve restare leggibile)
  const ds = Math.max(4, Math.round(L.cs * 0.8)), sotto = ty + bl * 8;
  c.save(); c.beginPath(); c.rect(0, sotto, L.w, L.h - sotto); c.clip(); c.globalAlpha = 0.11;
  for (const p of demo) { const im = sprite(p.t, ds); for (const [x, y] of ROT[p.t][p.r]) c.drawImage(im, Math.round(L.x0 + p.x * L.aw) + x * ds, Math.round(L.y0 + p.y * L.ah) + y * ds); }
  c.restore(); c.globalAlpha = 1;
  // il titolo, fatto di blocchi
  for (let n = 0; n < TIT.length; n++) {
    const g = F57[TIT[n]], im = sprite(n % 7, bl), dy = Math.round(Math.sin(time * 2.2 + n * 0.7) * bl * 0.4);
    for (let r = 0; r < 7; r++) for (let i = 0; i < 5; i++) if (g[r] & (16 >> i)) c.drawImage(im, tx + (n * 6 + i) * bl, ty + r * bl + dy);
  }
  txt(c, 'I BLOCCHI CHE CADONO', cx, ty + bl * 8 + u * 2, L.kS, '#c9d6ee', 1, 1);
  // le scelte
  const voci = [['MODO', MODI[opt.modo].nome], ['LIVELLO', String(opt.liv)], ['MUSICA', opt.mus ? 'SI' : 'NO'], ['OMBRA', opt.ombra ? 'SI' : 'NO']];
  const bw = Math.min(L.aw - 2 * L.m, L.cs * 14), bx = L.x0 + Math.round((L.aw - bw) / 2), rh = L.hM + u * 5, by = L.y0 + Math.round(L.ah * 0.33), bh = rh * voci.length + u * 4;
  riquadro(c, bx, by, bw, bh, T[2], u);
  voci.forEach(([l, v], i) => {
    const y = by + u * 2 + i * rh, sel = menuSel === i, ty2 = y + Math.round((rh - L.hM) / 2);
    if (sel) { c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(bx + u, y, bw - 2 * u, rh); }
    txt(c, l, bx + u * 4, ty2, L.kM, sel ? '#ffffff' : '#9fb0cc', 0, 1);
    txt(c, sel ? '< ' + v + ' >' : v, bx + bw - u * 4, ty2, L.kM, sel ? '#ffd23f' : '#e6ecf7', 2, 1);
    const vw = (v.length + 4) * 6 * L.kM;   // tocco: a sinistra sceglie la voce; sul valore, la metà sinistra torna indietro e la destra va avanti
    zone.push({ x: bx, y, w: bw, h: rh, f: px => { const era = menuSel === i; menuSel = i; if (!era && px < bx + bw * 0.4) sfx.menu(); else cambia(px < bx + bw - u * 4 - vw / 2 ? -1 : 1); } });
  });
  let y = by + bh + L.m;
  txt(c, MODI[opt.modo].sotto, cx, y, L.kS, '#c9d6ee', 1, 1); y += L.hS + L.kS * 4;
  txt(c, 'RECORD ' + recTxt(MODI[opt.modo]), cx, y, L.kS, '#ffd23f', 1, 1); y += L.hS + L.kS * 8;
  const gw = Math.round(bw * 0.72), gh = L.hM + u * 8, gx = L.x0 + Math.round((L.aw - gw) / 2), acceso = Math.floor(time * 2.5) % 2 === 0;
  c.fillStyle = mix(T[2], 0.45, '#000000'); c.fillRect(gx, y, gw, gh); c.fillStyle = mix(T[2], acceso ? 0.25 : 0.05, '#ffffff'); c.fillRect(gx, y, gw - u, gh - u); c.fillStyle = mix(T[2], 0.2, '#000000'); c.fillRect(gx + u, y + u, gw - 2 * u, gh - 2 * u);
  txt(c, 'A: GIOCA', cx, y + u * 4, L.kM, acceso ? '#ffffff' : '#ffe680', 1, 1);
  zone.push({ x: gx, y, w: gw, h: gh, f: () => nuova() });
  const aiuto = ['CROCE: SPOSTA   GIÙ: SCENDE   SU: CADE', 'A B: RUOTA   C: RISERVA   START: PAUSA', 'COL DITO: TRASCINA  TOCCA  LANCIA GIÙ'];
  const ka = kFit(aiuto[0], L.kS, L.aw - 2 * L.m);
  aiuto.forEach((r, i) => txt(c, r, cx, L.y0 + L.ah - L.m - (aiuto.length - i) * ka * 11, ka, '#8fa3c4', 1, 1));
}
function drawPausa(c, L) {
  c.fillStyle = 'rgba(6,9,16,0.94)'; c.fillRect(L.fx, L.fy, L.fw, L.fh);
  const cx = L.fx + L.fw / 2, u = L.u, rh = L.hM + u * 4; let y = L.fy + Math.round(L.fh * 0.26);
  txt(c, 'PAUSA', cx, y, L.kB, '#ffd23f', 1, 1); y += L.hB + L.kB * 5;
  ['RIPRENDI', 'RICOMINCIA', 'MENU'].forEach((v, i) => {
    const sel = pausaSel === i, yy = y;
    if (sel) { c.fillStyle = 'rgba(255,255,255,0.13)'; c.fillRect(L.fx + u * 2, yy - u * 2, L.fw - u * 4, rh); }
    txt(c, (sel ? '> ' : '') + v, cx, yy, L.kM, sel ? '#ffffff' : '#9fb0cc', 1, 1);
    zone.push({ x: L.fx, y: yy - u * 2, w: L.fw, h: rh, f: () => { pausaSel = i; pausaOk(); } });
    y += rh + u * 2;
  });
}
function drawFine(c, L) {
  const T = TEMI[(livello - 1) % TEMI.length], u = L.u, w = Math.min(L.hw, L.cs * 13), x = L.hx + Math.round((L.hw - w) / 2), cx = x + w / 2;
  const rg = [['PUNTI', String(punti)], ['RIGHE', String(righe)], ['TEMPO', fmtT(tempo, 1)], ['RECORD', recTxt(modo)]];
  const rh = L.hM + u * 3, bh = L.hM + u * 6, h = u * 4 + L.hB + u * 5 + rg.length * rh + rh + bh + u * 5;
  let y = L.fy + Math.round((L.fh - h) / 2);
  c.fillStyle = 'rgba(6,9,16,0.93)'; c.fillRect(x, y, w, h); riquadro(c, x, y, w, h, vinta ? '#ffd23f' : T[2], u);
  y += u * 4;
  const tit = vinta ? (modo.durata ? 'TEMPO SCADUTO' : 'FATTO!') : 'FINE PARTITA';
  txt(c, tit, cx, y, kFit(tit, L.kB, w - u * 8), vinta ? '#ffd23f' : '#ff8f8f', 1, 1); y += L.hB + u * 5;
  for (const [l, v] of rg) { txt(c, l, x + u * 5, y, L.kM, '#9fb0cc', 0, 1); txt(c, v, x + w - u * 5, y, L.kM, '#ffffff', 2, 1); y += rh; }
  if (nuovoRec && Math.floor(time * 4) % 2 === 0) txt(c, 'NUOVO RECORD!', cx, y, L.kM, '#ffd23f', 1, 1);
  y += rh;
  const g = u * 3, w2 = Math.round((w - u * 10 - g) / 2);
  [['A: ANCORA', () => nuova()], ['B: MENU', () => { state = 'menu'; stT = 0; MUS.zitta = false; sfx.menu(); }]].forEach(([t, f], i) => {
    const bx = x + u * 5 + i * (w2 + g);
    c.fillStyle = mix(T[2], 0.3, '#000000'); c.fillRect(bx, y, w2, bh); c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(bx, y, w2, u);
    txt(c, t, bx + w2 / 2, y + u * 3, kFit(t, L.kM, w2 - u * 2), '#ffffff', 1, 1);
    zone.push({ x: bx, y, w: w2, h: bh, f });
  });
}
function drawGioco(c, L) {
  zone = [];
  const T = TEMI[(livello - 1) % TEMI.length], u = L.u, cs = L.cs, pad = u * 2;
  let sx = 0, sy = 0;
  if (shake > 0) { const a = Math.min(1, shake / 0.3) * u * 1.6 + u * 0.4; sx = Math.round((Math.random() - 0.5) * 2 * a); sy = Math.round((Math.random() - 0.5) * 2 * a); }
  c.fillStyle = T[1]; c.fillRect(0, 0, L.w, L.h);
  c.save(); c.translate(sx, sy);
  c.drawImage(strato(L, true), 0, 0);
  // testata
  const vy = L.hy + pad + L.hS + u * 2, resto = modo.durata ? Math.max(0, modo.durata - tempo) : tempo;
  txt(c, punti, L.hx + pad + u, vy, L.kB, '#ffffff', 0, 1);
  txt(c, fmtT(resto, modo.aTempo || modo.durata), L.hx + L.hw - pad - u, vy, L.kB, modo.durata && resto < 10 && Math.floor(time * 4) % 2 ? '#ff6b5e' : '#ffffff', 2, 1);
  // pannello: prossimi, riserva, numeri
  for (let i = 0; i < 3 && i < coda.length; i++) mini(c, coda[i], L.px + L.pw / 2, L.nbY + L.mc * 0.35 + (i + 0.5) * L.mc * 2.65, L.mc);
  if (riserva >= 0) { c.globalAlpha = riservaOk ? 1 : 0.35; mini(c, riserva, L.px + L.pw / 2, L.rbY + L.rbH / 2, L.mc); c.globalAlpha = 1; }
  [String(livello), modo.righe ? righe + '/' + modo.righe : modo.macerie ? String(macerieRimaste()) : String(righe), recTxt(modo)]
    .forEach((v, i) => txt(c, v, L.px, L.sy + i * L.sh + L.hS + u, kFit(v, L.kM, L.pw), '#ffffff', 0, 1));
  // il campo
  c.save(); c.beginPath(); c.rect(L.fx, L.fy, L.fw, L.fh); c.clip();
  const X = x => L.fx + x * cs, Y = y => L.fy + (y - HID) * cs, pr = pulizia ? pulizia.t / pulizia.d : 0;
  for (let y = HID; y < TOT; y++) {
    const inP = pulizia && pulizia.rows.includes(y);
    for (let x = 0; x < COLS; x++) {
      const v = board[y * COLS + x]; if (!v) continue;
      if (inP) {   // la riga piena lampeggia, poi si consuma dal centro verso i bordi
        if (pr < 0.3) c.drawImage(sprite(Math.floor(pulizia.t / 0.05) % 2 ? v - 1 : 8, cs), X(x), Y(y));
        else if (Math.abs(x - 4.5) > (pr - 0.3) / 0.7 * 5.2) c.drawImage(sprite(8, cs), X(x), Y(y));
        continue;
      }
      c.drawImage(sprite(v - 1, cs), X(x), Y(y));
    }
  }
  if (cur) {
    const cells = ROT[cur.t][cur.r];
    if (opt.ombra && state === 'play') { let gy = cur.y; while (!urta(cur.t, cur.r, cur.x, gy + 1)) gy++; if (gy > cur.y) for (const [x, y] of cells) ombra(c, X(cur.x + x), Y(gy + y), cs, COL[cur.t]); }
    const im = sprite(cur.t, cs); for (const [x, y] of cells) c.drawImage(im, X(cur.x + x), Y(cur.y + y));
    if (lockT > 0 && state === 'play') { c.globalAlpha = Math.min(0.4, lockT / tLock(livello) * 0.4); c.fillStyle = '#ffffff'; for (const [x, y] of cells) c.fillRect(X(cur.x + x), Y(cur.y + y), cs, cs); c.globalAlpha = 1; }
  }
  if (lampo) { c.globalAlpha = Math.max(0, lampo.t / 0.1) * 0.7; c.fillStyle = '#ffffff'; for (const [x, y] of lampo.celle) c.fillRect(X(x), Y(y), cs, cs); c.globalAlpha = 1; }
  for (const p of fx) {
    const a = Math.max(0, p.l / p.l0);
    if (p.k === 1) { c.globalAlpha = a * 0.35; c.fillStyle = COL[p.c]; c.fillRect(X(p.x), Y(p.y0), cs, (p.y1 - p.y0) * cs); }
    else { c.globalAlpha = Math.min(1, a * 1.6); c.fillStyle = COL[p.c < 0 ? 8 : p.c]; const s = Math.max(2, Math.round(cs * 0.26)); c.fillRect(Math.round(X(p.x) - s / 2), Math.round(Y(p.y) - s / 2), s, s); }
  }
  c.globalAlpha = 1;
  if (state === 'over' && !vinta) { const n = Math.min(ROWS, Math.floor(stT * 40)), im = sprite(7, cs); for (let j = 0; j < n; j++) for (let x = 0; x < COLS; x++) c.drawImage(im, X(x), Y(TOT - 1 - j)); }
  c.restore();
  if (pericolo && state === 'play' && !paused) {   // il campo è quasi pieno: la cornice pulsa di rosso
    const b = u * 2; c.globalAlpha = 0.4 + 0.35 * Math.sin(time * 9); c.fillStyle = '#ff4d4d';
    c.fillRect(L.fx - b, L.fy - b, L.fw + 2 * b, b); c.fillRect(L.fx - b, L.fy + L.fh, L.fw + 2 * b, b); c.fillRect(L.fx - b, L.fy, b, L.fh); c.fillRect(L.fx + L.fw, L.fy, b, L.fh); c.globalAlpha = 1;
  }
  if (msg && state === 'play' && !paused) {
    c.globalAlpha = msg.t < 1.1 ? 1 : Math.max(0, 1 - (msg.t - 1.1) / 0.4);
    let y = L.fy + L.fh * 0.3 - Math.min(1, msg.t / 0.25) * cs * 0.7;
    msg.righe.forEach((r, i) => { const k = kFit(r, i === 0 ? L.kB : L.kM, L.fw * 0.94); txt(c, r, L.fx + L.fw / 2, y, k, i === 0 ? '#ffd23f' : '#ffffff', 1, 1); y += k * 10; });
    c.globalAlpha = 1;
  }
  c.restore();
  if (state === 'play' && paused) drawPausa(c, L);
  if (state === 'over' && stT > (vinta ? 0.5 : 0.9)) drawFine(c, L);
}

// ---------- il dito sullo schermo: trascinare sposta, toccare ruota, un colpo in giù fa cadere, un colpo in su mette in riserva ----------
let dito = null;
function tocco(type, x, y, id) {
  const L = lay; if (!L) return;
  const ora = performance.now();
  if (type === 'down') { dito = { id, x0: x, y0: y, ax: x, ay: y, t0: ora, py: y, pt: ora, vy: 0, mosso: false }; return; }
  if (!dito || dito.id !== id) return;
  const inGioco = state === 'play' && !paused;
  if (type === 'move') {
    dito.vy = dito.vy * 0.5 + (y - dito.py) / Math.max(1, ora - dito.pt) * 0.5; dito.py = y; dito.pt = ora;
    if (Math.hypot(x - dito.x0, y - dito.y0) > L.cs * 0.45) dito.mosso = true;
    if (!inGioco) return;
    const passo = L.cs * 0.9, dx = x - dito.ax, dy = y - dito.ay;
    if (Math.abs(dx) >= passo && Math.abs(dx) > Math.abs(dy)) { if (cur && !pulizia) muovi(Math.sign(dx)); dito.ax += Math.sign(dx) * passo; dito.ay = y; }
    else if (dy >= passo && dy > Math.abs(dx)) { if (cur && !pulizia) giu(true); dito.ay += passo; dito.ax = x; }
    return;
  }
  const d = dito; dito = null;
  if (type !== 'up') return;
  const tx = x - d.x0, ty = y - d.y0;
  if (inGioco) {
    if (!cur || pulizia) return;
    // un lancio è un gesto breve, oppure un dito che si stacca in corsa (venti caselle al secondo); un dito che si ferma prima di staccarsi non lancia
    const svelto = L.cs * 0.02, vy = ora - d.pt > 90 ? 0 : d.vy, breve = ora - d.t0 < 260, dritto = Math.abs(ty) > Math.abs(tx) * 1.2;
    if (ty > L.cs * 1.5 && dritto && (breve || vy > svelto)) cade();
    else if (ty < -L.cs * 1.5 && dritto && (breve || vy < -svelto * 0.6)) tieni();
    else if (!d.mosso && ora - d.t0 < 400) ruota(1);
    return;
  }
  if (d.mosso) return;
  if (state === 'over' && stT < 1.2) return;
  for (const z of zone) if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) { z.f(x); return; }
}

const MAPPA = ['........', '...ooo..', '....o...', '........', '........', 'y.....v.', 'yyb..vvp', 'rrbb.vpp'];
const ICON = MAPPA.flatMap(r => { const rr = r.split('').map(ch => ch + ch).join(''); return [rr, rr]; });
const G = {
  id: 'incastro', name: 'INCASTRO', desc: 'I BLOCCHI CHE CADONO',
  aspect: 0.62, cbtn: true,   // schermo alto: usa tutto lo spazio (i tasti sono spiegati nel menu del gioco, non sotto lo schermo)
  keys: [['D', 'sposta'], ['A', 'ruota'], ['C', 'riserva'], ['START', 'pausa']],
  icon(c, x, y, s) { drawIcon(c, ICON, { r: COL[0], g: COL[1], o: COL[2], b: COL[3], v: COL[4], y: COL[5], p: COL[6] }, x, y, s, '#141c2e'); },
  enter() { attiva = true; MUS.zitta = false; menuSel = 0; dito = null; if (state === 'over') { state = 'menu'; stT = 0; } if (state === 'play') { paused = true; pausaSel = 0; } },
  leave() { if (state === 'play') { salvaPartita(); if (state === 'play') paused = true; } attiva = false; musicaFerma(); salvaOpt(); },
  hidden() { if (state === 'play' && !paused) pausa(true); else if (state === 'play') salvaPartita(); },
  update,
  draw(c, w, h) {
    const L = layout(w, h);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false;
    if (state === 'menu') drawMenu(c, L); else drawGioco(c, L);
  },
  button(name, down) {
    if (state === 'menu') {
      if (!down) return;
      if (name === 'up') { menuSel = (menuSel + 3) % 4; sfx.menu(); }
      else if (name === 'down') { menuSel = (menuSel + 1) % 4; sfx.menu(); }
      else if (name === 'left') cambia(-1);
      else if (name === 'right') cambia(1);
      else if (name === 'a' || name === 'start') nuova();
      return;
    }
    if (state === 'over') {
      if (!down || stT < 1.2) return;
      if (name === 'a' || name === 'start') nuova();
      else if (name === 'b') { state = 'menu'; stT = 0; MUS.zitta = false; sfx.menu(); }
      return;
    }
    if (paused) {
      if (!down) return;
      if (name === 'up') { pausaSel = (pausaSel + 2) % 3; sfx.menu(); }
      else if (name === 'down') { pausaSel = (pausaSel + 1) % 3; sfx.menu(); }
      else if (name === 'a') pausaOk();
      else if (name === 'start') pausa(false);
      return;
    }
    if (name === 'left' || name === 'right') {
      const d = name === 'left' ? -1 : 1;
      if (down) { dasDir = d; dasT = 0; if (cur && !pulizia) muovi(d); }
      else if (dasDir === d) { dasT = 0; dasDir = BTN[d < 0 ? 'right' : 'left'] ? -d : 0; }
      return;
    }
    if (name === 'down') { if (!down) giuFermo = false; else { giuFermo = false; giuT = SOFT; } return; }
    if (!down) return;
    if (name === 'start') return pausa(true);
    if (pulizia || !cur) { if (name === 'a' || name === 'b' || name === 'c') { buf.push(name); if (buf.length > 2) buf.shift(); } return; }
    if (name === 'a') ruota(1);
    else if (name === 'b') ruota(-1);
    else if (name === 'c') tieni();
    else if (name === 'up' && !(tB.up && (tB.left || tB.right))) cade();   // sulla croce a tocco, il pollice che scivola in diagonale non fa cadere il pezzo
  },
  pointer: tocco
};
if (window.__IN_DEBUG) window.__in = {
  G, opt, rec, ROT, FORME, COLS, TOT, HID, MODI, MUS, urta, nuova, muovi, ruota, cade, tieni, giu, salvaPartita, caricaPartita, grav, layout,
  get state() { return state; }, set state(v) { state = v; }, get paused() { return paused; }, get cur() { return cur; }, get board() { return board; }, get coda() { return coda; }, get riserva() { return riserva; },
  get punti() { return punti; }, get righe() { return righe; }, get livello() { return livello; }, get tempo() { return tempo; }, get combo() { return combo; }, get pezzi() { return pezzi; },
  get modo() { return modo; }, get vinta() { return vinta; }, get pulizia() { return pulizia; }, get lay() { return lay; }, get zone() { return zone; }, get msg() { return msg; }, get nuovoRec() { return nuovoRec; }, get pericolo() { return pericolo; },
  avanti(n) { for (let i = 0; i < n; i++) update(1 / 60); return state; }
};
return G;
})());
