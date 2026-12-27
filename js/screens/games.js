// Four small games that practise real things. No clock, no lives, no flashing. A wrong tap only means "try again".
import { h, makeRng, int, pick, shuffle } from '../util.js';
import { t } from '../i18n.js';
import { store } from '../store.js';
import { WORLDS, sceneSVG } from '../worlds.js';
import { HEROES } from '../buddy.js';
import { packsOf, classOf } from '../school.js';
import { lessonRound } from '../packs.js';
import { speak, hush } from '../speech.js';
import { buddy, scene, sayButton, voiceFor } from '../ui.js';
import { pauseButton, dots } from './day.js';

const GAMES = {
  run: { hero: HEROES.runner, world: 'savanna', play: run },
  ball: { hero: HEROES.fighter, world: 'space', play: ball },
  web: { hero: HEROES.weaver, world: 'city', play: web },
  pairs: { hero: null, world: 'garden', play: pairs },
};

export function games({ learner: l, gameId, go }) {
  const g = Object.hasOwn(GAMES, gameId || '') ? GAMES[gameId] : null;
  if (!g) {
    return h('div', { class: 'games' }, h('div', { class: 'studio-head' }, h('h1', { tabindex: '-1' }, t('gm_t')), h('button', { type: 'button', class: 'btn small quiet', onclick: () => go('home') }, t('d_home'))), h('p', { class: 'help' }, t('gm_sub')),
      h('div', { class: 'who-grid doors' }, Object.entries(GAMES).map(([id, x]) => h('button', { type: 'button', class: 'who-card', onclick: () => go('games/' + id) }, h('span', { class: 'thumb', svg: sceneSVG(x.world) }), buddy(x.hero || l.buddy, 'happy', 'mid'), h('span', { class: 'who-text' }, h('strong', {}, t('gm_' + id)), h('span', {}, t('gm_' + id + '_w')))))));
  }
  const root = h('div', { class: 'practice game' }); const voice = voiceFor(l); const rng = makeRng((Date.now() ^ (Math.random() * 1e9)) >>> 0); let alive = true;
  const ctx = {
    l, rng, choices: l.learning.choices, age: classOf(l).age, hero: g.hero || l.buddy,
    say: (text) => { if (l.learning.readAloud) speak(text, voice); },
    /** The frame shared by the four games. stage: what moves. body: what to tap. */
    frame({ n, total, stage, title, body, note, first }) {
      root.replaceChildren(h('div', { class: 'bar-top' }, h('button', { type: 'button', class: 'btn small quiet', onclick: () => { hush(); go('games'); } }, t('q_stop')), dots(n, total, t('gm_step', { n: Math.min(n + 1, total), total })), l.learning.fullDay && pauseButton(l, () => go('home'))),
        stage, h('section', { class: 'card' }, h('div', { class: 'card-top' }, h('h1', { class: 'qtitle', tabindex: '-1' }, title), sayButton(l, title)), note, body));
      if (first) root.querySelector('h1').focus({ preventScroll: true });
    },
    later: (fn, ms) => setTimeout(() => { if (alive && root.isConnected) fn(); }, ms),
    end(key) {
      alive = false; const world = WORLDS[l.look.world]; const found = l.progress.rounds % 12; l.progress.treasures.push(found); l.progress.rounds++; if (l.progress.plan) l.progress.plan.game = true; store.save();
      root.replaceChildren(h('div', { class: 'finish' }, scene(g.world), h('div', { class: 'finish-front' }, buddy(ctx.hero, 'cheer', 'big'), h('section', { class: 'card' }, h('h1', { tabindex: '-1' }, t(key)), h('div', { class: 'treasure-big', role: 'img', 'aria-label': t('d_found') }, world.treasures[found]), h('p', {}, t('d_found') + '.'),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn go', onclick: () => go('home') }, t('d_home')), h('button', { type: 'button', class: 'btn quiet', onclick: () => go('games/' + gameId, true) }, t('gm_again')), h('button', { type: 'button', class: 'btn quiet', onclick: () => go('games') }, t('gm_other')))))));
      root.querySelector('h1').focus({ preventScroll: true }); ctx.say(t(key));
    },
  };
  queueMicrotask(() => g.play(ctx)); return root;
}

/** A line that reports on the last tap. It starts with the rule of the game. */
const noteLine = (text) => h('p', { class: 'gamenote', 'aria-live': 'polite' }, text);
const strip = (world, ...kids) => h('div', { class: 'strip', 'aria-hidden': 'true' }, scene(world), kids);

/** Answers to tap. Calls done() on the right one; a wrong one is crossed out and stays out. */
function choices(ctx, options, answer, note, done) {
  let over = false; const wide = options.some((o) => o.length > 22) ? ' long' : options.some((o) => /[^\s-]{8}/.test(o)) ? ' wide' : '';
  const btns = options.map((o, k) => h('button', { type: 'button', class: 'opt', onclick: () => {
    if (over || btns[k].classList.contains('no')) return;
    if (k !== answer) { btns[k].classList.add('no'); btns[k].setAttribute('aria-disabled', 'true'); note.textContent = t('gm_no'); return ctx.say(t('gm_no')); }
    over = true; btns.forEach((b, i) => { b.setAttribute('aria-disabled', 'true'); b.classList.add(i === k ? 'yes' : 'rest'); }); note.textContent = t('gm_yes'); done();
  } }, h('span', {}, o)));
  return h('div', { class: `opts n${options.length}${wide}` }, btns);
}
const NEXT = 1100; // time to see the hero move before the next question

/* ---------- 1. the run: sums in your head ---------- */
/** One sum for this age, with wrong answers that are near the right one. */
export function makeSum(rng, age, n = 3) {
  const a = (lo, hi) => int(rng, lo, hi); let q, v;
  if (age <= 7) { const x = a(2, 9), y = a(1, 9); [q, v] = rng() < 0.6 ? [`${x} + ${y}`, x + y] : [`${x + y} − ${y}`, x]; }
  else if (age <= 9) { const x = a(12, 60), y = a(3, 30), m = pick(rng, [2, 3, 4, 5, 10]), k = a(2, 9); [q, v] = pick(rng, [[`${x} + ${y}`, x + y], [`${x + y} − ${y}`, x], [`${m} × ${k}`, m * k]]); }
  else { const x = a(3, 9), y = a(4, 9), z = a(15, 80), e = a(6, 48); [q, v] = pick(rng, [[`${x} × ${y}`, x * y], [`${x} × ${y}`, x * y], [`${x * y} ÷ ${x}`, y], [`${z} + 9`, z + 9], [`${100} − ${z}`, 100 - z], [`${e} × 5`, e * 5], [`${2 * e} ÷ 2`, e], [`${z} × 10`, z * 10]]); }
  const near = shuffle(rng, [v + 1, v - 1, v + 2, v + 10, v - 10, v - 2].filter((x) => x >= 0 && x !== v));
  const opts = shuffle(rng, [v, ...near.slice(0, Math.max(1, n - 1))]);
  return { q, v, options: opts.map(String), answer: opts.indexOf(v) };
}
function run(ctx) {
  const total = 8; let i = 0; const seen = new Set(); const me = h('span', { class: 'mover' }, buddy(ctx.hero, 'happy', 'mid'));
  const place = () => { me.style.left = `${2 + (i / total) * 74}%`; };
  const stage = strip('savanna', h('span', { class: 'flags' }, Array.from({ length: total }, (_, k) => h('span', { style: { left: `${13 + ((k + 1) / total) * 74}%` } }, '🚩'))), me); place();
  const ask = () => {
    let s; do s = makeSum(ctx.rng, ctx.age, ctx.choices); while (seen.has(s.q)); seen.add(s.q); const note = noteLine(i ? '' : t('gm_run_h'));
    ctx.frame({ n: i, total, stage, title: `${s.q} = ?`, note, first: true, body: choices(ctx, s.options, s.answer, note, () => { i++; place(); ctx.later(i === total ? () => ctx.end('gm_end_run') : ask, NEXT); }) });
    ctx.say(i ? s.q : `${t('gm_run_h')} ${s.q}`);
  };
  ask();
}

/* ---------- 2. the energy ball: questions from the lessons ---------- */
function ball(ctx) {
  const total = 6; const lessons = packsOf(ctx.l).filter((p) => p.language === ctx.l.language).flatMap((p) => p.lessons.filter((x) => !x.story.length && !x.passage && !x.visual).map((x) => [p, x]));
  const qs = lessons.length >= total ? shuffle(ctx.rng, lessons).slice(0, total).map(([p, x], k) => { const q = lessonRound(p, x, 1, k + 1 + Math.floor(ctx.rng() * 1e6), { choices: ctx.choices })[0]; return { title: q.title, options: q.options.map((o) => o.text), answer: q.answer, why: q.solution }; })
    : Array.from({ length: total }, () => { const s = makeSum(ctx.rng, ctx.age, ctx.choices); return { title: `${s.q} = ?`, options: s.options, answer: s.answer, why: `${s.q} = ${s.v}` }; });
  let i = 0; const orb = h('span', { class: 'orb' }); const houses = Array.from({ length: total }, () => h('span', { class: 'house', svg: '<svg viewBox="0 0 60 64"><path d="M4 28 30 4l26 24z" fill="#5b3a2a"/><path d="M10 27h40v35H10z" fill="#c9a27a"/><rect class="window" x="17" y="34" width="11" height="12"/><rect class="window" x="33" y="34" width="11" height="12"/><path d="M25 62V51h11v11z" fill="#5b3a2a"/></svg>' }));
  const grow = () => { orb.style.setProperty('--size', String(0.3 + (i / total) * 0.7)); houses.forEach((x, k) => x.classList.toggle('lit', k < i)); };
  const stage = strip('space', h('span', { class: 'still' }, buddy(ctx.hero, 'cheer', 'mid'), orb), h('span', { class: 'village' }, houses)); grow();
  const ask = () => {
    const q = qs[i]; const note = noteLine(i ? '' : t('gm_ball_h')); const after = h('div', { class: 'after' });
    ctx.frame({ n: i, total, stage, title: q.title, note, first: true, body: h('div', { class: 'after' }, choices(ctx, q.options, q.answer, note, () => {
      i++; grow(); const next = h('button', { type: 'button', class: 'btn go', onclick: () => { hush(); if (i === total) ctx.end('gm_end_ball'); else ask(); } }, i === total ? t('q_finish') : t('q_next'));
      after.replaceChildren(h('div', { class: 'why good' }, h('p', {}, q.why)), h('div', { class: 'row end nextbar' }, next)); next.focus({ preventScroll: true }); after.scrollIntoView({ block: 'nearest' }); ctx.say(q.why);
    }), after) });
    ctx.say(`${i ? '' : t('gm_ball_h') + ' '}${q.title} ${q.options.join('. ')}`);
  };
  ask();
}

/* ---------- 3. thread by thread: put things in order ---------- */
function web(ctx) {
  const lists = packsOf(ctx.l).flatMap((p) => (p.games ? p.games.orders : [])); const top = ctx.age <= 7 ? 20 : ctx.age <= 9 ? 100 : 10000;
  const made = () => { const s = new Set(); while (s.size < 5) s.add(int(ctx.rng, 1, top)); return { title: t('gm_up'), items: [...s].sort((a, b) => a - b).map(String) }; };
  const rounds = lists.length >= 3 ? shuffle(ctx.rng, lists).slice(0, 3) : [made(), made(), made()]; let r = 0;
  const play = () => {
    const { title, items } = rounds[r]; const total = items.length; let i = 0, missed = 0; const note = noteLine(t('gm_web_h'));
    const me = h('span', { class: 'mover swing' }, buddy(ctx.hero, 'cheer', 'mid')); const x = (k) => 2 + (k / total) * 74, y = (k) => (k % 2 ? 54 : 22);
    const roofs = Array.from({ length: total + 1 }, (_, k) => h('span', { class: 'roof', style: { left: `${x(k) + 1}%`, height: `${y(k)}px` } })); const place = () => { me.style.left = x(i) + '%'; me.style.bottom = y(i) - 6 + 'px'; };
    const line = h('ol', { class: 'placed' }, items.map(() => h('li', {}, '…'))); place();
    const btns = shuffle(ctx.rng, items).map((it) => h('button', { type: 'button', class: 'opt', onclick: (e) => {
      const b = e.currentTarget; if (b.classList.contains('used')) return;
      if (it !== items[i]) { missed++; note.textContent = missed > 1 ? t('gm_next', { x: items[i] }) : t('gm_no'); return ctx.say(note.textContent); }
      line.children[i].textContent = it; line.children[i].className = 'on'; b.classList.add('used'); b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-label', `${it}. ${t('gm_done')}`); i++; missed = 0; place(); note.textContent = t('gm_yes');
      if (i === total) ctx.later(() => { r++; if (r === rounds.length) ctx.end('gm_end_web'); else play(); }, 1600);
    } }, h('span', {}, it)));
    ctx.frame({ n: r, total: rounds.length, stage: strip('city', roofs, me), title, note, first: true, body: [line, h('div', { class: 'opts tags' }, btns)] });
    ctx.say(`${title}. ${r ? '' : t('gm_web_h')}`);
  };
  play();
}

/* ---------- 4. pairs, all cards face up ---------- */
function pairs(ctx) {
  const lists = packsOf(ctx.l).flatMap((p) => (p.games ? p.games.pairs : []));
  const made = () => { const s = new Map(); while (s.size < 6) { const q = makeSum(ctx.rng, ctx.age); if (![...s.values()].includes(String(q.v))) s.set(q.q, String(q.v)); } return { title: t('gm_pairs'), items: [...s] }; };
  const { title, items } = lists.length ? pick(ctx.rng, lists) : made(); const some = shuffle(ctx.rng, items).slice(0, 6); let open = null, found = 0; const note = noteLine(t('gm_pairs_h'));
  const card = (side, k, text) => {
    const b = h('button', { type: 'button', class: 'opt pair', 'aria-pressed': 'false', onclick: () => {
      if (b.classList.contains('used')) return;
      if (!open || open.side === side) { if (open) open.b.setAttribute('aria-pressed', 'false'); open = open && open.b === b ? null : { side, k, b }; b.setAttribute('aria-pressed', String(!!open)); return; }
      const other = open; open = null; other.b.setAttribute('aria-pressed', 'false');
      if (other.k !== k) { note.textContent = t('gm_no'); return ctx.say(t('gm_no')); }
      found++; for (const c of [b, other.b]) { c.classList.add('used'); c.setAttribute('aria-disabled', 'true'); c.append(h('span', { class: 'pip' }, String(found))); }
      dotsNow(); note.textContent = t('gm_yes'); if (found === some.length) ctx.later(() => ctx.end('gm_end_pairs'), 1400);
    } }, h('span', {}, text)); return b;
  };
  const left = some.map((x, k) => card('a', k, x[0])), right = shuffle(ctx.rng, some.map((x, k) => [k, x[1]])).map(([k, x]) => card('b', k, x));
  let holder; const dotsNow = () => { const d = dots(found, some.length, t('gm_step', { n: Math.min(found + 1, some.length), total: some.length })); const old = holder.querySelector('.dots'); if (old) old.replaceWith(d); };
  const body = h('div', { class: 'pairs' }, h('div', {}, left), h('div', {}, right));
  ctx.frame({ n: 0, total: some.length, stage: strip('garden', h('span', { class: 'still' }, buddy(ctx.hero, 'happy', 'mid'))), title, note, first: true, body }); holder = body.closest('.practice');
  ctx.say(`${title}. ${t('gm_pairs_h')}`);
}
