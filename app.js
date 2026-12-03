'use strict';
(() => {
/* ---------- outils ---------- */
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => (n == null || !Number.isFinite(+n) ? '' : String(Math.round(n * 100) / 100).replace('.', ','));
const round2 = (n) => Math.round(n * 100) / 100;
const pd = (s) => { const p = String(s || '').split('-').map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); };
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const monday = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = () => iso(new Date());
const dlabel = (s) => { const d = pd(s); return isNaN(d) ? String(s || '') : d.toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'long' }); };
const dshort = (s) => { const d = pd(s); return isNaN(d) ? String(s || '') : d.toLocaleDateString('fr-BE', { day: 'numeric', month: 'short' }); };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const tsFor = (s) => { const d = pd(s), n = new Date(); d.setHours(n.getHours(), n.getMinutes(), n.getSeconds()); return d.getTime(); };
const mmss = (s) => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const parseT = (r) => { const m = String(r || '').match(/(\d{1,2})\s*[:'’′m]\s*(\d{1,2})/); if (!m) return null; const s = +m[1] * 60 + +m[2]; return s >= 360 && s <= 1200 ? s : null; };
const buzz = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} };

/* ---------- programme ---------- */
const DEF = { start: '2026-12-07', reprise: true, callsign: '' };
const CORE = 'Halo 10 par sens (10 kg maximum), rotations debout 10 par côté, sit-up plaque contre la poitrine 12, russian twist 20, gainage latéral plaque sur la hanche 30 à 45 s par côté. 60 s entre les tours.';
const FONTE = {
  tirage: [
    { id: 'pullw', n: 'Tractions lestées', s: 4, lo: 4, hi: 6, kg: null, step: 2.5, u: 'kg de lest', ref: 'Repère Strava : tractions au poids du corps 4 × 6 le 23 novembre.' },
    { id: 'row', n: 'Rowing barre', s: 4, lo: 6, hi: 8, kg: 65, step: 2.5, ref: 'Repères Strava : 60 kg × 8 le 23 novembre, 70 kg × 8 le 17 novembre.' },
    { id: 'dbrow', n: 'Rowing haltère, par bras', s: 3, lo: 8, hi: 12, kg: null, step: 2.5, u: 'kg par main' },
    { id: 'rdelt', n: 'Oiseau haltères', s: 3, lo: 12, hi: 15, kg: null, step: 2, u: 'kg par main' },
    { id: 'curl', n: 'Curl barre', s: 3, lo: 8, hi: 12, kg: null, step: 2.5 },
  ],
  poussee: [
    { id: 'bench', n: 'Développé couché', s: 4, lo: 6, hi: 8, kg: 80, step: 2.5, ref: 'Repères Strava : 80 kg × 6 sur 4 séries le 23 novembre, 85 kg × 6 le 3 novembre.' },
    { id: 'ohp', n: 'Développé militaire', s: 3, lo: 6, hi: 8, kg: null, step: 2.5 },
    { id: 'dips', n: 'Dips, sans descendre sous la parallèle', s: 3, lo: 8, hi: 12, kg: 0, step: 2.5, u: 'kg de lest' },
    { id: 'pushw', n: 'Pompes lestées, plaque sur le dos', s: 3, lo: 8, hi: 12, kg: null, step: 2.5, u: 'kg de plaque' },
    { id: 'lat', n: 'Élévations latérales haltères', s: 3, lo: 12, hi: 15, kg: null, step: 2, u: 'kg par main' },
  ],
  jambes: [
    { id: 'squat', n: 'Back squat, descente en 3 s', s: 4, lo: 5, hi: 7, kg: 92.5, step: 2.5, ref: 'Repère Strava : 100 kg × 6 le 23 novembre, sans tempo noté. Avec la descente en 3 s, pars un peu plus bas.' },
    { id: 'rdl', n: 'Soulevé de terre roumain', s: 4, lo: 6, hi: 8, kg: null, step: 2.5, ref: 'Repère Strava : soulevé de terre 100 kg × 8 en octobre et novembre. Au roumain, pars plus léger.' },
    { id: 'bulg', n: 'Fente bulgare, par jambe', s: 3, lo: 8, hi: 12, kg: null, step: 2, u: 'kg au total' },
    { id: 'calf', n: 'Mollets debout', s: 3, lo: 10, hi: 15, kg: null, step: 2.5 },
  ],
};
const EXN = {}; Object.values(FONTE).flat().forEach((x) => { EXN[x.id] = x.n.split(',')[0]; });
const TESTF = {
  tirage: { t: "Test repère d'abord : tractions, maximum en 1 min. 5 min de repos, puis la séance complète.", skip: [] },
  poussee: { t: "Tests repères d'abord : bench à 70 kg, une série au maximum de reps. 10 min. Pompes, maximum en 1 min. 5 min. Ensuite la séance sans le développé couché ni les pompes lestées.", skip: ['bench', 'pushw'] },
  jambes: { t: "Test repère d'abord : squat à 80 kg, une série au maximum de reps, descente contrôlée. 10 min, puis la séance sans le squat descente 3 s.", skip: ['squat'] },
};
const TESTS = [
  { id: 'beep', n: 'Beep test', unit: 'palier' },
  { id: 'bench70', n: 'Bench 70 kg, max de reps', unit: 'reps' },
  { id: 'squat80', n: 'Squat 80 kg, max de reps', unit: 'reps' },
  { id: 'trac1', n: 'Tractions en 1 min', unit: 'reps' },
  { id: 'pomp1', n: 'Pompes en 1 min', unit: 'reps' },
  { id: 't2400', n: '2400 m', unit: 'temps' },
];
const TESTN = Object.fromEntries(TESTS.map((t) => [t.id, t]));
const T = {
  tirage: { name: 'Pull', code: 'PL', when: 'Lundi midi', dow: 1, dur: 65, kind: 'fonte', sub: 'Tractions lestées, rowing, oiseau, curl, core' },
  poussee: { name: 'Push', code: 'PS', when: 'Mardi midi', dow: 2, dur: 65, kind: 'fonte', sub: 'Couché, militaire, dips, pompes lestées, latérales, core' },
  engine: { name: 'Hard engine', code: 'HE', when: 'Mercredi midi', dow: 3, dur: 45, kind: 'run' },
  jambes: { name: 'Legs', code: 'LG', when: 'Jeudi midi', dow: 4, dur: 65, kind: 'fonte', sub: 'Squat, RDL, fente, mollets, core' },
  z2: { name: 'Z2', code: 'Z2', when: 'Vendredi midi', dow: 5, dur: 40, kind: 'run' },
  tempo: { name: 'Tempo', code: 'TP', when: 'Samedi matin', dow: 6, dur: 50, kind: 'run' },
  combat: { name: 'BJJ', code: 'BJJ', when: 'Lundi soir, en bonus', dow: 1, dur: 90, kind: 'bonus' },
  test: { name: 'Test repère', code: 'T', kind: 'test' },
};
const PLAN = ['tirage', 'poussee', 'engine', 'jambes', 'z2', 'tempo'];
const DOW_TYPE = { 1: 'tirage', 2: 'poussee', 3: 'engine', 4: 'jambes', 5: 'z2', 6: 'tempo' };
const REP = { z2: ['30 à 40', '35 à 45', '40 à 50', '30 à 40'], tempo: ['2 × 8 min, 2 min de trot entre les blocs', '2 × 10 min, 2 min de trot entre les blocs', '20 min en continu', '15 min en continu'], tempoS: ['2 × 8 min', '2 × 10 min', '20 min', '15 min'], seuil: [16, 20, 20, 15] };

/* ---------- grades et médailles ---------- */
const RANKS = [[0, 'Recrue'], [300, 'Soldat'], [900, 'Caporal'], [1800, 'Caporal-chef'], [3000, 'Sergent'], [4500, 'Premier sergent'], [6500, 'Adjudant'], [9000, 'Adjudant-chef'], [12000, 'Sous-lieutenant'], [15500, 'Lieutenant'], [20000, 'Capitaine'], [26000, 'Commandant']];
const rankOf = (xp) => { let i = 0; RANKS.forEach((r, k) => { if (xp >= r[0]) i = k; }); return i; };
function insignia(i) {
  const C = '#b8a179', G = '#f2a91f';
  const chev = (y) => `<polyline points="12,${y + 10} 30,${y} 48,${y + 10}" fill="none" stroke="${C}" stroke-width="5.5" stroke-linejoin="miter"/>`;
  const rock = (y) => `<path d="M12 ${y} Q30 ${y + 11} 48 ${y}" fill="none" stroke="${C}" stroke-width="5"/>`;
  const bar = (y) => `<rect x="14" y="${y}" width="32" height="7" fill="${G}"/>`;
  const star = (cx, cy, r) => { let p = ''; for (let k = 0; k < 10; k++) { const a = Math.PI / 5 * k - Math.PI / 2, rr = k % 2 ? r * 0.42 : r; p += (cx + rr * Math.cos(a)).toFixed(1) + ',' + (cy + rr * Math.sin(a)).toFixed(1) + ' '; } return `<polygon points="${p}" fill="${G}"/>`; };
  let g = '';
  if (i === 0) g = `<rect x="16" y="22" width="28" height="16" fill="none" stroke="${C}" stroke-width="3" stroke-dasharray="4 3"/>`;
  else if (i <= 3) for (let k = 0; k < i; k++) g += chev(16 + k * 11);
  else if (i <= 5) { for (let k = 0; k < 3; k++) g += chev(8 + k * 10); for (let k = 0; k < i - 3; k++) g += rock(40 + k * 8); }
  else if (i <= 7) for (let k = 0; k < i - 5; k++) g += bar(i === 6 ? 26 : 20 + k * 13);
  else if (i <= 10) { const n = i - 7, xs = n === 1 ? [30] : n === 2 ? [19, 41] : [13, 30, 47]; xs.forEach((x) => { g += star(x, 30, n === 3 ? 9 : 11); }); }
  else g = star(30, 22, 12) + bar(40);
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="2" y="2" width="56" height="56" fill="#20261a" stroke="#343d2a" stroke-width="2"/>${g}</svg>`;
}
function medalIcon(on) {
  const c = on ? '#f2a91f' : '#6d7060';
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 2h6l2 10-4 3zM28 2h-6l-2 10 4 3z" fill="${on ? '#b8a179' : '#4a5040'}"/><circle cx="20" cy="26" r="11" fill="none" stroke="${c}" stroke-width="4"/><circle cx="20" cy="26" r="4" fill="${c}"/></svg>`;
}
const MEDALS = [
  { id: 'first', n: 'Premier pas', d: 'Une première mission encodée.', ok: (S) => S.nPlan >= 1 },
  { id: 'week', n: 'Semaine complète', d: 'Les 6 missions d’une même semaine.', ok: (S) => S.fullWeeks >= 1 },
  { id: 'streak4', n: 'Quatre de suite', d: '4 semaines complètes d’affilée.', ok: (S) => S.bestStreak >= 4 },
  { id: 'deload', n: 'Décharge tenue', d: 'Une semaine de décharge faite en entier, sans rien rajouter.', ok: (S) => S.deloads >= 1 },
  { id: 'cycle', n: 'Cycle bouclé', d: 'Les 4 semaines d’un cycle, toutes complètes.', ok: (S) => S.fullCycles >= 1 },
  { id: 'promo', n: 'Première promotion', d: 'Une charge en hausse.', ok: (S) => S.promos >= 1 },
  { id: 'promo10', n: 'Dix promotions', d: '10 hausses de charge.', ok: (S) => S.promos >= 10 },
  { id: 'lest', n: 'Dips lestés', d: 'Des dips avec du lest.', ok: (S) => S.dipsLest },
  { id: 'z2', n: 'Moteur diesel', d: 'Une Z2 de 60 min.', ok: (S) => S.z2max >= 60 },
  { id: 'seuil', n: 'Seuil tenu', d: '30 min au seuil dans un tempo.', ok: (S) => S.seuilMax >= 30 },
  { id: 'record', n: 'Record battu', d: 'Un test repère meilleur que le précédent.', ok: (S) => S.testPR >= 1 },
  { id: 'battery', n: 'Batterie complète', d: 'Les 5 tests repères notés la même semaine.', ok: (S) => S.fullTestWeek },
  { id: 'beep10', n: 'Palier 10', d: 'Palier 10 au beep test, le repère DSU.', ok: (S) => S.beepMax >= 10 },
  { id: 'bjj10', n: 'Tapis', d: '10 séances de BJJ.', ok: (S) => S.bjj >= 10 },
];

/* ---------- état ---------- */
const KEY = 'ops-carnet-v1';
let state = { settings: { ...DEF }, logs: [], seen: [] };
let tab = 'mission', cur = null, lastSaveOk = true;
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object') {
      state.settings = { ...DEF, ...(s.settings || {}) };
      state.logs = Array.isArray(s.logs) ? s.logs.filter((l) => l && typeof l.type === 'string') : [];
      state.seen = Array.isArray(s.seen) ? s.seen : [];
    }
  } catch (e) { lastSaveOk = false; }
  sortLogs();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); lastSaveOk = true; } catch (e) { lastSaveOk = false; }
  return lastSaveOk;
}
const sortLogs = () => state.logs.sort((a, b) => (b.ts || 0) - (a.ts || 0));
const logs = () => state.logs;

