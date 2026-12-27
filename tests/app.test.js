import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { newSkill, recordAnswer, scheduleSkill, buildPlan, nextStory, stage } from '../js/learn.js';
import { makeSum } from '../js/screens/games.js';
import { EDITIONS } from '../js/edition.js';
import { makeRng } from '../js/util.js';
import { WORLDS, palette } from '../js/worlds.js';
import { contrast } from '../js/util.js';
import { KINDS, buddySVG } from '../js/buddy.js';
import { SKILLS } from '../js/skills.js';
import { checkPack, lessonRound, packPrompt } from '../js/packs.js';
import { cleanLearner, cleanData, shareable } from '../js/store.js';
import { line, checkReply, checkChildText, systemPrompt, allowedUrl, askAI, STYLES, listModels, numberWords } from '../js/tutor.js';
import { topicsFor, levelsOf } from '../js/school.js';
import { LANGS } from '../js/i18n.js';
import { build } from '../tools/build-offline-list.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const json = (p) => JSON.parse(read(p));
const TODAY = '2026-03-10';

test('learning: good answers move up a level, trouble moves gently down', () => {
  let s = newSkill(1), ups = 0;
  for (let i = 0; i < 12 && s.level < 2; i++) { const r = recordAnswer(s, 'first', 4); s = r.skill; if (r.change === 'up') ups++; }
  assert.equal(s.level, 2); assert.equal(ups, 1); assert.ok(s.n >= 4);
  let d = newSkill(2); for (let i = 0; i < 6 && d.level > 1; i++) d = recordAnswer(d, 'shown', 4).skill;
  assert.equal(d.level, 1);
});
test('learning: a right answer out of two choices counts for less than one out of four', () => {
  assert.ok(recordAnswer(newSkill(), 'first', 2).skill.p < recordAnswer(newSkill(), 'first', 4).skill.p);
});
test('learning: topics come back later each time, and soon after trouble', () => {
  let s = scheduleSkill(newSkill(), 1, TODAY); assert.equal(s.due, '2026-03-12');
  s = scheduleSkill(s, 1, TODAY); assert.equal(s.due, '2026-03-14');
  assert.equal(scheduleSkill(s, 0.2, TODAY).due, '2026-03-11');
  assert.equal(scheduleSkill(newSkill(), 1, '2026-12-31').due, '2027-01-02');
});
test('learning: the plan puts due topics first, starts easy, and mixes subjects', () => {
  const skills = [{ id: 'a', subject: 'm', level: 1 }, { id: 'b', subject: 'm', level: 1 }, { id: 'c', subject: 'r', level: 3 }];
  const first = buildPlan({ skills, state: {}, today: TODAY });
  assert.deepEqual([first.main.id, first.warmup.id], ['a', 'c']);
  const state = { b: { ...newSkill(), n: 5, p: 0.6, last: '2026-03-01', due: '2026-03-05' }, c: { ...newSkill(), n: 9, p: 0.95, last: '2026-03-01', due: '2026-04-01' } };
  const p = buildPlan({ skills, state, today: TODAY });
  assert.deepEqual([p.main.id, p.main.why, p.warmup.id], ['b', 'due', 'c']);
  assert.equal(stage(undefined), 'new');
  assert.equal(buildPlan({ skills: [], state: {}, today: TODAY }).main, null);
});

test('learning: no subject is forgotten, even when a grown-up asked for more of another', () => {
  const skills = ['maths', 'physics', 'history', 'english'].flatMap((subject) => [1, 2, 3, 4, 5].map((i) => ({ id: subject + i, subject, level: 1 }))); const state = {}, seen = new Set();
  for (let d = 1; d <= 12; d++) { const today = `2026-01-${String(d).padStart(2, '0')}`; const p = buildPlan({ skills, state, focus: ['maths'], today }); for (const x of [p.main, p.extra]) { seen.add(skills.find((s) => s.id === x.id).subject); state[x.id] = { n: 5, p: 0.9, last: today, due: '2026-03-01' }; } }
  assert.equal(seen.size, 4);
});

