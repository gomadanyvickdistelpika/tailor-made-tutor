// The studio: six short parts where the child builds the tutor. The preview changes straight away.
import { h, pick } from '../util.js';
import { t, tr, lang, setLang, LANGS } from '../i18n.js';
import { WORLDS, sceneSVG } from '../worlds.js';
import { KINDS, EXTRAS, HAIR, SKINS, HAIR_COLOURS, buddySVG } from '../buddy.js';
import { INTERESTS, SKILLS, SUBJECTS } from '../skills.js';
import { STYLES, line } from '../tutor.js';
import { school, programmeOf, classOf, levelsOf, topicsFor, subjectsFor, loadPacks } from '../school.js';
import { cleanLearner, store } from '../store.js';
import { edition } from '../edition.js';
import { speak } from '../speech.js';
import { applyLook, buddy, bubble, scene, picker, swatches, toggle, voiceFor, subjectName } from '../ui.js';

const PARTS = ['me', 'buddy', 'world', 'school', 'learn', 'tutor'];
const COLOURS = ['#d93a45', '#e8743b', '#e8a90c', '#3f9b57', '#2f8f9d', '#2f6fe0', '#6b4fc9', '#b3428f', '#6d4c3d', '#4a5568'];
export const NAMES = { dino: ['Roary', 'Rexa', 'Dino'], hero: ['Ace', 'Nova', 'Zuri'], robot: ['Bip', 'Volt', 'Pixel'], cat: ['Miso', 'Pumpkin', 'Luna'], owl: ['Hoot', 'Olive', 'Sage'], alien: ['Zog', 'Blip', 'Kiki'], lion: ['Yélé', 'Leo', 'Sunny'], fighter: ['Ngolo', 'Volta', 'Kora'], runner: ['Noki', 'Zéphyr', 'Turbo'], weaver: ['Nansi', 'Lila', 'Filo'] };

export function randomBuddy(rng = Math.random, keep = {}) {
  const kind = pick(rng, Object.keys(KINDS)); const main = pick(rng, COLOURS);
  return { ...keep, kind, name: pick(rng, NAMES[kind]), main, accent: pick(rng, COLOURS.filter((c) => c !== main)), extra: pick(rng, Object.keys(EXTRAS)), skin: pick(rng, SKINS), hair: pick(rng, Object.keys(HAIR)), hairColour: pick(rng, HAIR_COLOURS), picture: null };
}