/* ---------- cycles ---------- */
function cycleWeek(dateStr) {
  let st = pd(state.settings.start); if (isNaN(st)) st = pd(DEF.start);
  const diff = Math.round((monday(pd(dateStr)) - monday(st)) / (7 * 864e5));
  if (!Number.isFinite(diff) || diff < 0) return { w: 1, n: 1, before: true };
  return { w: (diff % 4) + 1, n: Math.floor(diff / 4) + 1, before: false };
}
const isRep = (cw) => state.settings.reprise !== false && cw.n === 1;
const isTestW = (cw) => (cw.n === 1 && cw.w === 1) || (cw.n >= 2 && cw.w === 4);
const tempoMin = (cw) => Math.min(30, 20 + 5 * (cw.n - 2) + (cw.w === 3 ? 5 : 0));
const z2Dur = (cw) => (isRep(cw) ? REP.z2[cw.w - 1] : cw.w === 4 ? '30 à 45' : String(Math.min(60, 45 + 5 * (cw.w - 1) + 5 * (cw.n - 2))));
const tempoDose = (cw) => (isRep(cw) ? REP.tempo[cw.w - 1] : cw.w === 4 ? '15 min en continu' : tempoMin(cw) + ' min en continu');
const tempoShort = (cw) => (isRep(cw) ? REP.tempoS[cw.w - 1] : cw.w === 4 ? '15 min' : tempoMin(cw) + ' min') + ' au seuil';
const seuilPlan = (cw) => (isRep(cw) ? REP.seuil[cw.w - 1] : cw.w === 4 ? 15 : tempoMin(cw));
function ref2400() { for (const l of logs()) { if (l.type === 'test' && (l.tid === 't2400' || /2400/.test(String(l.nom || '')))) { const s = l.val || parseT(l.res); if (s) return { sec: s, v: 8640 / s, date: l.date }; } } return null; }
const kmh = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');
const pace = (v) => mmss(3600 / v);
function intens() {
  const r = ref2400();
  if (!r) return { r: null, tempo: 'FC 160 à 165, RPE 6 à 7', i44: 'FC qui monte vers 166 à 175 en fin de répétition', frac: 'RPE 8 à 9, les dernières aussi rapides que les premières' };
  const v = r.v;
  return { r, tempo: `${pace(v * 0.92)} à ${pace(v * 0.89)} au km, FC 160 à 165 comme garde-fou`, i44: `${kmh(v * 0.97)} à ${kmh(v)} km/h, FC 166 à 175 en fin de répétition`, i3030: `${kmh(v * 1.06)} à ${kmh(v * 1.09)} km/h`, i4020: `${kmh(v * 1.01)} à ${kmh(v * 1.04)} km/h` };
}
function engineRx(cw) {
  const I = intens();
  if (isTestW(cw)) return { t: 'Beep test', txt: "Beep test sur 20 m à la place du hard engine : palier 1 à 8,5 km/h, puis +0,5 km/h par palier, jusqu'à l'arrêt. Note-le ensuite avec « Noter un test ». Repère DSU : palier 10." };
  if (isRep(cw)) return [
    { t: '6 × 1 min', txt: `6 × 1 min vite, 2 min de trot entre les répétitions.` },
    { t: '5 × 2 min', txt: `5 × 2 min, ${I.i44}. 2 min de trot entre les répétitions.` },
    { t: '4 × 3 min', txt: `4 × 3 min, ${I.i44}. 3 min de trot entre les répétitions.` },
    { t: '3 × 3 min', txt: `3 × 3 min, ${I.i44}. 3 min de trot entre les répétitions.` }][cw.w - 1];
  return [
    { t: '4 × 4 min', txt: `4 × 4 min, ${I.i44}. 3 min de trot entre les répétitions.` },
    { t: '30/30', txt: `3 × 10 × (30 s vite, 30 s de trot), ${I.i3030 || I.frac}. 3 min entre les séries.` },
    { t: '40/20', txt: `3 × 10 × (40 s vite, 20 s de trot), ${I.i4020 || I.frac}. 3 min entre les séries.` },
    { t: '3 × 4 min', txt: `3 × 4 min, ${I.i44}. 3 min de trot entre les répétitions.` }][cw.w - 1];
}
function subFor(type, cw) {
  if (T[type].kind === 'fonte') return T[type].sub;
  if (type === 'engine') return engineRx(cw).t;
  if (type === 'z2') return z2Dur(cw) + ' min, FC sous 140';
  if (type === 'tempo') return tempoShort(cw);
  return '';
}
function plannedDur(type, cw) {
  if (type === 'z2') { const m = z2Dur(cw).match(/\d+/g).map(Number); return Math.round(m.reduce((a, b) => a + b, 0) / m.length); }
  if (type === 'tempo') return 25 + seuilPlan(cw);
  return T[type].dur;
}

