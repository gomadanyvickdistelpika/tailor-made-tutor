// One activity: an optional worked example, then the questions, then a treasure.
import { h, dayKey } from '../util.js';
import { t, tr, lang } from '../i18n.js';
import { makeRound, canBeNegative } from '../skills.js';
import { lessonRound, languageOf } from '../packs.js';
import { newSkill, recordAnswer, scheduleSkill } from '../learn.js';
import { topicsFor, programmeOf, classOf } from '../school.js';
import { store } from '../store.js';
import { WORLDS } from '../worlds.js';
import { line, askAI, checkChildText } from '../tutor.js';
import { speak, hush } from '../speech.js';
import { pauseButton, storyPages, restPage } from './day.js';
import { buddy, bubble, scene, sayButton, visual, optionFace, voiceFor, topicName } from '../ui.js';

export function practice({ learner: l, topicId, go, session }) {
  const topic = topicsFor(l).find((x) => x.id === topicId);
  if (!topic) { queueMicrotask(() => go('home')); return h('div'); }
  const today = dayKey(); const L = l.learning; const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  const state = () => l.progress.skills[topicId] || newSkill(topic.level);
  const opts = { lang: l.language, level: state().level, choices: L.choices, interests: L.interests, currency: programmeOf(l).currency.sign ? programmeOf(l).currency : undefined };
  const made = topic.pack ? lessonRound(topic.pack, topic.lesson, L.questions, seed, { choices: L.choices }) : makeRound(topicId, L.questions + 1, seed, opts);
  const sample = topic.pack ? null : made.length > L.questions ? made.pop() : null;
  const qs = made; const results = []; let i = 0, levelUp = false;
  const root = h('div', { class: 'practice' });
  // No jokes in a lesson about danger: the tutor speaks calmly when a lesson has a safety note.
  const speaker = topic.lesson && topic.lesson.safety ? { ...l, tutor: { ...l.tutor, style: 'calm' } } : l;
  const className = l.school.className || tr(classOf(l).name);

  /* ---------- lesson or worked example ---------- */
  const story = topic.lesson && topic.lesson.story.length ? topic.lesson.story : null;
  function lesson() {
    if (story) return root.replaceChildren(storyPages({ l, title: topic.lesson.title, pages: story, lang: languageOf(topic.pack, topic.lesson), onStop: () => go('home'), onDone: ask }));
    const x = topic.lesson; const qLang = topic.pack ? topic.pack.language : l.language; const exLang = topic.pack ? languageOf(topic.pack, x) : qLang; const help = voiceFor(l, qLang), other = voiceFor(l, exLang);
    const steps = topic.pack ? x.steps : [...sample.hints]; const ex = topic.pack ? x.example : { question: sample.title, steps: [], answer: sample.solution, visual: sample.visual };
    const blocks = [];
    if (x && x.goal) blocks.push([h('p', { class: 'goal' }, x.goal), x.goal]);
    if (x && x.safety) blocks.push([h('p', { class: 'care' }, h('b', {}, t('q_care') + '. '), x.safety), x.safety]);
    if (!topic.pack) blocks.push([h('div', {}, h('p', { class: 'qtitle' }, ex.question), visual(ex.visual)), sample.say || ex.question]);
    steps.forEach((s) => blocks.push([h('p', { class: 'step' }, s), s]));
    if (topic.pack && ex) blocks.push([h('div', { class: 'example' }, h('p', { lang: exLang }, h('b', {}, ex.question)), h('ol', {}, ex.steps.map((s) => h('li', {}, s))), h('p', { class: 'result', lang: exLang }, ex.answer)), [[ex.question, other], [ex.steps.join('. '), help], [ex.answer, other]]]);
    if (!topic.pack) blocks.push([h('p', { class: 'result' }, ex.answer), ex.answer]);
    let shown = L.oneAtATime ? 1 : blocks.length;
    const paint = (first) => {
      const done = shown >= blocks.length;
      root.replaceChildren(bar(), h('div', { class: 'desk' }, side(line(speaker, 'hint'), 'think'), h('section', { class: 'card' },
        h('div', { class: 'card-top' }, h('h1', { tabindex: '-1' }, topic.pack ? x.title : t('q_example')), sayButton(l, blocks.slice(0, shown).flatMap((b) => (Array.isArray(b[1]) ? b[1] : [[b[1], help]])), qLang)),
        h('div', { class: 'steps' }, blocks.slice(0, shown).map((b) => b[0])),
        h('div', { class: 'row end nextbar' }, h('button', { type: 'button', class: 'btn go', onclick: () => { if (done) ask(); else { shown++; paint(); } } }, done ? t('q_try') : t('q_step'))))));
      if (first) root.querySelector('h1').focus({ preventScroll: true }); else root.querySelector('.nextbar .btn').focus();
      if (L.readAloud) speak(blocks[shown - 1][1], help);
    };
    paint(true);
  }

  const bar = () => h('div', { class: 'bar-top' }, h('button', { type: 'button', class: 'btn small quiet', onclick: () => { hush(); if (results.length) close(); else go('home'); } }, t('q_stop')),
    h('div', { class: 'dots', role: 'img', 'aria-label': t('q_of', { n: Math.min(i + 1, qs.length), total: qs.length }) }, qs.map((_, k) => h('span', { class: k < i ? 'past' : k === i ? 'now' : '' }))), h('span', { class: 'topicname' }, topicName(topic)), L.fullDay && pauseButton(l, () => { hush(); if (results.length) close(); else go('home'); }));
  const side = (text, mood) => h('aside', { class: 'side' }, buddy(l.buddy, mood), bubble(text, { 'aria-live': 'polite' }));

  /* ---------- a question ---------- */
  function ask() {
    const q = qs[i]; let tries = 0, hints = 0, over = false; const out = new Set(); const chat = []; let busy = false;
    const voice = voiceFor(l, q.lang), helpLang = q.helpLang || q.lang, helpVoice = voiceFor(l, helpLang); const typed = L.answer === 'type' && q.number != null; const right = q.options[q.answer];
    const readAll = () => [q.say || q.title, q.visual && q.visual.type === 'sentence' ? q.visual.text : '', ...(typed ? [] : q.options.map((o) => o.say || o.text))].filter(Boolean).join('. ');

    const say = h('div', { class: 'bubble', 'aria-live': 'polite' }, i === 0 ? line(speaker, 'hello') : '…'); const who = h('div', { class: 'who' }); const mood = (m) => who.replaceChildren(buddy(l.buddy, m)); mood('happy');
    if (i > 0) say.textContent = t('q_of', { n: i + 1, total: qs.length });
    const help = h('div', { class: 'hints' }); const after = h('div', { class: 'after' });
    const hintBtn = h('button', { type: 'button', class: 'btn quiet', onclick: hint }, t('q_hint'));

    const choose = q.options.map((o, k) => h('button', { type: 'button', class: 'opt' + (o.emoji || o.shape ? ' pic' : ''), onclick: () => answer(k) }, optionFace(o)));
    const input = typed && h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': t('q_type'), placeholder: t('q_type') });
    // Some phone number pads have no minus key.
    const minus = typed && canBeNegative(topicId) && h('button', { type: 'button', class: 'btn quiet minus', 'aria-label': t('q_minus'), onclick: () => { if (over) return; const v = input.value.trim(); input.value = /^[-−–]/.test(v) ? v.slice(1) : '-' + v; input.focus(); } }, '+/−');
    const form = typed && h('form', { class: 'typed', onsubmit: (e) => { e.preventDefault(); typedAnswer(); } }, minus, input, h('button', { class: 'btn', type: 'submit' }, t('q_check')));

    function typedAnswer() {
      if (over) return;
      const v = Number(input.value.trim().replace(/[\s\u202f]/g, '').replace(/[−–]/g, '-').replace(',', '.').replace(/[^\d.-]/g, '') || NaN);
      if (!Number.isFinite(v)) { say.textContent = t('q_type_bad'); return; }
      if (Math.abs(v - q.number) < 1e-9) return finish(tries || hints ? 'helped' : 'first');
      const known = q.options.find((o, k) => k !== q.answer && Number(String(o.text).replace(/[^\d.,−-]/g, '').replace('−', '-').replace(',', '.')) === v);
      miss(known && known.why); input.select();
    }
    function answer(k) {
      if (over || out.has(k)) return;
      if (k === q.answer) return finish(tries || hints ? 'helped' : 'first');
      out.add(k); choose[k].classList.add('no'); choose[k].setAttribute('aria-disabled', 'true'); miss(q.options[k].why);
    }
    function miss(why) {
      tries++; const left = typed ? 3 - tries : q.options.length - out.size;
      if (tries >= 2 || left <= 1) return finish('shown');
      say.textContent = [line(speaker, 'wrong'), why].filter(Boolean).join(' '); mood('kind');
      if (L.readAloud) speak(say.textContent, helpVoice);
    }
    function hint() {
      if (over) return;
      if (hints >= q.hints.length) return finish('shown');
      const text = q.hints[hints++]; mood('think'); say.textContent = line(speaker, 'hint');
      help.append(h('p', { class: 'hint' }, h('span', { class: 'pip', 'aria-hidden': 'true' }, String(hints)), text));
      hintBtn.textContent = hints >= q.hints.length ? t('q_show') : t('q_hint_more');
      if (L.readAloud) speak(text, helpVoice);
    }
    function finish(result) {
      over = true; results.push(result);
      const r = recordAnswer(state(), result, typed ? 1 : q.options.length); if (r.change === 'up') levelUp = true; l.progress.skills[topicId] = r.skill;
      if (!l.progress.days.includes(today)) l.progress.days.push(today);
      store.save();
      choose.forEach((b, k) => { b.setAttribute('aria-disabled', 'true'); if (k === q.answer) b.classList.add('yes'); else b.classList.add('rest'); });
      if (typed) { input.readOnly = true; form.querySelectorAll('button').forEach((b) => { b.hidden = true; }); }
      hintBtn.hidden = true;
      const cheer = result !== 'shown'; mood(cheer ? 'cheer' : 'kind'); say.textContent = line(speaker, cheer ? 'right' : 'shown');
      const last = i === qs.length - 1; const go2 = h('button', { type: 'button', class: 'btn go', onclick: () => { hush(); i++; if (last) close(); else ask(); } }, last ? t('q_finish') : t('q_next'));
      after.replaceChildren(h('div', { class: 'why ' + (cheer ? 'good' : 'calmly') }, !cheer && h('p', {}, t('q_right_is'), ' ', h('b', { lang: q.lang }, optionFace(right))), h('p', {}, q.solution)), h('div', { class: 'row end nextbar' }, go2));
      go2.focus({ preventScroll: true }); after.scrollIntoView({ block: 'nearest', behavior: L.calm ? 'auto' : 'smooth' });
      if (L.readAloud) speak([say.textContent, cheer ? '' : q.solution].join(' '), helpVoice);
    }

    /* the optional AI helper */
    const ai = store.data.ai; const useAI = ai.mode !== 'off' && ai.agreed && ai.model;
    const log = h('div', { class: 'chat-log', 'aria-live': 'polite' });
    const ask1 = h('input', { type: 'text', maxlength: 240, placeholder: t('q_ask_ph'), 'aria-label': t('q_ask', { name: l.buddy.name }) });
    async function send(e) {
      e.preventDefault(); const text = ask1.value.trim(); if (!text || busy) return; ask1.value = '';
      const verdict = checkChildText(text);
      if (verdict === 'worry') { log.append(worryCard(l)); return; } // never sent anywhere
      if (verdict === 'private') { log.append(h('p', { class: 'them' }, t('q_private'))); return; }
      log.append(h('p', { class: 'me' }, text)); const wait = h('p', { class: 'them wait' }, t('q_thinking', { name: l.buddy.name })); log.append(wait); busy = true; mood('think');
      chat.push({ role: 'user', content: text }); let reply = null;
      if (!over) hints = Math.max(hints, 1); // asking for help is fine, and it counts as help
      try { reply = await askAI(ai, l, q, className, chat, over); } catch { /* fall back to the built-in clue */ }
      busy = false; mood('happy');
      if (reply) chat.push({ role: 'assistant', content: reply }); else chat.pop();
      wait.className = 'them'; wait.textContent = reply || `${t('q_ai_fail')} ${over ? q.solution : q.hints[Math.min(hints, 1)]}`;
      if (L.readAloud) speak(wait.textContent, helpVoice);
    }
    const chatBox = useAI && h('details', { class: 'chat' }, h('summary', {}, t('q_ask', { name: l.buddy.name })), log, h('form', { class: 'typed', onsubmit: send }, ask1, h('button', { class: 'btn small', type: 'submit' }, t('q_send'))), h('p', { class: 'help' }, t('q_ai_note')));

    root.replaceChildren(bar(), h('div', { class: 'desk' }, h('aside', { class: 'side' }, who, say),
      h('section', { class: 'card', lang: helpLang },
        h('div', { class: 'card-top' }, h('h1', { class: 'qtitle', tabindex: '-1', lang: q.lang }, q.title), sayButton(l, readAll(), q.lang)),
        q.passage && h('details', { class: 'passage', open: !story }, h('summary', {}, t(story ? 'rd_again' : 'q_read_first')), passageView(q.passage, q.lang), sayButton(l, q.passage, q.lang)),
        visual(q.visual), typed ? form : h('div', { lang: q.lang, class: 'opts n' + q.options.length + (q.options.some((o) => (o.text || '').length > 22) ? ' long' : q.options.some((o) => /[^\s-]{8}/.test(o.text || '')) ? ' wide' : '') }, choose),
        help, h('div', { class: 'row' }, hintBtn), after, chatBox)));
    root.querySelector('h1').focus({ preventScroll: true }); scrollTo({ top: 0 });
    if (L.readAloud || q.speak) speak(readAll(), voice);
  }

  /* ---------- the end ---------- */
  function close() {
    hush(); const n = results.length; const count = (r) => results.filter((x) => x === r).length;
    l.progress.skills[topicId] = scheduleSkill(state(), (count('first') + count('helped') * 0.6) / n, today);
    const world = WORLDS[l.look.world]; const found = l.progress.rounds % 12; l.progress.treasures.push(found); l.progress.rounds++; session.rounds++;
    const saved = store.put(l);
    const rest = !L.fullDay && L.breakEvery && session.rounds % L.breakEvery === 0;
    root.replaceChildren(h('div', { class: 'finish' }, scene(l.look.world), h('div', { class: 'finish-front' }, buddy(l.buddy, 'cheer', 'big'), h('section', { class: 'card' }, h('h1', { tabindex: '-1' }, line(speaker, 'done')),
      h('div', { class: 'treasure-big', role: 'img', 'aria-label': t('d_found') }, world.treasures[found]), h('p', {}, t('d_found') + '. ' + t('d_tried', { n })),
      h('ul', { class: 'tally' }, count('first') > 0 && h('li', {}, t('d_first', { n: count('first') })), count('helped') > 0 && h('li', {}, t('d_help', { n: count('helped') })), count('shown') > 0 && h('li', {}, t('d_shown', { n: count('shown') }))),
      levelUp && h('p', { class: 'up' }, t('d_up')), !saved && h('p', { class: 'care' }, t('d_nosave')),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn go', onclick: () => go(rest ? 'break' : 'home') }, t('d_home')), !rest && h('button', { type: 'button', class: 'btn quiet', onclick: () => go('go/' + encodeURIComponent(topicId), true) }, t('d_more')))))));
    root.querySelector('h1').focus({ preventScroll: true }); scrollTo({ top: 0 });
    if (L.readAloud) speak(root.querySelector('h1').textContent, voiceFor(l));
  }

  if (story || topic.pack ? story || topic.lesson.steps.length || topic.lesson.example : L.showFirst && sample) lesson(); else ask();
  return root;
}

export function worryCard(l) {
  const x = programmeOf(l).helpline;
  return h('div', { class: 'worry', role: 'alert' }, h('h2', {}, t('worry_t')), h('p', {}, t('worry')), h('p', {}, x ? t('worry_call', x) + '. ' : '', t('worry_none')));
}

export function breakScreen({ learner: l, go }) {
  if (l.learning.fullDay) return restPage({ l, go });
  const ideas = t('br_ideas'); const calm = l.learning.calm;
  const word = h('p', { class: 'breath-word' }, calm ? `${t('br_in')} … ${t('br_out')} …` : t('br_in'));
  const el = h('div', { class: 'break' }, scene(l.look.world), h('div', { class: 'break-front' }, h('h1', { tabindex: '-1' }, t('br_t')), h('div', { class: 'breath' }, buddy(l.buddy, 'happy')), word, h('p', { class: 'idea' }, ideas[Math.floor(Math.random() * ideas.length)]), h('button', { type: 'button', class: 'btn go', onclick: () => go('home') }, t('br_go'))));
  if (!calm) { let inn = true; const timer = setInterval(() => { if (!el.isConnected) return clearInterval(timer); inn = !inn; word.textContent = t(inn ? 'br_in' : 'br_out'); }, 4000); }
  return el;
}

/** A text to read. Lines with " | " between their parts become a table; the first of them is its heading row. */
export function passageView(text, lang) {
  const lines = text.split('\n'); const rows = lines.filter((x) => x.includes(' | ')).map((x) => x.split(' | ')); const from = lines.findIndex((x) => x.includes(' | '));
  if (rows.length < 2) return h('p', { lang }, text);
  const rest = (xs) => { const s = xs.join('\n').trim(); return s && h('p', { lang }, s); };
  const row = (cells, i) => h('tr', {}, cells.map((c, k) => (!i || !k ? h('th', { scope: i ? 'row' : 'col' }, c) : h('td', {}, c))));
  return h('div', { lang }, rest(lines.slice(0, from)), h('table', {}, h('thead', {}, row(rows[0], 0)), h('tbody', {}, rows.slice(1).map((r, i) => row(r, i + 1)))), rest(lines.slice(from).filter((x) => !x.includes(' | '))));
}
