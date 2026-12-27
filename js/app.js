// Starts the app and moves between screens. Addresses look like #home, #studio, #go/times, #break, #games, #grown.
import { h, dayKey } from './util.js';
import { t, setLang, lang } from './i18n.js';
import { store, cleanLearner } from './store.js';
import { loadSchool, loadPacks, school } from './school.js';
import { applyLook } from './ui.js';
import { hush } from './speech.js';
import { welcome, home, minutesLeft } from './screens/home.js';
import { studio, randomBuddy, NAMES } from './screens/studio.js';
import { practice, breakScreen } from './screens/practice.js';
import { grown } from './screens/grown.js';
import { classWelcome, review } from './screens/class.js';
import { games } from './screens/games.js';
import { edition } from './edition.js';

const app = document.getElementById('app');
const session = { rounds: 0, grown: false };
let draft = null;

function go(where, force) { const next = '#' + where; if (location.hash === next || (where === '' && !location.hash)) { if (force !== false) render(); } else location.hash = next; }

async function render() {
  hush(); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); const [page, arg] = location.hash.replace(/^#/, '').split(/\/(.*)/s); const l = store.learner;
  let view;
  if (page === 'studio' && (draft || l)) { const learner = draft || l; setLang(learner.language); view = studio({ learner, isNew: !!draft, go: (w) => { draft = null; go(w); } }); }
  else if (l && ['home', 'go', 'break', 'games', 'grown'].includes(page)) {
    setLang(l.language); applyLook(l); await loadPacks(l).catch(() => {});
    if (page === 'go' && minutesLeft(l) > 0) view = practice({ learner: l, topicId: decodeURIComponent(arg || ''), go, session });
    else if (page === 'games' && minutesLeft(l) > 0) view = games({ learner: l, gameId: arg, go });
    else if (page === 'break') view = breakScreen({ learner: l, go });
    else if (page === 'grown') view = grown({ learner: l, go, session });
    else view = home({ learner: l, go });
  } else {
    session.grown = false; draft = null; setLang(store.data.uiLang || (navigator.language || 'en').slice(0, 2));
    if (edition) await loadPacks(school.examples[0]).catch(() => {});
    view = edition ? (page === 'relire' ? review({ go }) : classWelcome({ go })) : welcome({ go, tryExample, startNew });
  }
  if (page !== 'grown') session.grown = false;
  app.className = 'page-' + (page || 'welcome'); app.replaceChildren(view); document.title = t('app');
  document.querySelector('.skip').textContent = t('skip');
  if (page !== 'studio') { const f = view.querySelector('h1[tabindex]'); if (f && location.hash) f.focus({ preventScroll: true }); }
  scrollTo(0, 0);
}

function startNew(demo) {
  const b = demo ? { ...demo.buddy } : randomBuddy();
  draft = cleanLearner({ language: lang(), look: demo ? demo.look : {}, buddy: { ...b, name: b.name || NAMES[b.kind][0] }, school: { programme: lang() === 'fr' ? 'france' : 'ireland' }, learning: { calm: matchMedia('(prefers-reduced-motion: reduce)').matches } });
  go('studio');
}
function tryExample(id) {
  const x = school.examples.find((e) => e.id === id); if (!x) return go('');
  if (!store.data.learners.some((l) => l.id === id)) store.put(cleanLearner(x));
  store.data.active = id; store.save(); go('home');
}

// Count minutes only while the page is open and in front.
setInterval(() => {
  const l = store.learner; if (!l || document.hidden || !/^#(go|home|break|games)/.test(location.hash)) return;
  const today = dayKey(); if (l.time.day !== today) l.time = { ...l.time, day: today, used: 0, extra: 0 };
  l.time.used += 15; store.save();
}, 15000);

async function start() {
  store.load();
  try { await loadSchool(); } catch (e) { app.replaceChildren(h('section', { class: 'card gate' }, h('h1', {}, t('err_t')), h('p', {}, t('err')))); throw e; }
  addEventListener('hashchange', render);
  document.querySelector('.skip').addEventListener('click', (e) => { e.preventDefault(); app.focus(); });
  const wanted = new URLSearchParams(location.search).get('try');
  if (wanted && school.examples.some((e) => e.id === wanted)) { history.replaceState(null, '', location.pathname); tryExample(wanted); } else render();
  if (!edition && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const reg = await navigator.serviceWorker.register('sw.js').catch(() => null);
    if (reg) reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) document.body.append(h('div', { class: 'toast', role: 'status' }, t('update'), h('button', { type: 'button', class: 'btn small', onclick: () => location.reload() }, t('update_go')))); }); });
  }
}
start();