/* ---------- progression des charges ---------- */
function lastEx(id, skipDeload) {
  for (const l of logs()) { if (skipDeload && l.deload) continue; const e = (Array.isArray(l.ex) ? l.ex : []).find((x) => x && x.id === id); if (e) return { e, l }; }
  return null;
}
function proposal(x, d) {
  const la = lastEx(x.id, false), ln = lastEx(x.id, true);
  let kg = la && la.e.kg != null ? la.e.kg : x.kg, reps = x.lo, hint = '', up = false;
  if (ln && ln.e.kg != null) {
    const e = ln.e; kg = e.kg;
    hint = `Dernière fois : ${fmt(e.kg)} kg × ${e.reps != null ? fmt(e.reps) : '?'}${e.fail ? ', à l’échec' : ''}.`;
    if (!d && e.reps != null && e.reps >= x.hi && !e.fail) { kg = round2(e.kg + x.step); reps = x.lo; up = true; }
    else { reps = e.reps != null ? Math.min(x.hi, Math.max(x.lo, e.reps)) : x.lo; hint += e.fail ? ' Même charge.' : ` Même charge, vise ${x.hi}.`; }
  } else if (la) { hint = la.e.kg != null ? `Dernière fois : ${fmt(la.e.kg)} kg.` : 'Dernière fois : charge non notée.'; }
  else { hint = x.kg == null ? 'Première fois : prends la charge qui laisse 2 reps en réserve.' : 'Charge de départ proposée, corrige-la si besoin.'; if (x.ref) hint += ' ' + x.ref; }
  if (d) hint += ' Décharge : même charge.';
  return { kg, reps, hint, up };
}

/* ---------- XP, statistiques, médailles ---------- */
function compute(list) {
  const L = [...list].sort((a, b) => (a.ts || 0) - (b.ts || 0));
  const ev = [], weeks = {}, lastKg = {}, best = {};
  const S = { nPlan: 0, fullWeeks: 0, bestStreak: 0, streak: 0, deloads: 0, fullCycles: 0, promos: 0, dipsLest: false, z2max: 0, seuilMax: 0, testPR: 0, fullTestWeek: false, beepMax: 0, bjj: 0 };
  for (const l of L) {
    const wk = iso(monday(pd(l.date)));
    const W = weeks[wk] || (weeks[wk] = { types: new Set(), tests: new Set(), bjj: 0 });
    if (PLAN.includes(l.type)) {
      S.nPlan++;
      if (!W.types.has(l.type)) {
        W.types.add(l.type); ev.push({ id: l.id, xp: 100, t: 'Mission ' + T[l.type].name });
        if (W.types.size === 6) { ev.push({ id: l.id, xp: 150, t: 'Semaine complète' }); if (!cycleWeek(l.date).before && cycleWeek(l.date).w === 4) { ev.push({ id: l.id, xp: 100, t: 'Décharge tenue' }); S.deloads++; } }
      }
    } else if (l.type === 'combat') { S.bjj++; if (W.bjj < 1) { W.bjj++; ev.push({ id: l.id, xp: 40, t: 'BJJ en bonus' }); } }
    else if (l.type === 'test' && l.tid) {
      if (!W.tests.has(l.tid)) { W.tests.add(l.tid); ev.push({ id: l.id, xp: 50, t: 'Test repère : ' + (TESTN[l.tid] ? TESTN[l.tid].n : '') }); }
      const v = l.tid === 'beep' ? (l.val || 0) + (l.nav || 0) / 100 : l.val;
      if (v != null) {
        const b = best[l.tid], better = b == null ? false : l.tid === 't2400' ? v < b : v > b;
        if (better) { S.testPR++; ev.push({ id: l.id, xp: 75, t: 'Record battu' }); }
        if (b == null || better) best[l.tid] = v;
      }
      if (l.tid === 'beep' && l.val) S.beepMax = Math.max(S.beepMax, l.val);
      if (['beep', 'bench70', 'squat80', 'trac1', 'pomp1'].every((k) => W.tests.has(k))) S.fullTestWeek = true;
    }
    if (Array.isArray(l.ex)) for (const e of l.ex) {
      if (!e || e.kg == null || e.reps == null) continue;
      const p = lastKg[e.id];
      if (p != null && e.kg > p) { S.promos++; ev.push({ id: l.id, xp: 25, t: `Charge en hausse : ${EXN[e.id] || e.id} ${fmt(e.kg)} kg` }); }
      if (p == null || e.kg > p) lastKg[e.id] = e.kg;
      if (e.id === 'dips' && e.kg > 0) S.dipsLest = true;
    }
    if (l.type === 'z2' && l.duree) S.z2max = Math.max(S.z2max, l.duree);
    if (l.type === 'tempo' && l.seuil) S.seuilMax = Math.max(S.seuilMax, l.seuil);
  }
  // séries de semaines complètes, cycles complets
  const full = Object.keys(weeks).filter((k) => weeks[k].types.size === 6).sort();
  S.fullWeeks = full.length;
  let run = 0, prev = null;
  for (const k of full) { run = prev && iso(addDays(pd(prev), 7)) === k ? run + 1 : 1; prev = k; S.bestStreak = Math.max(S.bestStreak, run); }
  const thisW = iso(monday(new Date())), lastW = iso(addDays(monday(new Date()), -7));
  S.streak = prev && (prev === thisW || prev === lastW) ? run : 0;
  const byCycle = {};
  full.forEach((k) => { const c = cycleWeek(k); if (!c.before) byCycle[c.n] = (byCycle[c.n] || 0) + 1; });
  S.fullCycles = Object.values(byCycle).filter((n) => n >= 4).length;
  const xp = ev.reduce((s, e) => s + e.xp, 0);
  const medals = MEDALS.filter((m) => m.ok(S)).map((m) => m.id);
  return { ev, xp, S, weeks, best, medals };
}

