import { h, dayKey } from '../util.js';
import { t, tr, lang, setLang, LANGS } from '../i18n.js';
import { topicsFor, subjectsFor, classOf, school } from '../school.js';
import { buildPlan, nextStory, stage } from '../learn.js';
import { WORLDS, sceneSVG } from '../worlds.js';
import { line } from '../tutor.js';
import { store, cleanLearner } from '../store.js';
import { applyLook, buddy, bubble, scene, topicName, subjectName, sayButton } from '../ui.js';
import { randomBuddy } from './studio.js';

export function minutesLeft(l, today = dayKey()) {
  if (!l.time.limit) return Infinity;
  const same = l.time.day === today;
  return Math.max(0, l.time.limit + (same ? l.time.extra : 0) - (same ? l.time.used : 0) / 60);
}

export function home({ learner: l, go }) {
  const today = dayKey(); const topics = topicsFor(l); const byId = new Map(topics.map((x) => [x.id, x])); const left = minutesLeft(l, today);
  // The plan is made once a day and kept, so it does not change while the child works through it.
  const full = l.learning.fullDay; const isStory = (x) => x.lesson && x.lesson.story.length > 0; const stories = topics.filter(isStory).map((x) => x.id);
  let plan = l.progress.plan;
  if (!plan || plan.day !== today || [plan.warmup, plan.main, plan.extra].some((p) => p && !byId.has(p.id))) { plan = l.progress.plan = { day: today, ...buildPlan({ skills: full ? topics.filter((x) => !isStory(x)) : topics, state: l.progress.skills, focus: l.school.focus, today }) }; store.save(); }
  if (full && stories.length && (!plan.read || !byId.has(plan.read.id))) { plan.read = nextStory(stories, l.progress.skills, today); store.save(); }
   const state = l.progress.skills; const isDone = (id) => state[id] && state[id].last === today;
  const allDone = full && plan.rest && plan.game && [plan.read, plan.main].every((p) => !p || isDone(p.id)); const hello = allDone ? t('fd_done') : line(l, 'hello'); const start = (id) => go('go/' + encodeURIComponent(id));

  if (left <= 0) return h('div', { class: 'home' }, h('div', { class: 'stage tall' }, scene(l.look.world), h('div', { class: 'stage-front' }, buddy(l.buddy, 'happy', 'big'), h('div', { class: 'bubble' }, h('h1', { tabindex: '-1' }, t('o_timeup')), h('p', {}, t('o_timeup_sub'))))), h('div', { class: 'row footrow' }, foot(l, go)));

  const stop = (part, key, n) => {
    if (!part || !byId.has(part.id)) return null; const x = byId.get(part.id); const done = isDone(x.id);
    return h('li', { class: 'stop' + (done ? ' done' : '') }, h('button', { type: 'button', onclick: () => start(x.id) }, h('span', { class: 'num', 'aria-hidden': 'true' }, done ? '✓' : n), h('span', { class: 'stop-text' }, h('small', {}, done ? t('o_done') : t(key)), h('strong', {}, topicName(x)), h('span', {}, t('why_' + part.why)))));
  };
  // A full day is the same five steps, in the same order, every day. The next step is marked.
  const step = (part, key, n, now) => { const el = stop(part, key, n); if (el && now) el.classList.add('next'); return el; };
  const extraStop = (done, key, title, why, n, now, to) => h('li', { class: 'stop' + (done ? ' done' : now ? ' next' : '') }, h('button', { type: 'button', onclick: () => go(to) }, h('span', { class: 'num', 'aria-hidden': 'true' }, done ? '✓' : n), h('span', { class: 'stop-text' }, h('small', {}, done ? t('o_done') : t(key)), h('strong', {}, t(title)), h('span', {}, t(why)))));
  function fullPath() {
    let found = false, k = 0; const first = (done) => !done && !found && (found = true);
    return [plan.read && step(plan.read, 'fd_read', ++k, first(isDone(plan.read.id))), plan.main && step(plan.main, 'fd_lesson', ++k, first(isDone(plan.main.id))), extraStop(plan.rest, 'fd_rest', 'fd_rest_t', 'fd_rest_w', ++k, first(plan.rest), 'break'), extraStop(plan.game, 'fd_game', 'fd_game_t', 'fd_game_w', ++k, first(plan.game), 'games'), plan.extra && step(plan.extra, 'fd_more', ++k)];
  }
  let n = 0; const path = full ? fullPath() : [[plan.warmup, 'o_warm'], [plan.main, 'o_main'], [plan.extra, 'o_extra']].filter(([p]) => p).map(([p, k]) => stop(p, k, ++n));
  const found = l.progress.treasures; const world = WORLDS[l.look.world]; const counts = world.treasures.map((e, i) => [e, found.filter((x) => x === i).length]);

  return h('div', { class: 'home' },
    h('div', { class: 'stage' }, scene(l.look.world), h('div', { class: 'stage-front' }, buddy(l.buddy, 'happy', 'big'), h('div', { class: 'bubble' }, h('h1', { tabindex: '-1' }, hello), sayButton(l, hello)))),
    h('div', { class: 'home-grid' },
      h('section', { class: 'today', 'aria-label': t('o_today') }, h('div', { class: 'headrow' }, h('h2', {}, t('o_today')), Number.isFinite(left) && h('span', { class: 'help' }, t('o_time', { n: Math.ceil(left) }))), h('ol', { class: 'path' }, path)),
      h('section', { class: 'treasures' }, h('h2', {}, t('o_treasure')), found.length ? h('div', { class: 'shelf' }, counts.map(([e, c]) => h('span', { class: 'gem' + (c ? '' : ' empty'), role: 'img', 'aria-label': c ? `${e} ${c}` : '' }, c ? e : '', c > 1 && h('small', {}, '×' + c)))) : h('p', { class: 'help' }, t('o_treasure_none')))),
    h('section', { class: 'subjects' }, h('h2', {}, t('o_pick')), subjectsFor(topics).map((s, k) => h('details', { class: 'subject', ...(k === 0 ? { open: true } : {}) }, h('summary', {}, h('span', { class: 'emo', 'aria-hidden': 'true' }, s.icon), h('span', {}, subjectName(s)), h('small', {}, s.pack ? t('k_count', { n: s.topics.length }) : '')),
      h('div', { class: 'topics' }, s.topics.map((x) => { const st = stage(state[x.id]); return h('button', { type: 'button', class: 'topic s-' + st, onclick: () => start(x.id) }, h('span', {}, topicName(x)), h('small', {}, t('st_' + st))); }))))),
    h('div', { class: 'row footrow' }, foot(l, go)));
}
const foot = (l, go) => [h('button', { type: 'button', class: 'btn small quiet', onclick: () => go('studio') }, t('o_edit')), h('button', { type: 'button', class: 'btn small quiet', onclick: () => go('') }, t('o_switch')), h('button', { type: 'button', class: 'btn small quiet', onclick: () => go('grown') }, t('grownups'))];

