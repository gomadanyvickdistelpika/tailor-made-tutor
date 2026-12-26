import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, INTERESTS, makeRound } from '../js/skills.js';

const langs = ['en', 'fr'];
const every = (fn) => {
  for (const [id, def] of Object.entries(SKILLS)) for (const lang of def.langs) for (const level of [1, 2, 3]) for (const choices of [2, 3, 4]) for (let seed = 1; seed <= 12; seed++) {
    const round = makeRound(id, 6, seed, { lang, level, choices, interests: [Object.keys(INTERESTS)[seed % 10]] });
    round.forEach((q) => fn(q, { id, lang, level, choices, seed }));
  }
};

test('every skill makes full rounds in every language and level', () => {
  for (const [id, def] of Object.entries(SKILLS)) for (const lang of def.langs) for (const level of [1, 2, 3])
    assert.equal(makeRound(id, 6, 7, { lang, level }).length, 6, `${id} ${lang} ${level}`);
});

test('questions are well formed: one right answer, no duplicates, three hints', () => {
  every((q, at) => {
    const where = JSON.stringify(at) + ' ' + q.title;
    assert.ok(q.title && q.solution, where);
    assert.equal(q.hints.length, 3, where);
    q.hints.forEach((x) => assert.ok(typeof x === 'string' && x.length > 0, where));
    assert.ok(q.options.length >= 2 && q.options.length <= at.choices, where + ' options ' + q.options.length);
    const faces = q.options.map((o) => o.text ?? o.emoji ?? o.shape + o.hex);
    assert.equal(new Set(faces).size, faces.length, where + ' ' + faces);
    assert.ok(q.answer >= 0 && q.answer < q.options.length, where);
    assert.ok(!q.options[q.answer].why, where + ' the right answer must not carry a mix-up note');
    assert.ok(!/undefined|NaN|\bnull\b|\[object/.test(JSON.stringify([q.title, q.hints, q.solution, q.options])), where + JSON.stringify(q));
  });
});

test('no times table clue is the question itself', () => {
  every((q, at) => { if (at.id === 'times') q.hints.forEach((x) => assert.ok(!x.includes(q.solution), `${q.title} ${x}`)); });
});

test('sums are correct when worked out a second way', () => {
  const calc = (t) => Function(`return (${t.replace(/,(?=\d{3})/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')})`)();
  let checked = 0;
  every((q, at) => {
    if (at.lang !== 'en') return;
    if (['adding', 'subtracting', 'times', 'sharing', 'order', 'decimals', 'negatives'].includes(at.id) && / = \?$/.test(q.title)) { assert.ok(Math.abs(calc(q.title.replace(' = ?', '')) - q.number) < 1e-9, q.title); checked++; }
    const pc = q.title.match(/^What is (\d+)% of (\d+)\?/); if (pc) { assert.ok(Math.abs((pc[1] * pc[2]) / 100 - q.number) < 1e-9, q.title); checked++; }
    const fr = q.title.match(/^What is (\d+)\/(\d+) of (\d+)\?/); if (fr) { assert.equal((fr[1] * fr[3]) / fr[2], q.number, q.title); checked++; }
    const eq = q.title.match(/^(\d+)x(?: \+ (\d+))? = (\d+)\./); if (eq) { assert.equal(eq[1] * q.number + Number(eq[2] || 0), Number(eq[3]), q.title); checked++; }
    const av = q.title.match(/average\) of ([\d, ]+)\?/); if (av) { const l = av[1].split(', ').map(Number); assert.equal(l.reduce((a, b) => a + b) / l.length, q.number, q.title); checked++; }
    if (at.id === 'counting') { assert.equal(q.visual.count, q.number); checked++; }
    if (at.id === 'area') { const { w, h } = q.visual; assert.equal(q.number, /around/.test(q.title) ? 2 * (w + h) : w * h); checked++; }
  });
  assert.ok(checked > 1500, 'checked ' + checked);
});

test('the shown answer matches the number behind it', () => {
  every((q, at) => {
    if (q.number == null || at.id === 'money') return;
    const n = Number(q.options[q.answer].text.replace(/ (cm[²³]?|cm\/s|rad\/s|[VΩAWJδ]|kWh|F CFA|jours)$/, '').replace(/[\u202f]/g, '').replace(at.lang === 'fr' ? ',' : /,/g, at.lang === 'fr' ? '.' : '').replace('−', '-'));
    assert.equal(n, q.number, at.id + ' ' + q.title + ' ' + q.options[q.answer].text);
  });
});

test('the same seed gives the same round, a different seed does not', () => {
  const a = makeRound('stories', 5, 42, { lang: 'en', level: 2 }), b = makeRound('stories', 5, 42, { lang: 'en', level: 2 });
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.map((q) => q.title), makeRound('stories', 5, 43, { lang: 'en', level: 2 }).map((q) => q.title));
});

test('interests appear inside number stories', () => {
  const titles = makeRound('stories', 6, 3, { lang: 'en', level: 1, interests: ['dinosaurs'] }).map((q) => q.title).join(' ');
  assert.match(titles, /dinosaur/);
  assert.match(makeRound('stories', 6, 3, { lang: 'fr', level: 1, interests: ['music'] }).map((q) => q.title).join(' '), /tambour/);
});

