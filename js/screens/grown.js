// The page for parents, carers and teachers, behind a small sum.
import { h, int, dayKey } from '../util.js';
import { t, tr, lang } from '../i18n.js';
import { topicsFor, packsOf, classOf, programmeOf, loadPacks } from '../school.js';
import { stage } from '../learn.js';
import { checkPack, packPrompt } from '../packs.js';
import { INTERESTS } from '../skills.js';
import { store, cleanLearner, shareable, LEARNER_FORMAT } from '../store.js';
import { listModels, aiBase, allowedUrl } from '../tutor.js';
import { edition } from '../edition.js';
import { picker, toggle, download, dialog, topicName } from '../ui.js';

const GUIDE = 'https://github.com/gomadanyvickdistelpika/tailor-made-tutor/blob/main/docs/AI-HELPER.md';
const TABS = edition ? ['progress', 'time', 'share', 'safe'] : ['progress', 'lessons', 'ai', 'time', 'share', 'safe'];

export function grown({ learner: l, go, session }) {
  const root = h('div', { class: 'grown' }); let tab = 'progress';

  function gate() {
    const a = int(Math.random, 6, 9), b = int(Math.random, 6, 9), c = int(Math.random, 3, 9); const input = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off' }); const note = h('p', { class: 'help', 'aria-live': 'polite' });
    root.replaceChildren(h('section', { class: 'card gate' }, h('h1', { tabindex: '-1' }, t('g_gate')), h('form', { onsubmit: (e) => { e.preventDefault(); if (Number(input.value.trim()) === a * b + c) { session.grown = true; draw(); } else { note.textContent = t('g_gate_bad'); input.select(); } } }, h('label', { class: 'label' }, t('g_gate_q', { q: `${a} × ${b} + ${c}` }), input), note, h('div', { class: 'row' }, h('button', { class: 'btn', type: 'submit' }, t('g_go')), h('button', { class: 'btn quiet', type: 'button', onclick: () => go('home') }, t('back'))))));
  }

  const BODY = {
    progress: () => {
      const topics = new Map(topicsFor(l).map((x) => [x.id, x])); const rows = Object.entries(l.progress.skills).filter(([id, s]) => s.n && topics.has(id));
      if (!rows.length) return h('p', {}, t('p_none'));
      return [h('dl', { class: 'facts' }, [[t('p_days'), l.progress.days.length], [t('p_rounds'), l.progress.rounds]].map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b)))),
        h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': t('g_progress') }, h('table', {}, h('thead', {}, h('tr', {}, ['p_topic', 'p_stage', 'p_level', 'p_tried', 'p_own', 'p_help', 'p_back'].map((k) => h('th', { scope: 'col' }, t(k))))),
          h('tbody', {}, rows.sort((a, b) => (a[1].last < b[1].last ? 1 : -1)).map(([id, s]) => { const x = topics.get(id); return h('tr', {}, h('th', { scope: 'row' }, topicName(x)), h('td', {}, t('st_' + stage(s))), h('td', {}, x.pack ? '–' : t('lv' + s.level)), h('td', {}, s.n), h('td', {}, s.first), h('td', {}, s.helped + s.shown), h('td', {}, s.due ? new Date(s.due + 'T12:00').toLocaleDateString(lang()) : '–')); })))),
        h('p', { class: 'help' }, t('p_note')), !edition && h('button', { type: 'button', class: 'btn small quiet', onclick: () => print() }, t('p_print'))];
    },
    lessons: () => {
      const note = h('div', { 'aria-live': 'polite' }); const area = h('textarea', { rows: 5, 'aria-label': t('k_paste'), placeholder: t('k_paste') }); const topic = h('input', { type: 'text', maxlength: 160 }); const built = classOf(l).packs || [];
      const add = (text) => { const { pack, errors } = checkPack(text); if (pack) { let id = pack.id; while (packsOf(l).some((p) => p.id === id)) id += '-2'; l.packs.push({ ...pack, id }); store.put(l); l.progress.plan = null; draw(); } const n = root.querySelector('[data-note]') || note; n.replaceChildren(...[pack && h('p', { class: 'good' }, t('k_ok', { name: pack.name, n: pack.lessons.length })), errors.length > 0 && h('div', { class: 'care' }, pack && h('p', {}, t('k_warn')), h('ul', {}, errors.slice(0, 8).map((e) => h('li', {}, e))))].filter(Boolean)); };
      note.dataset.note = '1';
      return [h('h2', {}, t('k_on')), packsOf(l).length ? h('ul', { class: 'packs' }, packsOf(l).map((p) => h('li', {}, h('div', {}, h('strong', {}, p.name), h('small', {}, t('k_count', { n: p.lessons.length })), p.about && h('p', { class: 'help' }, p.about)), built.includes(p.id) ? h('small', {}, t('k_builtin')) : h('button', { type: 'button', class: 'btn small quiet', onclick: () => { l.packs = l.packs.filter((x) => x.id !== p.id); store.put(l); l.progress.plan = null; draw(); } }, t('remove'))))) : h('p', { class: 'help' }, t('k_none')),
        h('h2', {}, t('k_add')), area, h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small', onclick: () => add(area.value) }, t('k_use')), h('label', { class: 'btn small quiet file' }, t('k_file'), h('input', { type: 'file', accept: '.json,application/json,text/plain', onchange: async (e) => { const f = e.target.files[0]; if (f && f.size < 3e6) add(await f.text()); } }))), note,
        h('h2', {}, t('k_ai')), h('p', { class: 'help' }, t('k_ai_help')), h('label', { class: 'label' }, t('k_topic'), topic),
        h('button', { type: 'button', class: 'btn small', onclick: async (e) => { const b = e.currentTarget; const text = packPrompt({ topic: topic.value.trim(), className: l.school.className || tr(classOf(l).name), language: l.language, interests: l.learning.interests.map((i) => INTERESTS[i].name[l.language]).join(', ') }); try { await navigator.clipboard.writeText(text); b.textContent = t('k_copied'); } catch { area.value = text; area.select(); } } }, t('k_copy'))];
    },
    ai: () => {
      const ai = store.data.ai; const note = h('p', { class: 'help', 'aria-live': 'polite' }); const save = (k, v, again = true) => { ai[k] = v; store.save(); if (again) draw(); };
      const test = async () => {
        if (ai.mode === 'server' && !allowedUrl(aiBase(ai))) { note.textContent = t('a_badurl'); return; }
        note.textContent = t('a_testing') + '…';
        try { session.models = await listModels(ai); if (!session.models.includes(ai.model)) ai.model = session.models[0] || ''; store.save(); draw(); root.querySelector('[data-note]').textContent = session.models.length ? t('a_ok') : t('a_nomodel'); } catch { note.replaceChildren(t('a_bad') + ' ', h('a', { href: GUIDE }, t('a_guide'))); }
      };
      note.dataset.note = '1';
      return [h('p', {}, t('a_intro')), picker({ label: t('g_ai'), value: ai.mode, cls: 'cards', items: ['off', 'home', 'server'].map((v) => ({ value: v, label: t(`a_${v}_h`), face: h('strong', {}, t('a_' + v)) })), onpick: (v) => { session.models = null; save('mode', v); } }),
        ai.mode !== 'off' && [ai.mode === 'server' && [h('p', { class: 'care' }, t('a_age')), h('label', { class: 'label' }, t('a_url'), h('input', { type: 'url', value: ai.url, placeholder: 'https://…/v1', onchange: (e) => save('url', e.target.value, false) })), h('label', { class: 'label' }, t('a_key'), h('input', { type: 'password', value: ai.key, autocomplete: 'off', onchange: (e) => save('key', e.target.value.trim(), false) }))],
          h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small', onclick: test }, t('a_test')), h('a', { href: GUIDE }, t('a_guide'))), note,
          h('label', { class: 'label' }, t('a_model'), session.models && session.models.length ? h('select', { value: ai.model, onchange: (e) => save('model', e.target.value, false) }, session.models.map((m) => h('option', { value: m }, m))) : h('input', { type: 'text', value: ai.model, placeholder: 'gemma3:4b', onchange: (e) => save('model', e.target.value.trim(), false) })),
          h('p', { class: 'help' }, t('a_sent')), toggle(t('a_agree'), ai.agreed, (v) => save('agreed', v))]];
    },
    time: () => {
      const today = dayKey(); const same = l.time.day === today; const set = (o) => { l.time = { ...l.time, ...o }; store.put(l); draw(); };
      return [picker({ label: t('m_limit'), help: t('m_note'), value: l.time.limit, items: [0, 10, 15, 20, 30, 45, 60].map((v) => ({ value: v, label: v ? String(v) : t('m_none') })), onpick: (v) => set({ limit: v }) }), h('p', {}, t('m_used', { n: Math.round((same ? l.time.used : 0) / 60) })), l.time.limit > 0 && h('button', { type: 'button', class: 'btn small quiet', onclick: () => set(same ? { extra: l.time.extra + 10 } : { day: today, used: 0, extra: 10 }) }, t('m_more'))];
    },
    share: () => {
      const note = h('p', { class: 'help', 'aria-live': 'polite' }); const file = (kind) => `${kind}-${(l.buddy.name || 'buddy').normalize('NFD').replace(/[^\w]+/g, '').toLowerCase()}.json`;
      return [!edition && [h('h2', {}, t('x_share')), h('p', { class: 'help' }, t('x_share_h')), toggle(t('x_name'), !!session.withName, (v) => { session.withName = v; }), h('button', { type: 'button', class: 'btn small', onclick: () => download(file('design'), shareable(l, { withName: session.withName })) }, t('x_dl')),
        h('h2', {}, t('x_backup')), h('p', { class: 'help' }, t('x_backup_h')), h('button', { type: 'button', class: 'btn small', onclick: () => download(file('backup'), { format: LEARNER_FORMAT, ...l }) }, t('x_bdl')),
        h('h2', {}, t('x_open')), h('p', { class: 'help' }, t('x_open_h')), h('label', { class: 'btn small quiet file' }, t('k_file'), h('input', { type: 'file', accept: '.json,application/json', onchange: async (e) => { try { const raw = JSON.parse(await e.target.files[0].text()); if (raw.format !== LEARNER_FORMAT) throw 0; const n = cleanLearner({ ...raw, id: '' }); store.put(n); note.textContent = t('x_ok', { name: n.name || n.buddy.name }); } catch { note.textContent = t('x_bad'); } } })), note],
        h('h2', {}, t('x_del')), h('button', { type: 'button', class: 'btn small danger', onclick: () => dialog(t('x_del'), h('p', {}, t('x_del_q', { name: l.name || l.buddy.name })), (close) => [h('button', { type: 'button', class: 'btn quiet', onclick: close }, t('cancel')), h('button', { type: 'button', class: 'btn danger', onclick: () => { close(); store.remove(l.id); go(''); } }, t('x_del_yes'))]) }, t('x_del'))];
    },
    safe: () => { const x = programmeOf(l).helpline; return [h('h2', {}, t('f_help')), h('p', {}, x ? h('b', {}, `${x.name}: ${x.number}`) : t('f_none')), h('h2', {}, t('f_data')), h('p', {}, t('f_data_h')), h('h2', {}, t('f_limits')), h('p', {}, t('f_limits_h'))]; },
  };
  function draw() {
    root.replaceChildren(h('div', { class: 'studio-head' }, h('h1', { tabindex: '-1' }, t('grownups'), h('small', {}, ' ' + (l.name || l.buddy.name))), h('button', { type: 'button', class: 'btn small quiet', onclick: () => go('home') }, t('back'))),
      h('nav', { class: 'parts', 'aria-label': t('grownups') }, TABS.map((k) => h('button', { type: 'button', 'aria-current': k === tab ? 'page' : null, onclick: () => { tab = k; draw(); root.querySelector('.parts [aria-current]').focus(); } }, t('g_' + k)))), h('section', { class: 'panel' }, BODY[tab]()));
  }
  loadPacks(l).catch(() => {}).then(() => (session.grown ? draw() : gate()));
  return root;
}