/* ---------- front page ---------- */
export function welcome({ go, tryExample, startNew }) {
  // The stage on the front page is a working demo of the main idea: everything can change.
  const ids = Object.keys(WORLDS).filter((w) => w !== 'paper');
  const demo = cleanLearner({ id: 'demo', language: lang(), look: { world: 'savanna' }, buddy: { kind: 'lion', name: 'Yélé', main: '#e8a90c', accent: '#a33a1e', extra: 'scarf' }, tutor: { style: 'playful' }, learning: { interests: [] } });
  const stageEl = h('div', { class: 'stage hero' });
  const paint = (mood = 'happy') => { applyLook(demo); stageEl.replaceChildren(scene(demo.look.world), h('div', { class: 'stage-front' }, buddy(demo.buddy, mood, 'big'), h('div', { class: 'hero-side' }, h('button', { type: 'button', class: 'btn', onclick: () => { demo.buddy = randomBuddy(Math.random); paint('cheer'); stageEl.querySelectorAll('button')[0].focus(); } }, t('w_buddy')), h('button', { type: 'button', class: 'btn', onclick: () => { demo.look.world = ids[(ids.indexOf(demo.look.world) + 1) % ids.length]; paint(); stageEl.querySelectorAll('button')[1].focus(); } }, t('w_world'))))); };
  paint();
  const mine = store.data.learners;
  const card = (l, title, about, label, on) => h('button', { type: 'button', class: 'who-card', onclick: on }, h('span', { class: 'thumb', svg: sceneSVG(l.look.world) }), buddy(l.buddy, 'happy', 'mid'), h('span', { class: 'who-text' }, h('strong', {}, title), about && h('span', {}, about), label && h('em', {}, label)));
  return h('div', { class: 'welcome' },
    h('header', { class: 'top' }, h('span', { class: 'brand' }, t('app')), h('div', { class: 'langs', role: 'group', 'aria-label': 'Language' }, Object.entries(LANGS).map(([k, x]) => h('button', { type: 'button', lang: k, 'aria-pressed': String(lang() === k), onclick: () => { setLang(k); store.data.uiLang = k; store.save(); go('', true); } }, x.name)))),
    mine.length > 0 && h('section', { class: 'mine' }, h('h2', {}, t('w_who')), h('div', { class: 'who-grid' }, mine.map((l) => card(l, l.name || l.buddy.name, tr(classOf(l).name), null, () => { store.data.active = l.id; store.save(); go('home'); })))),
    h('section', { class: 'intro' }, h('div', { class: 'intro-text' }, h('h1', { tabindex: '-1' }, t('w_title')), h('p', {}, t('w_sub')), h('button', { type: 'button', class: 'btn go big', onclick: () => startNew(demo) }, t('w_make'))), stageEl),
    h('section', {}, h('h2', {}, t('w_try')), h('div', { class: 'who-grid' }, school.examples.map((x) => { const l = cleanLearner(x); return card(l, l.name, tr(x.about), t('w_start', { name: l.name }), () => tryExample(x.id)); }))),
    h('footer', {}, h('p', {}, h('a', { href: 'https://github.com/gomadanyvickdistelpika/tailor-made-tutor' }, t('w_code')))));
}