test('no wrong answer is secretly right: fractions like 2/4 and 1/2', () => {
  every((q, at) => {
    if (at.id !== 'fractions' || at.level !== 1) return;
    const value = (t) => { const [a, b] = t.split('/').map(Number); return a / b; };
    q.options.forEach((o, i) => { if (i !== q.answer) assert.notEqual(value(o.text), value(q.options[q.answer].text), o.text); });
  });
});

test('exam sums are correct when worked out a second way, from the words of the question', () => {
  // Reads the numbers back out of the French sentence and does the sum again, without using the question maker.
  const num = (t) => Number(t.replace(/\u202f/g, '').replace(',', '.').replace('−', '-')); const N = '([−\\d,\u202f]+)'; const at = (s) => new RegExp(s.replace(/#/g, N).replace(/~/g, '[\\s\\S]*?'));
  const rules = {
    pythagoras: [[at('AB = # cm et AC = #'), (a, b) => Math.hypot(a, b)], [at('BC = # cm et AB = #'), (a, b) => Math.sqrt(a * a - b * b)]],
    thales: [[at('AM = # cm, AB = # cm, (?:AN|MN) = # cm'), (a, b, c) => (c * b) / a]],
    vectors: [[at('u\\(# ; #\\) et v\\(# ; #\\)'), (a, b, c, d) => a * c + b * d], [at('A\\(# ; #\\) et B\\(# ; #\\)~distance'), (a, b, c, d) => Math.hypot(c - a, d - b)]],
    solids: [[at('pyramide~carrée de # cm~hauteur de #'), (r, h) => (r * r * h) / 3], [at('cône~rayon de # cm~hauteur de #'), (r, h) => (r * r * h) / 3]],
    electricity: [[at('courant de # A~résistance de # Ω'), (i, r) => i * r], [at('Sous # V~laisse passer # A'), (u, i) => u / i], [at('branche une résistance de # Ω sur # V'), (r, u) => u / r], [at('sous # V avec # A'), (u, i) => u * i], [at('résistances de # Ω et # Ω'), (a, b) => a + b], [at('de # W marche # heures. Quelle'), (w, t) => (w * t) / 1000], [at('de # W marche # heures. Le kWh coûte # F'), (w, t, p) => (w * t * p) / 1000]],
    lenses: [[at('focale de # cm'), (f) => 100 / f], [at('vergence de # δ'), (d) => 100 / d], [at('objet de # cm~image de # cm'), (a, b) => b / a]],
    energy: [[at('sac de # kg est à # m'), (m, h) => m * 10 * h], [at('objet de # kg avance à # m/s'), (m, v) => (m * v * v) / 2], [at('objet de # kg passe à # m~vitesse de # m/s'), (m, h, v) => m * 10 * h + (m * v * v) / 2]],
    integrals: [[at('de 0 à # de f\\(x\\) = #x²(?: \\+ #)?\\.'), (b, k, p = 0) => (k * b ** 3) / 3 + p * b], [at('de 0 à # de f\\(x\\) = #x\\.'), (b, k) => (k * b * b) / 2]],
    binomial: [[at('n = # et p = #\\. ~variance'), (n, p) => n * p * (1 - p)], [at('n = # et p = #\\. ~espérance'), (n, p) => n * p], [at('probabilité #\\. Il tire # fois'), (p, m) => 1 - (1 - p) ** m]],
    'half-life': [[at('est # jours. On a # noyaux~après # jours'), (T, n, t) => n * 0.5 ** (t / T)], [at('période de # jours~reste-t-il 1/#'), (T, d) => T * Math.log2(d)]],
    impedance: [[at('résistance de # Ω et une réactance de #'), (r, x) => Math.hypot(r, x)], [at('R = # Ω, Lω = # Ω et 1/\\(Cω\\) = #'), (r, a, b) => Math.hypot(r, a - b)], [at('R = # Ω\\) reçoit une tension efficace de #'), (r, u) => u / r]],
    spring: [[at('masse de # kg~raideur # N/m'), (m, k) => Math.sqrt(k / m)], [at('amplitude de # cm et une pulsation de #'), (x, w) => x * w], [at('raideur # N/m~amplitude de # m'), (k, x) => (k * x * x) / 2]],
    sequences: [[at('uₙ₊₁ = uₙ/# \\+ #\\.'), (a, b) => b / (1 - 1 / a)]],
  };
  const seen = new Set();
  for (const id of Object.keys(rules)) for (const level of [1, 2, 3]) for (let seed = 1; seed <= 60; seed++) for (const q of makeRound(id, 5, seed, { lang: 'fr', level, choices: 4 })) {
    if (q.number == null) continue; const hit = rules[id].findIndex(([re]) => re.test(q.title)); if (hit < 0) { assert.ok(['sequences'].includes(id), q.title); continue; }
    const [re, sum] = rules[id][hit]; seen.add(id + hit); const got = sum(...q.title.match(re).slice(1).filter((x) => x !== undefined).map(num)); assert.ok(Math.abs(got - q.number) < 1e-3, `${q.title} ${got} ${q.number}`);
  }
  for (const id of Object.keys(rules)) rules[id].forEach((_, i) => assert.ok(seen.has(id + i), `never met: ${id} ${i}`));
});