/* ---------- quêtes ---------- */
function quests(C) {
  const t = today(), cw = cycleWeek(t), wk = iso(monday(pd(t)));
  const W = C.weeks[wk], n = W ? W.types.size : 0, out = [];
  const dl = !cw.before && cw.w === 4;
  out.push({ t: dl ? 'Décharge : les 6 missions, sans rien rajouter' : 'Opération de la semaine : les 6 missions', d: `${n} sur 6 cette semaine.`, xp: dl ? '+250' : '+150', p: n / 6, won: n >= 6 });
  if (!cw.before && isTestW(cw)) { const k = W ? W.tests.size : 0; out.push({ t: 'Batterie de tests repères', d: `${Math.min(5, k)} sur 5 notés : beep test, bench 70, squat 80, tractions et pompes en 1 min.`, xp: '+50 chacun', p: Math.min(5, k) / 5, won: k >= 5 }); }
  const promos = [];
  for (const type of ['tirage', 'poussee', 'jambes']) for (const x of FONTE[type]) {
    const ln = lastEx(x.id, true); if (!ln || ln.e.kg == null || ln.e.reps == null) continue;
    const e = ln.e;
    if (e.reps >= x.hi && !e.fail) promos.push({ t: `${EXN[x.id]} : monte à ${fmt(round2(e.kg + x.step))} kg`, d: `Promotion débloquée à la dernière séance. Prochain ${T[type].name.toLowerCase()}.`, xp: '+25', p: 1, won: false, k: 0 });
    else if (e.reps >= x.hi - 1 && !e.fail) promos.push({ t: `${EXN[x.id]} : ${x.hi} reps à ${fmt(e.kg)} kg`, d: `Tu en es à ${fmt(e.reps)}. Touche ${x.hi} à la dernière série pour passer à ${fmt(round2(e.kg + x.step))} kg.`, xp: '+25', p: e.reps / x.hi, won: false, k: 1 });
  }
  promos.sort((a, b) => a.k - b.k).slice(0, 4).forEach((q) => out.push(q));
  return out;
}
function objectives(C) {
  const S = C.S, out = [];
  out.push({ t: 'Palier 10 au beep test', d: S.beepMax ? `Meilleur palier : ${S.beepMax}.` : 'Premier beep test : mercredi de la semaine 1.', xp: 'Médaille', p: Math.min(1, S.beepMax / 10), won: S.beepMax >= 10 });
  out.push({ t: 'Z2 de 60 min', d: S.z2max ? `Plus longue Z2 : ${S.z2max} min.` : 'La durée monte de 5 min par semaine.', xp: 'Médaille', p: Math.min(1, S.z2max / 60), won: S.z2max >= 60 });
  out.push({ t: '30 min au seuil', d: S.seuilMax ? `Plus long tempo : ${S.seuilMax} min au seuil.` : 'Le tempo gagne 5 min toutes les 2 semaines.', xp: 'Médaille', p: Math.min(1, S.seuilMax / 30), won: S.seuilMax >= 30 });
  out.push({ t: '4 semaines complètes d’affilée', d: `Série en cours : ${S.streak}. Meilleure : ${S.bestStreak}.`, xp: 'Médaille', p: Math.min(1, S.bestStreak / 4), won: S.bestStreak >= 4 });
  for (const id of ['trac1', 'pomp1', 'bench70', 'squat80']) {
    const b = C.best[id];
    out.push({ t: TESTN[id].n + (b != null ? ` : bats ${fmt(b)}` : ''), d: b != null ? 'Ton record actuel. Prochain test en semaine de décharge.' : 'Pose ton premier repère en semaine 1.', xp: '+75', p: null, won: false });
  }
  return out;
}

