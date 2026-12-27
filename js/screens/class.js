// Screens used only by the one-class Android apps: the first page, and the page where a teacher reads every lesson.
import { h } from '../util.js';
import { t, tr } from '../i18n.js';
import { store, cleanLearner } from '../store.js';
import { school, classOf, loadPacks, topicsFor, subjectsFor } from '../school.js';
import { languageOf } from '../packs.js';
import { sceneSVG } from '../worlds.js';
import { applyLook, buddy, scene, subjectName, topicName } from '../ui.js';
import { passageView } from './practice.js';
import { HEROES } from '../buddy.js';
import { edition, editionId, phone, version } from '../edition.js';

const preset = () => cleanLearner(school.examples.find((x) => x.id === editionId));

export function classWelcome({ go }) {
  const p = preset(); applyLook(p);
  const mine = store.data.learners; const open = (l) => { store.data.active = l.id; store.save(); go('home'); };
  const input = h('input', { type: 'text', maxlength: 24, autocomplete: 'off', autocapitalize: 'words', id: 'who' });
  const start = (e) => { e.preventDefault(); const l = cleanLearner({ ...p, id: '', name: input.value, buddy: hero }); store.put(l); open(l); };
  let hero = p.buddy; const front = h('div', { class: 'stage-front' }, buddy(hero, 'happy', 'big'));
  const choice = edition.heroes && h('div', { class: 'field' }, h('div', { class: 'label', id: 'hero' }, 'Choisis ton héros'), h('div', { class: 'picks faces heroes', role: 'group', 'aria-labelledby': 'hero' }, Object.values(HEROES).map((x) => h('button', { type: 'button', class: 'pick', 'aria-pressed': String(x.kind === hero.kind), onclick: (e) => { hero = x; e.currentTarget.parentNode.childNodes.forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); front.replaceChildren(buddy(x, 'cheer', 'big')); } }, buddy(x, 'happy', 'mini'), h('span', {}, x.name)))));
  const list = mine.length > 0 && h('section', { class: 'mine' }, h('h2', {}, t('w_who')), h('div', { class: 'who-grid' }, mine.map((l) => h('button', { type: 'button', class: 'who-card', onclick: () => open(l) }, h('span', { class: 'thumb', svg: sceneSVG(l.look.world) }), buddy(l.buddy, 'happy', 'mid'), h('span', { class: 'who-text' }, h('strong', {}, l.name || l.buddy.name), h('span', {}, l.buddy.name))))));
  return h('div', { class: 'welcome' }, h('header', { class: 'top' }, h('span', { class: 'brand' }, t('app'))), list,
    h('section', { class: 'intro' }, h('div', { class: 'intro-text' }, h('h1', { tabindex: '-1' }, t('w_title')), h('p', {}, t('w_sub')),
      h('form', { class: 'newpupil', onsubmit: start }, h('label', { class: 'label', for: 'who' }, mine.length ? 'Ajouter un élève : son prénom ou un surnom' : 'Prénom ou surnom de l’élève'), input, choice, h('button', { type: 'submit', class: 'btn go big' }, mine.length ? 'Ajouter' : 'Commencer'))),
    h('div', { class: 'stage hero' }, scene(p.look.world), front)),
    h('section', { class: 'card teacher' }, h('h2', {}, 'Pour les enseignants et les parents'), h('p', {}, 'Lisez toutes les leçons avec les réponses, et signalez ce qui est à corriger.'), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => go('relire') }, 'Relire les leçons'))),
    h('p', { class: 'help' }, `Version d’essai ${version}. Ce n’est pas une application officielle.`));
}

/** Opens the phone's own share menu (WhatsApp, SMS, e-mail). The person chooses where it goes, and can edit it first. */
async function send(text, note) {
  if (phone) return phone.share(text);
  try { await navigator.clipboard.writeText(text); note.textContent = 'Message copié.'; } catch { note.textContent = text; }
}
const OPINION = () => `Mon avis sur l’application ${t('app')} (version ${version})\n\n1. Le contenu suit-il le programme de la classe ? \n2. Quelles erreurs avez-vous vues ? \n3. Qu’est-ce qui manque ? \n4. Le niveau est-il trop facile, juste ou trop difficile ? \n5. L’utiliseriez-vous avec vos élèves ? Pourquoi ? `;