test('every world is readable, also with any colour the child picks', () => {
  const tries = ['#ffffff', '#000000', '#ffff00', '#d93a45', '#2f6fe0', '#777777', '#00ff88', null];
  for (const world of Object.keys(WORLDS)) for (const primary of tries) for (const accent of tries) {
    const p = palette({ world, primary, accent }); const at = `${world} ${primary} ${accent}`;
    for (const [a, b] of [[p.ink, p.bg], [p.ink, p.surface], [p.muted, p.bg], [p.muted, p.surface], [p.link, p.surface], [p.link, p.bg], [p['on-primary'], p.primary], [p['on-accent'], p.accent], [p.ink, p.soft], [p.ink, p['accent-soft']]]) assert.ok(contrast(a, b) >= 4.5, `${at}: ${a} on ${b} is ${contrast(a, b).toFixed(2)}`);
  }
});
test('buddies draw in every mood and ignore unsafe values', () => {
  for (const kind of Object.keys(KINDS)) for (const mood of ['happy', 'think', 'cheer', 'kind']) assert.ok(!/undefined|NaN/.test(buddySVG({ kind }, mood)));
  const bad = buddySVG({ kind: 'cat', main: '"><script>', accent: 'red;', extra: '<b>' }, 'happy', '"><script>');
  assert.ok(!bad.includes('<script'));
});