/* ---------- vues ---------- */
function rankBlock(C) {
  const i = rankOf(C.xp), lo = RANKS[i][0], hi = RANKS[i + 1] ? RANKS[i + 1][0] : null;
  const pct = hi ? Math.min(100, ((C.xp - lo) / (hi - lo)) * 100) : 100;
  const cs = (state.settings.callsign || '').trim();
  return `<div class="rank">${insignia(i)}<div><div class="nm">${esc(RANKS[i][1])}</div>${cs ? `<div class="cs">Indicatif ${esc(cs)}</div>` : ''}
  <div class="xpbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${pct}%"></i></div>
  <div class="xpline"><span>${C.xp} XP</span><span>${hi ? `${hi - C.xp} XP avant ${esc(RANKS[i + 1][1].toLowerCase())}` : 'Grade maximal'}</span></div></div></div>`;
}
function doneThisWeek(type, wk) { const end = iso(addDays(pd(wk), 6)); return logs().find((l) => l.type === type && l.date >= wk && l.date <= end); }
function vMission(C) {
  const t = today(), d = pd(t), cw = cycleWeek(t), wk = iso(monday(d)), dow = d.getDay();
  let type = DOW_TYPE[dow] || null, heroTitle, heroWhen, heroWhat, heroBtn, done = null;
  if (cw.before) { type = 'tirage'; }
  if (type) done = doneThisWeek(type, wk);
  if (!type || done) { const next = PLAN.find((k) => !doneThisWeek(k, wk)); if (next && !cw.before) type = next; }
  const today0 = DOW_TYPE[dow];
  if (cw.before) { heroWhen = `Début le ${dlabel(state.settings.start)}`; heroTitle = T.tirage.name; heroWhat = 'Première mission : pull et test de tractions en 1 min.'; heroBtn = `<button class="go ghost cut" data-open="tirage">Voir la mission</button>`; }
  else if (!PLAN.find((k) => !doneThisWeek(k, wk))) { heroWhen = 'Semaine bouclée'; heroTitle = 'Repos'; heroWhat = '<span class="done">Les 6 missions sont faites. Récupère.</span>'; heroBtn = ''; }
  else {
    const isToday = today0 === type;
    const dw = dow === 0 ? 7 : dow, ahead = T[type].dow > dw;
    heroWhen = isToday ? `Aujourd'hui, ${T[type].when.toLowerCase()}` : ahead ? `Prochaine mission : ${T[type].when.toLowerCase()}` : 'Mission en retard cette semaine';
    heroTitle = T[type].name; heroWhat = esc(subFor(type, cw)); heroBtn = `<button class="go cut" data-open="${type}">Lancer la mission</button>`;
  }
  const badge = (cw.before ? 'Reprise, semaine 1 sur 4' : (isRep(cw) ? 'Reprise' : 'Cycle ' + cw.n) + (cw.w === 4 ? ', semaine 4, décharge' : `, semaine ${cw.w} sur 4`));
  const cells = [1, 2, 3, 4, 5, 6, 0].map((k, i) => {
    const day = iso(addDays(pd(wk), i)), ty = DOW_TYPE[k];
    if (!ty) return `<div class="day rest${day === t ? ' now' : ''}"><span>D</span><b>—</b><span>repos</span></div>`;
    const ok = doneThisWeek(ty, wk);
    return `<button class="day${ok ? ' ok' : ''}${day === t ? ' now' : ''}" data-open="${ty}" aria-label="${T[ty].name}, ${ok ? 'fait' : 'à faire'}"><span>${'LMMJVS'[i]}</span><b>${T[ty].code}</b><span>${ok ? 'fait' : pd(day).getDate()}</span></button>`;
  }).join('');
  const since = iso(addDays(d, -6));
  const pains = logs().filter((l) => Array.isArray(l.douleur) && l.douleur.length && l.date >= since && l.date <= t);
  const painNote = pains.length ? `<p class="note alert">Douleur notée ces 7 derniers jours : ${esc([...new Set(pains.flatMap((l) => l.douleur))].join(' et '))}. Si elle revient à chaque séance, fais-la examiner avant de forcer.</p>` : '';
  const testNote = !cw.before && isTestW(cw) ? `<p class="note">Semaine de tests repères : tractions en 1 min au début du pull, bench à 70 kg et pompes en 1 min au début du push, beep test à la place du hard engine, squat à 80 kg au début des legs.</p>` : '';
  const saveNote = lastSaveOk ? '' : `<p class="note alert">Le téléphone refuse d'enregistrer. Exporte tes données dans Dossier avant de fermer l'app.</p>`;
  return `${rankBlock(C)}
  <section class="hero cut" aria-label="Mission du jour"><p class="when">${esc(heroWhen)}</p><h1 class="big">${esc(heroTitle)}</h1><p class="what">${heroWhat}</p>${heroBtn}</section>
  <p class="small mut" style="margin-top:10px">${esc(badge)}</p>
  <div class="week" aria-label="Missions de la semaine">${cells}</div>
  <div class="row2"><button class="btn cut" data-open="test">Noter un test</button><button class="btn cut" data-open="combat">BJJ en bonus</button></div>
  ${saveNote}${testNote}${painNote}`;
}
const qRow = (q) => `<div class="q cut${q.won ? ' won' : ''}"><span class="t">${esc(q.t)}</span><span class="xp">${esc(q.xp)}</span><span class="d">${esc(q.d)}</span>${q.p == null ? '' : `<span class="bar"><i style="width:${Math.round(q.p * 100)}%"></i></span>`}</div>`;
function vQuetes(C) {
  const owned = new Set(C.medals);
  return `${rankBlock(C)}<h2>Cette semaine</h2>${quests(C).map(qRow).join('')}
  <h2>Objectifs</h2>${objectives(C).map(qRow).join('')}
  <h2>Médailles</h2><div class="medals">${MEDALS.map((m) => `<div class="medal cut${owned.has(m.id) ? '' : ' off'}">${medalIcon(owned.has(m.id))}<span class="t">${esc(m.n)}</span><span class="d">${esc(m.d)}</span></div>`).join('')}</div>
  <h2>Barème</h2><div class="q cut"><span class="d" style="color:var(--craie)">Mission du plan : 100 XP, une fois par type et par semaine. Semaine complète : 150. Décharge tenue : 100. Charge en hausse : 25. Test repère : 50, record battu : 75. BJJ : 40, une fois par semaine. Une séance en plus du plan ne rapporte rien : le plan est déjà dosé.</span></div>`;
}
function logLine(l) {
  if (l.type === 'test') return `${TESTN[l.tid] ? TESTN[l.tid].n : (l.nom || 'Test')} : ${l.res || ''}`;
  const parts = [l.duree != null ? fmt(l.duree) + ' min' : '', l.rpe != null ? 'RPE ' + fmt(l.rpe) : '', l.fc ? 'FC ' + fmt(l.fc) : '', l.seuil ? fmt(l.seuil) + ' min au seuil' : ''].filter(Boolean);
  let det = '';
  if (Array.isArray(l.ex) && l.ex.length) det = l.ex.map((e) => `${EXN[e.id] || e.id} ${fmt(e.kg)}×${e.reps != null ? fmt(e.reps) : '?'}${e.fail ? ' échec' : ''}`).join(', ');
  if (l.core) det += (det ? ', ' : '') + (l.core.fait ? `core ${fmt(l.core.kg)} kg` : 'core sauté');
  if (l.variante) det = l.variante + (det ? ', ' + det : '');
  return parts.join(', ') + (det ? '\n' + det : '');
}
function vDossier(C) {
  const recs = TESTS.map((t) => { const b = C.best[t.id]; if (b == null) return ''; const v = t.id === 'beep' ? `palier ${Math.floor(b)}, navette ${Math.round((b % 1) * 100)}` : t.id === 't2400' ? mmss(b) : `${fmt(b)} reps`; return `<div class="rec"><span>${esc(t.n)}</span><b>${esc(v)}</b></div>`; }).join('');
  const lifts = Object.values(FONTE).flat().map((x) => { let top = null; for (const l of logs()) for (const e of (l.ex || [])) if (e.id === x.id && e.kg != null && e.reps != null && (!top || e.kg > top.kg || (e.kg === top.kg && e.reps > top.reps))) top = e; return top ? `<div class="rec"><span>${esc(EXN[x.id])}</span><b>${fmt(top.kg)} kg × ${fmt(top.reps)}</b></div>` : ''; }).join('');
  const hist = logs().slice(0, 80).map((l) => `<div class="log cut"><div class="h"><span><span class="k">${esc(T[l.type] ? T[l.type].name : l.type)}</span> <span class="small mut">${esc(dshort(l.date))}${l.deload ? ', décharge' : ''}</span></span><button class="del" data-del="${esc(l.id)}">Supprimer</button></div><p class="d" style="white-space:pre-line">${esc(logLine(l))}</p>${l.note ? `<p class="d">${esc(l.note)}</p>` : ''}</div>`).join('');
  return `<h2 style="margin-top:6px">Pour Claude</h2>
  <p class="small mut">Un fichier avec toutes tes séances, à envoyer dans la conversation pour une revue de semaine.</p>
  <div class="row2"><button class="btn cut" data-act="export">Exporter pour Claude</button><button class="btn cut" data-act="copy">Copier le texte</button></div>
  <h2>Records</h2>${recs || '<p class="mut small">Aucun test noté pour l’instant.</p>'}
  <h2>Meilleures séries</h2>${lifts || '<p class="mut small">Rien encore : ta première séance remplira cette liste.</p>'}
  <h2>Historique</h2>${hist || '<p class="mut small">Aucune séance. Lance la mission du jour depuis l’onglet Mission.</p>'}`;
}
function vReglages() {
  const s = state.settings;
  return `<h2 style="margin-top:6px">Réglages</h2>
  <form id="reg"><label class="field"><span>Indicatif, affiché sous ton grade</span><input id="s-cs" maxlength="24" value="${esc(s.callsign)}" autocomplete="off"></label>
  <label class="field"><span>Début du premier cycle, un lundi</span><input type="date" id="s-start" value="${esc(s.start)}"></label>
  <label class="field" style="grid-template-columns:auto 1fr;align-items:center;gap:10px"><input type="checkbox" id="s-rep" style="width:24px;min-height:24px"${s.reprise !== false ? ' checked' : ''}><span>Premier cycle en reprise</span></label>
  <button class="go cut" type="submit">Enregistrer les réglages</button></form>
  <h2>Sauvegarde</h2>
  <p class="small mut">Tes données restent sur ce téléphone. Exporte-les de temps en temps : c'est ta copie de secours, et c'est ce fichier que tu m'envoies.</p>
  <div class="row2"><button class="btn cut" data-act="export">Exporter</button><button class="btn cut" data-act="import">Importer un fichier</button></div>
  <p class="small mut" style="margin-top:10px" id="persist"></p>
  <p class="small mut" style="margin-top:18px">${logs().length} entrées. Version 1.</p>`;
}
function render() {
  const C = compute(logs());
  const v = $('#view');
  v.innerHTML = tab === 'mission' ? vMission(C) : tab === 'quetes' ? vQuetes(C) : tab === 'dossier' ? vDossier(C) : vReglages();
  document.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.tab === tab)));
  if (tab === 'reglages' && navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then((p) => { const e = $('#persist'); if (e) e.textContent = p ? 'Stockage protégé : le navigateur ne l’effacera pas de lui-même.' : 'Stockage non protégé : exporte régulièrement.'; }).catch(() => {});
  return C;
}