export function review({ go }) {
  const p = preset(); applyLook(p); const root = h('div', {});
  loadPacks(p).then(() => {
    const topics = topicsFor(p), subjects = subjectsFor(topics); const lessons = topics.filter((x) => x.pack); const note = h('p', { class: 'help', 'aria-live': 'polite' });
    const count = lessons.reduce((n, x) => n + x.lesson.questions.length, 0);
    const lesson = (x) => { // the text is only built when the lesson is opened, so the page stays light
      const d = h('details', { class: 'lesson' }, h('summary', {}, x.lesson.title)); let made = false;
      d.addEventListener('toggle', () => { if (!d.open || made) return; made = true; d.append(body(x, note)); }); return d;
    };
    root.replaceChildren(h('div', { class: 'grown review' }, h('div', { class: 'studio-head' }, h('h1', { tabindex: '-1' }, 'Relire les leçons'), h('button', { type: 'button', class: 'btn small quiet', onclick: () => go('') }, t('back'))),
      h('section', { class: 'card' }, h('p', {}, `${tr(classOf(p).name)} : ${lessons.length} leçons et ${count} questions, avec les bonnes réponses. Aucun enseignant ne les a encore relues : votre avis compte.`), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn go', onclick: () => send(OPINION(), note) }, 'Donner mon avis')), note),
      subjects.filter((s) => s.pack).map((s) => h('details', { class: 'subject' }, h('summary', {}, h('span', { class: 'emo', 'aria-hidden': 'true' }, s.icon), h('span', {}, subjectName(s)), h('small', {}, t('k_count', { n: s.topics.length }))), h('div', { class: 'lessons' }, s.topics.map(lesson)))),
      [...new Set(lessons.map((x) => x.pack))].filter((k) => k.games).map((k) => h('details', { class: 'subject' }, h('summary', {}, h('span', { class: 'emo', 'aria-hidden': 'true' }, '🎮'), h('span', {}, 'Listes des jeux')), h('div', { class: 'lessons' }, h('h3', {}, 'Paires'), h('ul', {}, k.games.pairs.map((g) => h('li', {}, h('b', {}, g.title + ' : '), g.items.map((y) => y.join(' = ')).join(' ; ')))), h('h3', {}, 'À mettre en ordre'), h('ul', {}, k.games.orders.map((g) => h('li', {}, h('b', {}, g.title + ' : '), g.items.join(' → '))))))),
      topics.some((x) => !x.pack) && h('section', { class: 'card' }, h('h2', {}, 'Exercices créés par l’application'), h('p', { class: 'help' }, 'En plus des leçons, l’application fabrique des exercices nouveaux à chaque fois sur ces sujets.'), h('ul', {}, topics.filter((x) => !x.pack).map((x) => h('li', {}, topicName(x)))))));
  });
  return root;
}
function body(x, note) {
  const l = x.lesson, lg = languageOf(x.pack, l); const ex = l.example;
  return h('div', { class: 'lesson-body' }, l.goal && h('p', {}, h('b', {}, 'Objectif : '), l.goal), l.safety && h('p', { class: 'care' }, l.safety), l.passage && h('div', { class: 'passage' }, passageView(l.passage, lg)),
    l.story.length > 0 && [h('h3', {}, 'Histoire'), l.story.map((s) => h('p', { lang: lg }, s))], l.steps.length > 0 && [h('h3', {}, 'Leçon'), h('ul', {}, l.steps.map((s) => h('li', {}, s)))],
    ex && [h('h3', {}, 'Exemple'), h('p', { lang: lg }, ex.question), h('ul', {}, ex.steps.map((s) => h('li', {}, s))), h('p', { lang: lg }, h('b', {}, ex.answer))],
    h('h3', {}, 'Questions'), h('ol', { class: 'qa' }, l.questions.map((q) => h('li', {}, h('p', { lang: lg }, q.q), h('ul', { lang: lg }, q.choices.map((c, i) => h('li', { class: i === q.answer ? 'ok' : '' }, c, i === q.answer && h('b', {}, ' ✓ juste')))), q.because && h('p', { class: 'help' }, q.because)))),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small', onclick: () => send(`${t('app')} (version ${version})\nLeçon : ${l.title} [${l.id}]\nÀ corriger : `, note) }, 'Signaler une erreur')));
}