export function studio({ learner, isNew, go, render }) {
  let d = structuredClone(learner); let part = 0; let says = line(d, 'hello');
  const root = h('div', { class: 'studio' });
  const named = () => d.buddy.name || t('s_buddy');

  const set = (path, value, { focus } = {}) => { // path like 'look.world'
    const keys = path.split('.'); let o = d; for (const k of keys.slice(0, -1)) o = o[k]; o[keys.at(-1)] = value;
    if (path === 'language') { setLang(value); }
    if (/^(tutor|language|name)/.test(path)) says = line(d, 'hello');
    draw(focus);
  };
  const finish = async () => {
    d.progress.plan = null; const l = cleanLearner(d); store.data.active = l.id; store.data.uiLang = l.language; store.put(l); go('home');
  };

  function preview() {
    return h('div', { class: 'stage' }, scene(d.look.world), h('div', { class: 'stage-front' }, buddy(d.buddy, 'happy', 'big'), bubble(says)));
  }
  const text = (label, value, max, on, help, attrs = {}) => h('div', { class: 'field' }, h('label', { class: 'label' }, label, h('input', { type: 'text', value, maxlength: max, autocomplete: 'off', oninput: (e) => on(e.target.value), ...attrs })), help && h('p', { class: 'help' }, help));

  const BODY = {
    me: () => [
      text(t('me_name'), d.name, 24, (v) => { d.name = v.trim(); says = line(d, 'hello', () => 0); const b = root.querySelector('.stage .bubble'); if (b) b.textContent = says; }, t('me_name_help')),
      !edition && picker({ label: t('me_lang'), value: d.language, items: Object.entries(LANGS).map(([value, x]) => ({ value, label: x.name })), onpick: (v) => set('language', v) }),
      picker({ label: t('me_likes'), help: t('me_likes_help'), many: true, value: d.learning.interests, cls: 'wide', items: Object.entries(INTERESTS).map(([value, x]) => ({ value, label: tr(x.name), face: h('span', { class: 'emo', 'aria-hidden': 'true' }, x.e) })), onpick: (v) => set('learning.interests', v) }),
    ],
    buddy: () => [
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small', onclick: () => { d.buddy = randomBuddy(Math.random, d.buddy); draw(); } }, t('b_random')),
        d.buddy.picture ? h('button', { type: 'button', class: 'btn small quiet', onclick: () => set('buddy.picture', null) }, t('b_pic_off')) : h('label', { class: 'btn small quiet file' }, t('b_pic'), h('input', { type: 'file', accept: 'image/*', onchange: (e) => usePicture(e.target.files[0]) }))),
      h('p', { class: 'help', id: 'picnote' }, t('b_pic_help')),
      !d.buddy.picture && [
        picker({ label: t('b_kind'), value: d.buddy.kind, cls: 'faces', items: Object.entries(KINDS).map(([value, x]) => ({ value, label: tr(x), face: h('span', { class: 'mini', svg: buddySVG({ ...d.buddy, kind: value }, 'happy') }) })), onpick: (v) => { const auto = !d.buddy.name || Object.values(NAMES).flat().includes(d.buddy.name); if (auto) d.buddy.name = NAMES[v][0]; set('buddy.kind', v); } }),
        ['hero', 'fighter', 'weaver'].includes(d.buddy.kind) && [
          swatches({ label: t('b_skin'), colours: SKINS, value: d.buddy.skin, free: false, onpick: (v) => set('buddy.skin', v) }),
          d.buddy.kind === 'hero' && picker({ label: t('b_hair'), value: d.buddy.hair, items: Object.entries(HAIR).map(([value, x]) => ({ value, label: tr(x) })), onpick: (v) => set('buddy.hair', v) }),
          swatches({ label: t('b_haircolour'), colours: HAIR_COLOURS, value: d.buddy.hairColour, free: false, onpick: (v) => set('buddy.hairColour', v) }),
        ],
        swatches({ label: t('b_main'), colours: COLOURS, value: d.buddy.main, onpick: (v) => set('buddy.main', v) }),
        swatches({ label: t('b_accent'), colours: COLOURS, value: d.buddy.accent, onpick: (v) => set('buddy.accent', v) }),
        picker({ label: t('b_extra'), value: d.buddy.extra, items: Object.entries(EXTRAS).map(([value, x]) => ({ value, label: tr(x) })), onpick: (v) => set('buddy.extra', v) }),
      ],
      text(t('b_name'), d.buddy.name, 20, (v) => { d.buddy.name = v.trim(); }),
    ],
    world: () => [
      picker({ label: t('l_world'), value: d.look.world, cls: 'worlds', items: Object.entries(WORLDS).map(([value, w]) => ({ value, label: tr(w.name), face: h('span', { class: 'thumb', svg: sceneSVG(value) }) })), onpick: (v) => { d.look.primary = null; d.look.accent = null; set('look.world', v); } }),
      picker({ label: t('l_corners'), value: d.look.corners, items: ['bubbly', 'round', 'square'].map((v) => ({ value: v, label: t('l_' + v) })), onpick: (v) => set('look.corners', v) }),
      picker({ label: t('l_font'), value: d.look.font, cls: 'fonts', items: ['round', 'clear', 'hand', 'book'].map((v) => ({ value: v, label: t('f_' + v) })), onpick: (v) => set('look.font', v) }),
      swatches({ label: t('b_main'), colours: COLOURS, value: d.look.primary || WORLDS[d.look.world].primary, onpick: (v) => set('look.primary', v) }),
      swatches({ label: t('b_accent'), colours: COLOURS, value: d.look.accent || WORLDS[d.look.world].accent, onpick: (v) => set('look.accent', v) }),
      h('p', { class: 'help' }, t('l_colours_help')),
      (d.look.primary || d.look.accent) && h('button', { type: 'button', class: 'btn small quiet', onclick: () => { d.look.primary = null; set('look.accent', null); } }, t('l_reset')),
    ],
    school: () => {
      const p = programmeOf(d), c = classOf(d); d.school.programme = p.id; d.school.classId = c.id;
      const topics = topicsFor(d); const subs = subjectsFor(topics); const band = levelsOf(c); const levels = d.school.skills || band;
      return [
        !edition && h('div', { class: 'field' }, h('label', { class: 'label' }, t('c_country'), h('select', { value: p.id, onchange: async (e) => { const q = school.programmes.find((x) => x.id === e.target.value); const same = q.classes.find((x) => x.age === c.age) || q.classes[0]; d.school = { ...d.school, programme: q.id, classId: same.id, skills: null, focus: [] }; await loadPacks(d); draw(); } }, school.programmes.map((x) => h('option', { value: x.id }, tr(x.name)))))),
        !edition && picker({ label: t('c_class'), value: c.id, items: p.classes.map((x) => ({ value: x.id, label: tr(x.name) })), onpick: async (v) => { d.school = { ...d.school, classId: v, skills: null, focus: [] }; await loadPacks(d); draw(); } }),
        text(t('c_own'), d.school.className, 40, (v) => { d.school.className = v.trim(); }),
        subs.length > 1 && picker({ label: t('c_focus'), help: t('c_focus_help'), many: true, value: d.school.focus, items: subs.map((s) => ({ value: s.id, label: `${s.icon} ${subjectName(s)}` })), onpick: (v) => set('school.focus', v) }),
        h('details', { class: 'more', ...(openMore ? { open: true } : {}), ontoggle: (e) => { openMore = e.target.open; } }, h('summary', {}, t('c_skills')), h('p', { class: 'help' }, t('c_skills_help')),
          d.school.skills && h('button', { type: 'button', class: 'btn small quiet', onclick: () => set('school.skills', null) }, t('c_all')),
          Object.keys(SUBJECTS).map((sid) => h('fieldset', {}, h('legend', {}, SUBJECTS[sid][lang()]), Object.entries(SKILLS).filter(([, s]) => s.subject === sid && s.langs.includes(d.language)).map(([id, s]) => h('label', { class: 'skillrow' }, h('span', {}, s.name[lang()]), h('select', { value: String(levels[id] || 0), onchange: (e) => { d.school.skills = { ...levels, [id]: Number(e.target.value) }; draw(); } }, [0, 1, 2, 3].map((n) => h('option', { value: String(n) }, t('lv' + n))))))))),
        h('p', { class: 'help' }, h('b', {}, t('c_note') + '. '), tr(p.note)),
      ];
    },
    learn: () => {
      const L = d.learning; const tog = (k, key) => toggle(t(key), L[k], (v) => set('learning.' + k, v));
      return [
        h('div', { class: 'field' }, h('div', { class: 'label' }, t('h_helps')), h('div', { class: 'toggles' }, tog('readAloud', 'h_read'), tog('bigText', 'h_big'), tog('calm', 'h_calm'), tog('showFirst', 'h_first'), tog('oneAtATime', 'h_one'), tog('fullDay', 'h_day'))),
        picker({ label: t('h_questions'), value: L.questions, items: [3, 5, 8, 10].map((v) => ({ value: v, label: String(v) })), onpick: (v) => set('learning.questions', v) }),
        picker({ label: t('h_choices'), value: L.choices, items: [2, 3, 4].map((v) => ({ value: v, label: String(v) })), onpick: (v) => set('learning.choices', v) }),
        picker({ label: t('h_answer'), value: L.answer, items: [{ value: 'tap', label: t('h_tap') }, { value: 'type', label: t('h_type') }], onpick: (v) => set('learning.answer', v) }),
        !L.fullDay && picker({ label: t('h_break'), value: L.breakEvery, items: [1, 2, 3, 0].map((v) => ({ value: v, label: v === 0 ? t('h_never') : v === 1 ? t('h_break_1') : t('h_break_n', { n: v }) })), onpick: (v) => set('learning.breakEvery', v) }),
        picker({ label: t('h_rate'), value: L.rate, items: [[0.7, 'h_slow'], [0.9, 'h_normal'], [1.1, 'h_fast']].map(([v, k]) => ({ value: v, label: t(k) })), onpick: (v) => { set('learning.rate', v); speak(says, voiceFor(d)); } }),
      ];
    },
    tutor: () => [
      picker({ label: t('t_style', { name: named() }), value: d.tutor.style, cls: 'cards', items: Object.entries(STYLES).map(([value, s]) => ({ value, label: tr(s.about), face: h('strong', {}, tr(s.name)) })), onpick: (v) => set('tutor.style', v) }),
      h('div', { class: 'samples' }, ['right', 'wrong', 'hint'].map((m, i) => h('div', { class: 'sample' }, buddy(d.buddy, ['cheer', 'kind', 'think'][i], 'tiny'), bubble(line(d, m, () => 0))))),
      h('button', { type: 'button', class: 'btn small quiet', onclick: () => { says = line(d, 'hello'); speak(says, voiceFor(d)); const b = root.querySelector('.stage .bubble'); if (b) b.textContent = says; } }, t('s_test', { name: named() })),
      !edition && h('p', { class: 'help' }, t('t_ai')),
    ],
  };
  let openMore = false;

  async function usePicture(file) {
    if (!file) return;
    try {
      const img = await createImageBitmap(file); const k = Math.min(1, 360 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      set('buddy.picture', c.toDataURL('image/webp', 0.82)); // a small copy, which also removes any hidden location data
    } catch { root.querySelector('#picnote').textContent = t('b_pic_bad'); }
  }

  function draw(toTop) {
    applyLook(d); document.title = `${t('s_title')} – ${t('app')}`;
    const key = PARTS[part]; const last = part === PARTS.length - 1;
    // Keep the keyboard focus on the button that was just pressed, even though the page is redrawn.
    const all = () => [...root.querySelectorAll('.panel button, .panel select, .panel input')]; const at = all().indexOf(document.activeElement);
    root.replaceChildren(
      h('div', { class: 'studio-head' }, h('h1', { tabindex: '-1' }, isNew ? t('s_title') : t('s_edit')), h('button', { type: 'button', class: 'btn small quiet', onclick: () => { setLang(learner.language); go(isNew ? '' : 'home'); } }, t('cancel'))),
      h('nav', { class: 'parts', 'aria-label': t('s_title') }, PARTS.map((p, i) => h('button', { type: 'button', 'aria-current': i === part ? 'step' : null, onclick: () => { part = i; draw(true); } }, t('s_' + p)))),
      h('div', { class: 'studio-body' }, preview(), h('section', { class: 'panel', 'aria-label': t('s_' + key) }, BODY[key](),
        h('div', { class: 'row end' }, part > 0 && h('button', { type: 'button', class: 'btn quiet', onclick: () => { part--; draw(true); } }, t('back')), !last && h('button', { type: 'button', class: 'btn' + (isNew ? '' : ' quiet'), onclick: () => { part++; draw(true); } }, t('next')), (last || !isNew) && h('button', { type: 'button', class: 'btn go', onclick: finish }, isNew ? t('s_done') : t('s_keep'))))));
    if (toTop) root.querySelector('.parts [aria-current]')?.focus(); else if (at >= 0) all()[at]?.focus({ preventScroll: true });
    if (toTop) scrollTo({ top: 0 });
  }
  loadPacks(d).catch(() => {}).then(() => draw());
  draw();
  return root;
}