/* ---------- feuille de séance ---------- */
const stepper = (key, label, val, unit) => `<div class="stp"><label for="o-${key}">${esc(label)}</label><div class="ctl"><button type="button" data-st="${key}" data-dir="-1" aria-label="${esc(label)} moins">−</button><input id="o-${key}" data-in="${key}" inputmode="decimal" autocomplete="off" placeholder="–" value="${val == null ? '' : fmt(val)}"><button type="button" data-st="${key}" data-dir="1" aria-label="${esc(label)} plus">+</button></div>${unit ? `<label>${esc(unit)}</label>` : ''}</div>`;
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3"><polyline points="4,13 10,19 20,6"/></svg>';
function orders(type, cw, d) {
  const I = intens(), list = [];
  if (T[type].kind === 'fonte') {
    list.push({ tirage: 'BJJ ce soir en bonus : tu fais ton pull frais.', poussee: 'Pas de jambes : le hard engine est demain.', jambes: 'Hard engine hier, tempo samedi : 1 à 2 reps en réserve, jamais à l’échec.' }[type]);
    list.push('Échauffement 8 min : rameur ou vélo, mobilité épaules et hanches, puis séries d’approche.');
    list.push('RIR 1 à 2 sur les mouvements de base. Quand la dernière série touche le haut de la fourchette sans échec, la charge monte d’un palier.');
    if (d) list.push('Décharge : moins de séries, mêmes charges.');
    list.push('Douleur au-dessus de 3 sur 10 ou gonflement le lendemain : garde la charge de la semaine précédente.');
    list.push('Coche un exercice quand il est fait. Un exercice pas coché n’est pas enregistré.');
  } else if (type === 'engine') {
    const e = engineRx(cw); list.push('Échauffement 10 min : footing, gammes, 3 accélérations.', e.txt, 'Retour au calme : 10 min de footing très facile.');
    if (!isTestW(cw) && !I.r) list.push('Pas de 2400 m noté : la FC et le RPE pilotent.');
  } else if (type === 'z2') list.push(`${z2Dur(cw)} min, FC sous 140. Tu peux parler en phrases complètes.`, 'Les legs d’hier peuvent peser : reste sous 140 même si l’allure baisse.', 'On n’allonge que la durée, jusqu’à 60 min le vendredi midi.');
  else if (type === 'tempo') list.push('Échauffement 15 min.', `Au seuil : ${tempoDose(cw)}.`, `Intensité : ${I.tempo}. Quelques mots, pas une phrase.`, 'Retour au calme : 10 min.', 'Progression : la durée d’abord, +5 min toutes les 2 semaines, l’allure ensuite.');
  else if (type === 'combat') list.push('En bonus, hors du plan : tu y vas quand tu peux.', 'Le pull était à midi : tes avant-bras ne sont fatigués qu’une fois dans la semaine. Demain, c’est le push : un sparring dur ne gêne rien.');
  else if (type === 'test') list.push('Beep test : navettes de 20 m, palier 1 à 8,5 km/h, +0,5 km/h par palier.', 'Bench à 70 kg et squat à 80 kg : une série au maximum de reps. Tractions et pompes : maximum en 1 min.', '2400 m : au moins 48 h après un effort dur. Il recalcule tes allures de course.');
  return list;
}
function openSheet(type) {
  if (!T[type]) return;
  const date = today(), cw = cycleWeek(date), d = !cw.before && cw.w === 4 && type !== 'test';
  cur = { type, date, rpe: null, pain: new Set(), d, cw, items: {}, core: { fait: true, kg: 15 }, dur: plannedDur(type, cw), fc: null, seuil: type === 'tempo' ? seuilPlan(cw) : null, tid: 'beep', val: null, nav: 0, time: '' };
  const lc = (() => { for (const l of logs()) if (l.core && l.core.kg != null) return l.core.kg; return null; })(); if (lc != null) cur.core.kg = lc;
  const ld = logs().find((l) => l.type === type && l.duree); if (ld && T[type].kind === 'fonte') cur.dur = ld.duree;
  let body = '';
  const tag = d ? '<span class="tag dl">Décharge</span>' : !cw.before && isTestW(cw) && type !== 'combat' ? '<span class="tag">Tests repères</span>' : '';
  const sub = T[type].kind === 'test' ? 'Beep test, force, 2400 m' : `${T[type].when}. ${subFor(type, cw)}`;
  body += `<button class="back" type="button" data-close>‹ Retour</button><div class="shead"><h1>${esc(T[type].name)}</h1>${tag}</div><p class="mut small">${esc(sub)}</p>`;
  body += `<details class="orders"${T[type].kind === 'fonte' ? '' : ' open'}><summary>Ordres de mission</summary>${orders(type, cw, d).map((p) => `<p>${esc(p)}</p>`).join('')}</details>`;
  if (T[type].kind === 'fonte') {
    const skip = !cw.before && isTestW(cw) ? TESTF[type].skip : [];
    if (!cw.before && isTestW(cw)) body += `<p class="note">${esc(TESTF[type].t)} Note les résultats avec « Noter un test » après la séance.</p>`;
    for (const x of FONTE[type]) {
      if (skip.includes(x.id)) continue;
      const p = proposal(x, d); cur.items[x.id] = { kg: p.kg, reps: p.reps, fail: false, on: false };
      const sets = d ? Math.max(2, Math.round(x.s * 0.6)) : x.s;
      body += `<div class="ex cut" id="ex-${x.id}"><div class="h"><b>${esc(x.n)}</b><span class="tg">${sets} × ${x.lo} à ${x.hi}</span></div><p class="hint">${p.up ? `<strong>Monte à ${fmt(p.kg)} kg.</strong> ` : ''}${esc(p.hint)}</p>
      <div class="steps">${stepper(x.id + '-kg', x.u || 'kg', p.kg)}${stepper(x.id + '-r', 'Reps, dernière série', p.reps)}<button type="button" class="ok" data-on="${x.id}" aria-pressed="false" aria-label="${esc(x.n)} fait">${CHECK}</button></div>
      <button type="button" class="fail" data-fail="${x.id}" aria-pressed="false">Dernière série à l’échec</button></div>`;
    }
    body += `<div class="ex cut on" id="ex-core"><div class="h"><b>Circuit core aux plaques</b><span class="tg">${d ? 2 : 3} tours</span></div><p class="hint">${esc(CORE)}</p><div class="steps">${stepper('core-kg', 'Plaque', cur.core.kg, 'kg')}<span></span><button type="button" class="ok" data-core aria-pressed="true" aria-label="Circuit fait">${CHECK}</button></div></div>`;
  }
  if (type === 'test') {
    body += `<p class="lbl">Test</p><div class="chips" role="group" aria-label="Test">${TESTS.map((t) => `<button type="button" data-tid="${t.id}" aria-pressed="${t.id === cur.tid}">${esc(t.n)}</button>`).join('')}</div><div id="testIn"></div>`;
  }
  if (type !== 'test') {
    body += `<div class="steps" style="margin-top:16px;grid-template-columns:1fr 1fr">${stepper('dur', 'Durée totale', cur.dur, 'min')}${T[type].kind === 'run' ? stepper('fc', 'FC moyenne, facultatif', cur.fc, 'bpm') : '<span></span>'}</div>`;
    if (type === 'tempo') body += `<div class="steps" style="margin-top:8px;grid-template-columns:1fr 1fr">${stepper('seuil', 'Minutes au seuil', cur.seuil, 'min')}<span></span></div>`;
    body += `<p class="lbl">RPE de la séance : 1 très facile, 10 maximal</p><div class="rpe" role="group" aria-label="RPE">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<button type="button" data-rpe="${n}" aria-pressed="false">${n}</button>`).join('')}</div>`;
  }
  body += `<p class="lbl">Douleur pendant ou après</p><div class="chips pain" role="group" aria-label="Douleur"><button type="button" data-pain="genou" aria-pressed="false">Genou</button><button type="button" data-pain="épaule" aria-pressed="false">Épaule</button><button type="button" data-pain="autre" aria-pressed="false">Autre</button></div>
  <label class="field"><span>Date</span><input type="date" id="f-date" value="${date}"></label>
  <label class="field"><span>Note, facultatif</span><textarea id="f-note" maxlength="500"></textarea></label><p class="err" id="f-err" role="alert"></p>`;
  $('#sheetIn').innerHTML = body;
  $('#dock').innerHTML = `<button class="go cut" id="f-save" type="button"></button>`;
  if (type === 'test') renderTestIn();
  $('#sheet').classList.add('on'); $('#sheet').scrollTop = 0; document.body.style.overflow = 'hidden';
  try { history.pushState({ sheet: 1 }, ''); } catch (e) {}
  updSave();
}
function renderTestIn() {
  const t = TESTN[cur.tid], el = $('#testIn'); if (!el) return;
  if (cur.tid === 'beep') { const lb = (() => { for (const l of logs()) if (l.type === 'test' && l.tid === 'beep') return l; return null; })(); if (cur.val == null) cur.val = lb ? lb.val : null; el.innerHTML = `<div class="steps" style="margin-top:12px;grid-template-columns:1fr 1fr">${stepper('val', 'Palier', cur.val)}${stepper('nav', 'Navette', cur.nav)}</div>`; }
  else if (cur.tid === 't2400') el.innerHTML = `<label class="field"><span>Temps, au format 9:58</span><input id="f-time" inputmode="text" autocomplete="off" placeholder="9:58" value="${esc(cur.time)}"></label>`;
  else { const last = (() => { for (const l of logs()) if (l.type === 'test' && l.tid === cur.tid) return l.val; return null; })(); cur.val = last; el.innerHTML = `<div class="steps" style="margin-top:12px;grid-template-columns:1fr 1fr">${stepper('val', t.unit === 'reps' ? 'Reps' : 'Résultat', cur.val)}<span></span></div>${last != null ? `<p class="small mut" style="margin-top:6px">Record à battre : ${fmt(last)} au dernier test.</p>` : ''}`; }
}
function closeSheet(fromPop) { if (!fromPop) { try { if (history.state && history.state.sheet) history.back(); } catch (e) {} } $('#sheet').classList.remove('on'); document.body.style.overflow = ''; $('#sheetIn').innerHTML = ''; $('#dock').innerHTML = ''; cur = null; }
function updSave() {
  const b = $('#f-save'); if (!b || !cur) return;
  if (cur.type === 'test') { b.disabled = false; b.textContent = 'Enregistrer le test'; return; }
  if (!cur.rpe) { b.disabled = true; b.textContent = 'Choisis un RPE'; return; }
  b.disabled = false; b.textContent = cur.type === 'combat' ? 'Valider le BJJ' : 'Mission accomplie';
}
function stepVal(key, dir) {
  if (!cur) return;
  const m = key.match(/^(.+)-(kg|r)$/);
  if (m && cur.items[m[1]]) {
    const x = Object.values(FONTE).flat().find((y) => y.id === m[1]), it = cur.items[m[1]];
    if (m[2] === 'kg') it.kg = Math.max(0, round2((it.kg == null ? (x.kg || 0) : it.kg) + dir * x.step));
    else it.reps = Math.max(0, (it.reps == null ? x.lo : it.reps) + dir);
    setOn(m[1], true);
    $('#o-' + key).value = fmt(m[2] === 'kg' ? it.kg : it.reps);
    return;
  }
  const lim = { 'core-kg': [0, 40, 2.5], dur: [5, 240, 5], fc: [80, 200, 1], seuil: [0, 60, 1], val: [0, 200, 1], nav: [0, 16, 1] }[key];
  if (!lim) return;
  const getter = { 'core-kg': () => cur.core.kg, dur: () => cur.dur, fc: () => cur.fc, seuil: () => cur.seuil, val: () => cur.val, nav: () => cur.nav }[key];
  let v = getter(); if (v == null) v = key === 'fc' ? 140 : 0; else v = v + dir * lim[2];
  v = Math.min(lim[1], Math.max(lim[0], round2(v)));
  if (key === 'core-kg') cur.core.kg = v; else cur[key] = v;
  $('#o-' + key).value = fmt(v);
}
function setFromInput(key, raw) {
  if (!cur) return;
  const t = String(raw).trim().replace(',', '.'), v = t === '' ? null : parseFloat(t);
  if (v != null && !Number.isFinite(v)) return;
  const m = key.match(/^(.+)-(kg|r)$/);
  if (m && cur.items[m[1]]) { const it = cur.items[m[1]]; if (m[2] === 'kg') it.kg = v; else it.reps = v == null ? null : Math.round(v); setOn(m[1], true); return; }
  if (key === 'core-kg') cur.core.kg = v; else if (key in cur) cur[key] = v;
}
function setOn(id, on) { const it = cur.items[id]; if (!it) return; it.on = on; const c = $('#ex-' + id); if (c) { c.classList.toggle('on', on); const b = c.querySelector('[data-on]'); if (b) b.setAttribute('aria-pressed', String(on)); } }
function collect() {
  const date = ($('#f-date') && $('#f-date').value) || today(), cw = cycleWeek(date);
  const o = { id: newId(), type: cur.type, date, ts: tsFor(date), cycle: cw.w, cyc: cw.n, deload: !cw.before && cw.w === 4, douleur: [...cur.pain], note: (($('#f-note') && $('#f-note').value) || '').trim().slice(0, 500) };
  if (cur.type === 'test') {
    const t = TESTN[cur.tid]; o.tid = cur.tid; o.nom = t.n;
    if (cur.tid !== 't2400' && (cur.val == null || !Number.isFinite(cur.val))) return { err: 'Indique le résultat.' };
    if (cur.tid === 'beep') { o.val = Math.round(cur.val); o.nav = Math.round(cur.nav || 0); o.res = `palier ${o.val}, navette ${o.nav}`; }
    else if (cur.tid === 't2400') { const s = parseT(($('#f-time') || {}).value); if (!s) return { err: 'Écris le temps au format 9:58.' }; o.val = s; o.res = mmss(s); }
    else { o.val = Math.round(cur.val); o.res = `${o.val} reps`; }
    return { o };
  }
  o.duree = cur.dur; o.rpe = cur.rpe; o.charge = cur.dur && cur.rpe ? Math.round(cur.dur * cur.rpe) : null;
  if (T[cur.type].kind === 'fonte') {
    const miss = Object.entries(cur.items).find(([, it]) => it.on && (it.kg == null || it.reps == null));
    if (miss) return { err: `${EXN[miss[0]]} : indique la charge et les reps, ou décoche l’exercice. Au poids du corps, mets 0.` };
    o.ex = Object.entries(cur.items).filter(([, it]) => it.on).map(([id, it]) => ({ id, kg: it.kg, reps: it.reps, fail: !!it.fail }));
    o.core = { fait: !!cur.core.fait, kg: cur.core.kg };
    if (!o.ex.length && !o.core.fait) return { err: 'Coche au moins un exercice fait.' };
  }
  if (T[cur.type].kind === 'run' && cur.fc) o.fc = cur.fc;
  if (cur.type === 'tempo') o.seuil = cur.seuil;
  if (cur.type === 'engine') o.variante = engineRx(cw).t;
  return { o };
}
function doSave() {
  if (!cur) return;
  const r = collect(); if (r.err) { $('#f-err').textContent = r.err; return; }
  const before = compute(logs());
  state.logs.push(r.o); sortLogs();
  const ok = save();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  closeSheet();
  const C = render();
  showReward(before, C, r.o, ok);
}
function showReward(before, after, o, ok) {
  const gains = after.ev.filter((e) => e.id === o.id);
  const xp = after.xp - before.xp;
  const newMedals = after.medals.filter((m) => !before.medals.includes(m)).map((id) => MEDALS.find((m) => m.id === id));
  const r0 = rankOf(before.xp), r1 = rankOf(after.xp);
  const title = o.type === 'test' ? 'Test noté' : o.type === 'combat' ? 'BJJ noté' : 'Mission accomplie';
  let h = `<div class="stamp">${esc(title)}</div><div class="xpn">+${xp} XP</div>`;
  if (gains.length) h += `<ul>${gains.map((g) => `<li><span>${esc(g.t)}</span><b>+${g.xp}</b></li>`).join('')}</ul>`;
  else h += `<p class="mut" style="margin-top:10px">Déjà comptée cette semaine : pas d’XP en plus, le plan est déjà dosé.</p>`;
  newMedals.forEach((m) => { h += `<div class="up">${medalIcon(true)}<span>${esc(m.n)}</span><p class="mut small">${esc(m.d)}</p></div>`; });
  if (r1 > r0) h += `<div class="up">${insignia(r1)}<span>Promu ${esc(RANKS[r1][1].toLowerCase())}</span></div>`;
  if (!ok) h += `<p class="err">Le téléphone a refusé l’enregistrement. Exporte tes données depuis Dossier.</p>`;
  h += `<button class="go cut" data-close-reward style="margin-top:22px">Rompez</button>`;
  $('#rewardIn').innerHTML = h; $('#reward').classList.add('on');
  state.seen = after.medals; save();
}

/* ---------- export et import ---------- */
function exportData() {
  const C = compute(logs());
  return {
    app: 'ops-carnet', version: 1, exported: new Date().toISOString(),
    lisezmoi: 'Export du carnet OPS pour Claude. logs : une entrée par séance, la plus récente en premier. type : tirage (pull), poussee (push), jambes (legs), engine (hard engine), z2, tempo, combat (BJJ), test. ex : exercices faits, kg et reps de la dernière série, fail si échec. core : circuit core. duree en min, rpe de 1 à 10, charge = duree × rpe, fc moyenne, seuil en min. test : tid (beep, bench70, squat80, trac1, pomp1, t2400), val (palier, reps ou secondes), nav (navette). cycle : semaine du cycle (1 à 4), cyc : numéro du cycle, deload : semaine de décharge. resume.records : meilleur résultat par test (beep : palier + navette/100, t2400 : secondes).',
    resume: { grade: RANKS[rankOf(C.xp)][1], xp: C.xp, semainesCompletes: C.S.fullWeeks, serie: C.S.streak, records: C.best, medailles: C.medals },
    settings: state.settings, logs: logs(),
  };
}
async function doExport() {
  const txt = JSON.stringify(exportData(), null, 1), name = `ops-carnet-${today()}.json`;
  try {
    const f = new File([txt], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Carnet OPS' }); toast('Export partagé'); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Fichier téléchargé');
}
async function doCopy() { try { await navigator.clipboard.writeText(JSON.stringify(exportData())); toast('Copié : colle-le dans la conversation'); } catch (e) { toast('Copie refusée : utilise Exporter'); } }
function doImport(file) {
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const j = JSON.parse(rd.result); const inc = Array.isArray(j) ? j : j.logs;
      if (!Array.isArray(inc)) throw new Error('format');
      const have = new Set(logs().map((l) => l.id)); let n = 0;
      for (const l of inc) { if (l && typeof l.type === 'string' && T[l.type] && l.date && !have.has(l.id)) { l.id = l.id || newId(); l.ts = l.ts || tsFor(l.date); state.logs.push(l); n++; } }
      if (j.settings && !logs().length) state.settings = { ...DEF, ...j.settings };
      sortLogs(); save(); render(); toast(`${n} entrée${n > 1 ? 's' : ''} importée${n > 1 ? 's' : ''}`);
    } catch (e) { toast('Fichier illisible : choisis un export du carnet'); }
  };
  rd.readAsText(file);
}
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2400); }

/* ---------- événements ---------- */
document.querySelector('.tabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-tab]'); if (!b) return; tab = b.dataset.tab; render(); window.scrollTo(0, 0); });
$('#view').addEventListener('click', (e) => {
  const o = e.target.closest('[data-open]'); if (o) { openSheet(o.dataset.open); return; }
  const d = e.target.closest('[data-del]');
  if (d) { if (d.classList.contains('sure')) { state.logs = logs().filter((l) => l.id !== d.dataset.del); save(); render(); toast('Entrée supprimée'); } else { d.classList.add('sure'); d.textContent = 'Confirmer'; setTimeout(() => { if (d.isConnected) { d.classList.remove('sure'); d.textContent = 'Supprimer'; } }, 4000); } return; }
  const a = e.target.closest('[data-act]');
  if (a) { if (a.dataset.act === 'export') doExport(); else if (a.dataset.act === 'copy') doCopy(); else if (a.dataset.act === 'import') $('#importFile').click(); }
});
$('#view').addEventListener('submit', (e) => {
  if (e.target.id !== 'reg') return; e.preventDefault();
  const st = $('#s-start').value;
  state.settings = { ...state.settings, callsign: $('#s-cs').value.trim().slice(0, 24), start: /^\d{4}-\d{2}-\d{2}$/.test(st) ? iso(monday(pd(st))) : state.settings.start, reprise: $('#s-rep').checked };
  save(); render(); toast('Réglages enregistrés');
});
$('#importFile').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) doImport(f); e.target.value = ''; });
$('#sheet').addEventListener('click', (e) => {
  if (!cur) return;
  if (e.target.closest('[data-close]')) { closeSheet(); return; }
  const st = e.target.closest('[data-st]'); if (st) { buzz(); stepVal(st.dataset.st, +st.dataset.dir); return; }
  const on = e.target.closest('[data-on]'); if (on) { buzz(); setOn(on.dataset.on, !cur.items[on.dataset.on].on); return; }
  const fl = e.target.closest('[data-fail]'); if (fl) { const it = cur.items[fl.dataset.fail]; it.fail = !it.fail; fl.setAttribute('aria-pressed', String(it.fail)); setOn(fl.dataset.fail, true); return; }
  const cr = e.target.closest('[data-core]'); if (cr) { buzz(); cur.core.fait = !cur.core.fait; cr.setAttribute('aria-pressed', String(cur.core.fait)); $('#ex-core').classList.toggle('on', cur.core.fait); return; }
  const r = e.target.closest('[data-rpe]'); if (r) { buzz(); cur.rpe = +r.dataset.rpe; document.querySelectorAll('[data-rpe]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.rpe === cur.rpe))); updSave(); return; }
  const p = e.target.closest('[data-pain]'); if (p) { const k = p.dataset.pain; cur.pain.has(k) ? cur.pain.delete(k) : cur.pain.add(k); p.setAttribute('aria-pressed', String(cur.pain.has(k))); return; }
  const t = e.target.closest('[data-tid]'); if (t) { cur.tid = t.dataset.tid; cur.val = null; cur.nav = 0; document.querySelectorAll('[data-tid]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tid === cur.tid))); renderTestIn(); return; }
  if (e.target.closest('#f-save')) doSave();
});
$('#sheet').addEventListener('input', (e) => { if (!cur) return; if (e.target.id === 'f-time') cur.time = e.target.value; else if (e.target.dataset.in) setFromInput(e.target.dataset.in, e.target.value); });
$('#reward').addEventListener('click', (e) => { if (e.target.closest('[data-close-reward]') || e.target.id === 'reward') $('#reward').classList.remove('on'); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if ($('#reward').classList.contains('on')) $('#reward').classList.remove('on'); else if (cur) closeSheet(); } });
window.addEventListener('popstate', () => { if (cur) closeSheet(true); });

/* ---------- démarrage ---------- */
load(); render();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !cur) render(); });
})();