test('both languages have the same texts with the same gaps', () => {
  const en = LANGS.en.words, fr = LANGS.fr.words; assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort());
  for (const k of Object.keys(en)) if (typeof en[k] === 'string') assert.deepEqual((fr[k].match(/\{\w+\}/g) || []).sort(), (en[k].match(/\{\w+\}/g) || []).sort(), k);
});
test('every text used in the code exists', () => {
  const code = ['js', 'js/screens'].flatMap((d) => readdirSync(new URL(`../${d}`, import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => read(`${d}/${f}`))).join('\n');
  for (const [, k] of code.matchAll(/\bt\('([a-z]\w*)'[,)]/g)) assert.ok(k in LANGS.en.words, k);
});
test('the tutor has lines for every style, with and without a name', () => {
  for (const language of ['en', 'fr']) for (const style of Object.keys(STYLES)) for (const name of ['Ama', '']) for (const m of ['hello', 'right', 'wrong', 'hint', 'shown', 'done']) for (const r of [0, 0.5, 0.99]) {
    const s = line(cleanLearner({ name, language, tutor: { style } }), m, () => r); assert.ok(s.length > 2 && !s.includes('{'), s);
  }
});

test('countries, classes and examples fit together', () => {
  const bands = json('data/bands.json'); const programmes = json('data/programmes/index.json').map((id) => json(`data/programmes/${id}.json`));
  for (const p of programmes) { assert.ok(p.name.en && p.name.fr && p.voice && p.currency, p.id); for (const c of p.classes) { const lv = levelsOf(c, bands); assert.ok(Object.keys(lv).length >= 6, `${p.id} ${c.id}`); for (const [id, v] of Object.entries(lv)) assert.ok(SKILLS[id] && [1, 2, 3].includes(v), `${p.id} ${c.id} ${id}`); (c.packs || []).forEach((k) => json(`data/packs/${k}.json`)); } }
  for (const b of Object.values(bands)) for (const [id, lv] of Object.entries(b)) assert.ok(SKILLS[id] && [1, 2, 3].includes(lv), id);
  for (const id of json('data/learners/index.json')) {
    const raw = json(`data/learners/${id}.json`), l = cleanLearner(raw); const p = programmes.find((x) => x.id === l.school.programme);
    for (const k of ['look', 'buddy', 'learning', 'tutor']) for (const [f, v] of Object.entries(raw[k])) assert.deepEqual(l[k][f], v, `${id} ${k}.${f} is not a valid choice`);
    const c = p.classes.find((x) => x.id === l.school.classId); assert.ok(c, id);
    assert.ok(topicsFor(l, { bands, cls: c, packs: [] }).length >= 6, id);
  }
});
test('topics follow the language and the grown-up choices', () => {
  const bands = json('data/bands.json');
  const fr = topicsFor(cleanLearner({ language: 'fr' }), { bands, cls: { age: 5 }, packs: [] }).map((x) => x.id); assert.ok(!fr.includes('letter-sounds'));
  assert.deepEqual(topicsFor(cleanLearner({ school: { skills: { times: 2, adding: 0, nonsense: 3 } } }), { bands, cls: { age: 5 }, packs: [] }).map((x) => [x.id, x.level]), [['times', 2]]);
});

test('built-in lesson packs are valid and every question has its right answer on screen', () => {
  for (const f of readdirSync(new URL('../data/packs', import.meta.url))) {
    const { pack, errors } = checkPack(json('data/packs/' + f)); assert.deepEqual(errors, []); const raw = json('data/packs/' + f);
    pack.lessons.forEach((l, i) => { for (const choices of [2, 3, 4]) for (const q of lessonRound(pack, l, 10, i + 1, { choices })) { const src = raw.lessons[i].questions.find((x) => x.q === q.title); assert.equal(q.options[q.answer].text, src.choices[src.answer]); assert.equal(q.hints.length, 3); assert.ok(q.hints.every(Boolean)); } });
  }
});
test('a subject can have its own language: questions in English, help in French', () => {
  const { pack } = checkPack(json('data/packs/congo-bepc.json')); const of = (s) => lessonRound(pack, pack.lessons.find((l) => l.subject === s), 1, 1)[0];
  assert.deepEqual([of('anglais').lang, of('anglais').helpLang], ['en', 'fr']); assert.deepEqual([of('histoire').lang, of('histoire').helpLang], ['fr', 'fr']);
  assert.equal(checkPack(pack).pack.subjects.find((s) => s.id === 'anglais').language, 'en', 'kept when a pack is checked again');
});
test('the CP2 pack covers the eight subjects of the 2018 national programme', () => {
  const { pack, errors } = checkPack(json('data/packs/congo-cp2.json')); assert.deepEqual(errors, []);
  // French is split into three: reading, speaking, writing and poetry.
  assert.equal(pack.subjects.map((s) => s.id).sort().join(), 'arts,civisme,ecriture,eps,langage,lecture,maths,musique,sante,sciences');
  for (const s of pack.subjects) assert.ok(pack.lessons.filter((l) => l.subject === s.id).length >= 5, s.id);
});
test('the CM1 pack has stories, eleven subjects and lists for the games', () => {
  const { pack, errors } = checkPack(json('data/packs/congo-cm1.json')); assert.deepEqual(errors, []); const stories = pack.lessons.filter((l) => l.story.length);
  assert.equal(pack.subjects.length, 11); assert.ok(stories.length >= 8 && stories.every((l) => l.subject === 'histoires' && l.story.length >= 4 && l.story.every((x) => x.length <= 220)));
  assert.equal(pack.games.pairs.length, json('data/packs/congo-cm1.json').games.pairs.length); assert.equal(pack.games.orders.length, json('data/packs/congo-cm1.json').games.orders.length);
  assert.equal(checkPack({ ...pack, games: { pairs: [{ title: 'x', items: [['a', 'b'], ['a', 'c'], ['d', 'e']] }], orders: [{ title: 'y', items: ['1', '1', '2'] }] } }).pack.games, undefined, 'lists with two right answers are left out');
});
test('the story of the day: a new one first, then the one read longest ago, and the same one all day', () => {
  assert.deepEqual(nextStory(['a', 'b'], {}, TODAY), { id: 'a', why: 'new' });
  assert.equal(nextStory(['a', 'b'], { a: { last: '2026-03-09' } }, TODAY).id, 'b'); assert.equal(nextStory(['a', 'b'], { a: { last: TODAY } }, TODAY).id, 'a');
  assert.deepEqual(nextStory(['a', 'b'], { a: { last: '2026-03-09' }, b: { last: '2026-03-01' } }, TODAY), { id: 'b', why: 'practice' }); assert.equal(nextStory([], {}, TODAY), null);
});
test('the full day is remembered: story, rest and game', () => {
  const plan = { day: TODAY, main: { id: 'times', why: 'new' }, read: { id: 'pack:x/y', why: 'new' }, rest: true, game: 'yes' }; const p = cleanLearner({ progress: { plan } }).progress.plan;
  assert.deepEqual([p.read.id, p.rest, p.game], ['pack:x/y', true, false]);
});
test('game sums are right, with one right answer and no doubles', () => {
  for (const age of [6, 8, 10, 14]) for (let i = 0; i < 400; i++) {
    const s = makeSum(makeRng(i + 1), age, 3); const v = Function('return ' + s.q.replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/'))(); // eslint-disable-line no-new-func
    assert.equal(v, s.v, s.q); assert.equal(s.options[s.answer], String(v)); assert.equal(new Set(s.options).size, 3, s.q); assert.ok(Number.isInteger(v) && v >= 0, s.q);
  }
});
test('every Android edition has its class, learner, lessons and icon', () => {
  const congo = json('data/programmes/congo.json');
  for (const [id, e] of Object.entries(EDITIONS)) { const l = json(`data/learners/${id}.json`); assert.deepEqual([l.language, l.school.programme, l.school.classId], ['fr', e.programme, e.classId], id); assert.ok(congo.classes.find((c) => c.id === e.classId).packs.includes(id)); assert.equal(checkPack(json(`data/packs/${id}.json`)).pack.language, 'fr'); for (const f of ['', '-front']) assert.ok(readFileSync(new URL(`../android/icons/${id}${f}.png`, import.meta.url)).length > 1000); }
});
test('the exam packs cover every written paper on the 2026 timetables', () => {
  const ids = (f) => json(`data/packs/${f}.json`).subjects.map((s) => s.id).sort().join();
  assert.equal(ids('congo-bepc'), 'anglais,francais,geo,histoire,maths,physique,svt'); assert.equal(ids('congo-bac-d'), 'anglais,chimie,francais,geo,histoire,maths,philo,physique,svt');
});
test('lesson packs: broken parts are explained, good parts are kept', () => {
  assert.equal(checkPack('hello').pack, null);
  const ok = { name: 'P', lessons: [{ title: 'T', questions: [{ q: 'Q?', choices: ['a', 'b'], answer: 1 }, { q: 'Q2', choices: ['a', 'a'], answer: 0 }, { q: 'Q3', choices: ['a', 'b'], answer: 5 }] }] };
  const r = checkPack('Here you go:\n```json\n' + JSON.stringify(ok) + '\n```\nEnjoy!'); assert.equal(r.pack.lessons[0].questions.length, 1); assert.equal(r.errors.length, 2); assert.match(r.errors[0], /same choice twice/);
  assert.ok(checkPack(r.pack).pack, 'a checked pack can be checked again');
  assert.match(packPrompt({ topic: 'Rivers', className: 'CM1', language: 'fr', interests: '' }), /Rivers[\s\S]*French/);
});

test('saved data: anything broken falls back, and it never crashes', () => {
  for (const junk of [null, 5, 'x', [], { learners: 'no' }, { learners: [null, 7, { name: { a: 1 }, look: 3, progress: { skills: { times: 'x', '../x y': {} } } }] }]) assert.ok(cleanData(junk).learners.every((l) => l.id && l.look.world));
  const l = cleanLearner({ name: '<img onerror=1>', buddy: { picture: 'javascript:alert(1)', main: 'url(x)' }, look: { world: 'constructor' } });
  assert.ok(!/[<>]/.test(l.name)); assert.equal(l.buddy.picture, null); assert.match(l.buddy.main, /^#[0-9a-f]{6}$/); assert.equal(typeof palette(l.look).bg, 'string');
  assert.deepEqual(cleanLearner(l), l, 'cleaning twice changes nothing');
});
test('sharing a design leaves out the name, picture and progress', () => {
  const l = cleanLearner({ name: 'Ama', buddy: { name: 'Bip', picture: 'data:image/png;base64,AAAA' }, progress: { rounds: 4, treasures: [1] } }); assert.ok(l.buddy.picture);
  const s = shareable(l), text = JSON.stringify(s); assert.ok(!text.includes('Ama') && !text.includes('base64') && !('progress' in s) && !('time' in s)); assert.equal(shareable(l, { withName: true }).name, 'Ama');
});

const q = { lang: 'en', title: 'What is 6 × 7?', options: [{ text: '42' }, { text: '36' }], answer: 0, solution: '6 × 7 = 42' };
test('AI replies: no answers given away, no links, no unkind or private talk', () => {
  assert.equal(checkReply('The answer is 42!', { answer: '42', title: q.title }), null);
  assert.equal(checkReply('The answer is 42.', { answer: '42', title: q.title }), null);
  assert.ok(checkReply('Think of 5 groups of 7, then one more group.', { answer: '42', title: q.title }));
  assert.ok(checkReply('It is 42 because 6 groups of 7 make 42.', { answer: '42', finished: true }));
  assert.ok(checkReply('Is it more than 420?', { answer: '42', title: '' }));
  assert.equal(checkReply("C'est l'oxygène", { answer: "l'oxygène", title: '' }), null);
  for (const bad of ['See https://x.com', 'You are stupid', 'What is your address?', "Keep this secret", '', null, 'Email me at a@b.co']) assert.equal(checkReply(bad, { finished: true }), null, String(bad));
  assert.equal(checkReply('Seven times eight equals fifty-six.', { answer: '56', title: '7 × 8 = ?' }), null); // a real reply from a small model
  assert.equal(checkReply('It is Fifty six, easy.', { answer: '56', title: '7 × 8 = ?' }), null);
  assert.equal(checkReply('Ça fait soixante-douze.', { answer: '72', title: '8 × 9 = ?' }), null);
  assert.ok(checkReply('Is it more than fifty?', { answer: '56', title: '7 × 8 = ?' }));
  assert.deepEqual([21, 71, 80, 91, 99, 200, 342].map((n) => numberWords(n)[1]), ['vingt et un', 'soixante et onze', 'quatre-vingts', 'quatre-vingt-onze', 'quatre-vingt-dix-neuf', 'deux cents', 'trois cent quarante-deux']);
  assert.equal(checkReply('<think>secret</think>**Try** again', { finished: true }), 'Try again');
});
test('child messages: worries and private details never leave the device', () => {
  for (const s of ['I want to die', 'someone hits me', 'my uncle touched me', 'on me frappe', "j'ai envie de mourir"]) assert.equal(checkChildText(s), 'worry', s);
  for (const s of ['my address is 4 Main St', 'call 089 123 4567', 'me@mail.com', "j'habite au 5 rue X"]) assert.equal(checkChildText(s), 'private', s);
  for (const s of ['why is 6 x 7 = 42?', 'what is a verb', 'is 1000 + 2500 = 3500', "c'est quoi un nom"]) assert.equal(checkChildText(s), 'ok', s);
});
test('AI requests carry the question but never the name, and only go to safe addresses', async () => {
  const l = cleanLearner({ name: 'Xantippe', buddy: { name: 'Bip' }, tutor: { style: 'coach' } }); let sent;
  const fake = async (url, o) => { sent = { url, body: o.body, headers: o.headers }; return { ok: true, json: async () => ({ choices: [{ message: { content: 'Count in sevens.' } }] }) }; };
  assert.equal(await askAI({ mode: 'server', url: 'https://ai.school.example/v1/', model: 'm', key: 'k' }, l, q, 'Third Class', [{ role: 'user', content: 'help' }], false, fake), 'Count in sevens.');
  assert.equal(sent.url, 'https://ai.school.example/v1/chat/completions'); assert.ok(!sent.body.includes('Xantippe')); assert.match(sent.body, /Never say the right answer/);
  assert.ok(!systemPrompt(l, q, 'X', false).includes('Xantippe'));
  assert.deepEqual(await listModels({ mode: 'server', url: 'https://ai.school.example/v1' }, async () => ({ ok: true, json: async () => ({ data: [{ id: 'x-abliterated:4b' }, { id: 'gemma3:4b' }] }) })), ['gemma3:4b']);
  await assert.rejects(askAI({ mode: 'server', url: 'http://evil.example/v1', model: 'm' }, l, q, '', [], false, fake));
  assert.ok(allowedUrl('http://localhost:1234/v1') && !allowedUrl('http://192.168.1.4/v1') && !allowedUrl('https://a:b@x.y/v1') && !allowedUrl('javascript:1'));
});

test('the offline file list is up to date (run: node tools/build-offline-list.mjs)', () => { assert.equal(read('sw.js').replace(/\r\n/g, '\n'), build().replace(/\r\n/g, '\n')); });
