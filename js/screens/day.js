// Pieces of the full day: a story page by page, and the rest. The pause sits on top of an activity, so the child's place is kept.
import { h } from '../util.js';
import { t } from '../i18n.js';
import { store } from '../store.js';
import { speak, hush } from '../speech.js';
import { buddy, bubble, scene, sayButton, voiceFor } from '../ui.js';

/** One short page at a time. Nothing moves on by itself. */
export function storyPages({ l, title, pages, lang, onStop, onDone }) {
  const root = h('div', {}); const voice = voiceFor(l, lang); let i = 0;
  const paint = (focus) => {
    const last = i === pages.length - 1; hush();
    root.replaceChildren(h('div', { class: 'bar-top' }, h('button', { type: 'button', class: 'btn small quiet', onclick: () => { hush(); onStop(); } }, t('q_stop')), dots(i, pages.length, t('rd_page', { n: i + 1, total: pages.length })), l.learning.fullDay && pauseButton(l, onStop)),
      h('div', { class: 'desk' }, h('aside', { class: 'side' }, buddy(l.buddy, 'happy'), bubble(i ? t('rd_page', { n: i + 1, total: pages.length }) : t('rd_help'), { 'aria-live': 'polite' })),
        h('section', { class: 'card story' }, h('div', { class: 'card-top' }, h('h1', { tabindex: '-1' }, title), sayButton(l, pages[i], lang)), h('p', { class: 'story-text', lang }, pages[i]),
          h('div', { class: 'row end nextbar' }, i > 0 && h('button', { type: 'button', class: 'btn quiet', onclick: () => { i--; paint(true); } }, t('rd_back')), h('button', { type: 'button', class: 'btn go', onclick: () => { hush(); if (last) onDone(); else { i++; paint(true); } } }, last ? t('rd_ask') : t('rd_next'))))));
    if (focus) root.querySelector('h1').focus({ preventScroll: true });
    if (l.learning.readAloud) speak((i ? '' : title + '. ') + pages[i], voice);
  };
  paint(); return root;
}
export const dots = (i, total, label) => h('div', { class: 'dots', role: 'img', 'aria-label': label }, Array.from({ length: total }, (_, k) => h('span', { class: k < i ? 'past' : k === i ? 'now' : '' })));

/** Rest ideas, and a quiet circle for those who want one. There is no alarm and no number counting down. */
function restBody(l) {
  const note = h('p', { class: 'help', 'aria-live': 'polite' }); const ring = h('div', { class: 'ring-box' }); let timer = null;
  const quiet = (min) => {
    clearInterval(timer); const from = Date.now(), all = min * 60000, len = 283; note.textContent = t('rs_left');
    ring.replaceChildren(h('span', { svg: `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="none" stroke="var(--line)" stroke-width="8"/><circle class="fill" cx="50" cy="50" r="45" fill="none" stroke="var(--link)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${len}" transform="rotate(-90 50 50)"/></svg>` }));
    timer = setInterval(() => { if (!ring.isConnected) return clearInterval(timer); const part = Math.min(1, (Date.now() - from) / all); ring.querySelector('.fill').setAttribute('stroke-dashoffset', String(len * (1 - part))); if (part === 1) { clearInterval(timer); note.textContent = t('rs_over'); } }, 1000);
  };
  const steps = t('rs_steps');
  return [h('div', { class: 'rest-top' }, buddy(l.buddy, 'happy'), h('ol', { class: 'rest-steps' }, steps.map((s) => h('li', {}, s))), sayButton(l, steps.join(' '))),
    h('div', { class: 'rest-quiet' }, h('span', { class: 'label', id: 'quiet' }, t('rs_quiet')), h('div', { class: 'row', role: 'group', 'aria-labelledby': 'quiet' }, [1, 3, 5].map((n) => h('button', { type: 'button', class: 'btn small quiet', onclick: () => quiet(n) }, t('rs_min', { n })))), ring, note)];
}

/** onStop: what to do when the child wants to finish for today. */
export function pauseButton(l, onStop) {
  return h('button', { type: 'button', class: 'btn small quiet pause', onclick: (e) => {
    // The pause is one step in the page history, so the phone's back button closes the pause and not the activity.
    hush(); const from = e.currentTarget; let stop = false; const leave = () => history.back();
    addEventListener('popstate', () => d.close(), { once: true }); history.pushState(null, '');
    const d = h('dialog', { class: 'pause-box', 'aria-labelledby': 'pause-t', oncancel: (x) => { x.preventDefault(); leave(); }, onclose: () => { d.remove(); if (stop) onStop(); else if (from.isConnected) from.focus({ preventScroll: true }); } },
      h('h2', { id: 'pause-t' }, t('rs_t')), h('p', { class: 'help' }, t('rs_kept')), restBody(l),
      h('div', { class: 'row pause-end' }, h('button', { type: 'button', class: 'btn go', onclick: leave }, t('rs_ready')), h('button', { type: 'button', class: 'btn quiet', onclick: () => { stop = true; leave(); } }, t('rs_stop'))));
    document.body.append(d); d.showModal(); d.querySelector('.btn.go').focus({ preventScroll: true });
  } }, t('rs_pause'));
}

/** The rest that is part of the day. */
export function restPage({ l, go }) {
  const end = () => { if (l.progress.plan) { l.progress.plan.rest = true; store.save(); } go('home'); };
  return h('div', { class: 'break' }, scene(l.look.world), h('div', { class: 'break-front rest-page' }, h('h1', { tabindex: '-1' }, t('rs_t')), restBody(l), h('button', { type: 'button', class: 'btn go big', onclick: end }, t('rs_ready'))));
}
