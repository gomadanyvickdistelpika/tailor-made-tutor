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
    assert.ok(!/undefined|NaN|null|\[object/.test(JSON.stringify([q.title, q.hints, q.solution, q.options])), where + JSON.stringify(q));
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
    const n = Number(q.options[q.answer].text.replace(/ cm²?$/, '').replace(/[\u202f]/g, '').replace(at.lang === 'fr' ? ',' : /,/g, at.lang === 'fr' ? '.' : '').replace('−', '-'));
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
