// Pieces of the page used by several screens.
import { h, isHex } from './util.js';
import { t, tr, lang } from './i18n.js';
import { buddySVG } from './buddy.js';
import { palette, sceneSVG } from './worlds.js';
import { speak, canSpeak } from './speech.js';
import { programmeOf } from './school.js';
import { phone } from './edition.js';

/** Dress the whole page in the learner's look. */
export function applyLook(l) {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(palette(l.look))) root.style.setProperty('--' + k, v);
  root.dataset.corners = l.look.corners; root.dataset.font = l.look.font; root.dataset.world = l.look.world;
  root.dataset.big = l.learning.bigText ? 'yes' : 'no'; root.dataset.calm = l.learning.calm ? 'yes' : 'no';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', palette(l.look).bg);
  if (phone) phone.look(palette(l.look).bg);
}
export function buddy(b, mood = 'happy', cls = '') {
  if (b.picture) return h('span', { class: `buddy-pic buddy-${mood} ${cls}` }, h('img', { src: b.picture, alt: '' }));
  return h('span', { class: 'buddy-box ' + cls, svg: buddySVG(b, mood) });
}
export const scene = (id, cls = '') => h('div', { class: 'scene ' + cls, svg: sceneSVG(id) });
export const bubble = (text, props = {}) => h('div', { class: 'bubble', ...props }, text);

export function voiceFor(l, qLang = l.language) {
  const v = programmeOf(l).voice; return { lang: v.slice(0, 2) === qLang ? v : { en: 'en-GB', fr: 'fr-FR' }[qLang], rate: l.learning.rate };
}
export function sayButton(l, text, qLang) {
  if (!canSpeak) return null;
  return h('button', { class: 'say', type: 'button', 'aria-label': t('listen'), title: t('listen'), onclick: () => speak(text, voiceFor(l, qLang)) }, speaker());
}
const speaker = () => h('span', { class: 'ico', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.500q3 3.500 0 7M18.500 6q5 6 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' });

/** A row of choices where one (or several) can be on. items: [{value, label, face?}] */
export function picker({ label, help, items, value, many = false, onpick, cls = '' }) {
  const isOn = (v) => (many ? value.includes(v) : value === v);
  const id = 'p' + Math.random().toString(36).slice(2, 8);
  return h('div', { class: 'field' }, h('div', { class: 'label', id }, label), help && h('p', { class: 'help' }, help),
    h('div', { class: 'picks ' + cls, role: 'group', 'aria-labelledby': id }, items.map((it) => h('button', { type: 'button', class: 'pick' + (it.face ? ' faced' : ''), 'aria-pressed': String(isOn(it.value)), onclick: () => onpick(many ? (isOn(it.value) ? value.filter((v) => v !== it.value) : [...value, it.value]) : it.value) }, it.face, h('span', {}, it.label)))));
}
export function swatches({ label, colours, value, onpick, free = true }) {
  const id = 'c' + Math.random().toString(36).slice(2, 8);
  return h('div', { class: 'field' }, h('div', { class: 'label', id }, label), h('div', { class: 'swatches', role: 'group', 'aria-labelledby': id }, colours.map((c) => h('button', { type: 'button', class: 'swatch', style: { background: c }, 'aria-label': c, 'aria-pressed': String(value === c), onclick: () => onpick(c) })),
    free && h('label', { class: 'swatch any', title: '+' }, h('span', { class: 'sr' }, label), h('input', { type: 'color', value: isHex(value) ? value : '#888888', onchange: (e) => onpick(e.target.value) }))));
}
export function toggle(label, value, onpick) {
  const box = h('input', { type: 'checkbox', onchange: (e) => onpick(e.target.checked) }); box.checked = value;
  return h('label', { class: 'toggle' }, box, h('span', { class: 'track', 'aria-hidden': 'true' }), h('span', {}, label));
}
export function download(name, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export function dialog(title, body, actions) {
  const d = h('dialog', { 'aria-label': title, onclose: () => d.remove() }, h('h2', {}, title), body, h('div', { class: 'row' }, actions(() => d.close())));
  document.body.append(d); d.showModal(); return d;
}
export const topicName = (x) => (x.pack ? x.name : x.name[lang()] || x.name.en);
export const subjectName = (s) => (typeof s.name === 'string' ? s.name : tr(s.name));

/* ---------- pictures inside questions ---------- */
const SHAPES = {
  circle: '<circle cx="50" cy="50" r="42"/>', square: '<rect x="12" y="12" width="76" height="76" rx="4"/>', triangle: '<path d="M50 10 92 86H8z"/>', star: '<path d="M50 6l13 28 31 4-23 21 6 31-27-15-27 15 6-31L6 38l31-4z"/>',
  rectangle: '<rect x="4" y="25" width="92" height="50" rx="4"/>', heart: '<path d="M50 90Q4 56 8 32 14 10 34 12q12 2 16 14 4-12 16-14 20-2 26 20 4 24-42 58z"/>', diamond: '<path d="M50 6 88 50 50 94 12 50z"/>', oval: '<ellipse cx="50" cy="50" rx="46" ry="30"/>',
};
export const shapeSVG = (s) => `<svg viewBox="0 0 100 100" class="shape" aria-hidden="true"><g fill="${isHex(s.hex) ? s.hex : '#888888'}">${SHAPES[s.shape] || SHAPES.circle}</g></svg>`;
export const optionFace = (o) => (o.shape ? h('span', { svg: shapeSVG(o), role: 'img', 'aria-label': o.say }) : o.emoji ? h('span', { class: 'emo', role: 'img', 'aria-label': o.say }, o.emoji) : h('span', {}, o.text));

const emo = (e, n, cls = '') => h('span', { class: 'group ' + cls, 'aria-hidden': 'true' }, Array.from({ length: n }, () => h('span', {}, e)));
export function visual(v) {
  if (!v) return null;
  const fig = (label, ...kids) => h('div', { class: 'visual v-' + v.type, role: 'img', 'aria-label': label }, kids);
  switch (v.type) {
    case 'sound': return h('div', { class: 'visual v-sound' }, '“' + v.text + '”');
    case 'emoji': return fig(v.label, h('span', { class: 'huge' }, v.emoji));
    case 'tiles': return h('div', { class: 'visual v-tiles' }, v.items.map((x) => h('span', { class: x === '?' ? 'tile gap' : 'tile' }, x)));
    case 'sentence': return h('p', { class: 'visual v-sentence' }, v.text.split('___')[0], h('span', { class: 'gapline' }, '\u00a0'), v.text.split('___')[1]);
    case 'row': return fig(v.count > 10 ? '' : `${v.count}`, Array.from({ length: Math.ceil(v.count / 5) || 1 }, (_, i) => emo(v.emoji, Math.min(5, v.count - i * 5))));
    case 'sum': return fig(`${v.a} + ${v.b}`, emo(v.emoji, v.a), h('span', { class: 'op' }, '+'), emo(v.emoji, v.b));
    case 'take': return fig(`${v.a} − ${v.b}`, h('span', { class: 'group' }, Array.from({ length: v.a }, (_, i) => h('span', { class: i >= v.a - v.b ? 'gone' : '' }, v.emoji))));
    case 'groups': return fig(`${v.a} × ${v.b}`, Array.from({ length: v.a }, () => emo(v.emoji, v.b, 'ring')));
    case 'pattern': return h('div', { class: 'visual v-pattern' }, v.items.map((x) => optionFace(x)), h('span', { class: 'tile gap' }, '?'));
    case 'clock': { const m = v.m * 6, hr = (v.h % 12) * 30 + v.m / 2; return h('div', { class: 'visual v-clock', svg: `<svg viewBox="0 0 200 200" role="img" aria-label="clock"><circle cx="100" cy="100" r="94" fill="var(--surface)" stroke="var(--ink)" stroke-width="6"/>${Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) * Math.PI) / 6; return `<text x="${100 + 74 * Math.sin(a)}" y="${107 - 74 * Math.cos(a)}" text-anchor="middle" font-size="20" font-weight="700" fill="var(--ink)">${i + 1}</text>`; }).join('')}<path d="M100 104V58" transform="rotate(${hr} 100 100)" stroke="var(--link)" stroke-width="10" stroke-linecap="round"/><path d="M100 106V34" transform="rotate(${m} 100 100)" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="100" r="7" fill="var(--ink)"/></svg>` }); }
    case 'bar': return fig(`${v.on}/${v.parts}`, v.label && h('span', { class: 'barlabel' }, v.label), h('span', { class: 'bar' }, Array.from({ length: v.parts }, (_, i) => h('span', { class: i < v.on ? 'on' : '' }))));
    case 'rect': { const k = 150 / Math.max(v.w, v.h * 1.4), W = v.w * k, H = v.h * k; return h('div', { class: 'visual', svg: `<svg viewBox="-34 -8 ${W + 90} ${H + 44}" width="${W + 90}" role="img" aria-label="${v.w} ${v.unit}, ${v.h} ${v.unit}"><rect width="${W}" height="${H}" fill="var(--soft)" stroke="var(--link)" stroke-width="4"/><text x="${W / 2}" y="${H + 24}" text-anchor="middle" fill="var(--ink)" font-weight="700" font-size="16">${v.w} ${v.unit}</text><text x="${W + 8}" y="${H / 2 + 5}" fill="var(--ink)" font-weight="700" font-size="16">${v.h} ${v.unit}</text></svg>` }); }
    case 'line': { const n = v.to - v.from, W = 320; const x = (k) => 14 + ((k - v.from) / n) * (W - 28); return h('div', { class: 'visual v-line', svg: `<svg viewBox="0 0 ${W} 62" role="img" aria-label="${v.from} … ${v.to}"><path d="M8 24h${W - 16}" stroke="var(--ink)" stroke-width="3"/>${Array.from({ length: n + 1 }, (_, i) => { const k = v.from + i; return `<path d="M${x(k)} ${k === 0 ? 12 : 17}v${k === 0 ? 24 : 14}" stroke="var(--ink)" stroke-width="${k === 0 ? 4 : 2}"/>${n <= 14 || k % 5 === 0 || k === v.at ? `<text x="${x(k)}" y="54" text-anchor="middle" font-size="13" font-weight="${k === 0 ? 800 : 500}" fill="var(--ink)">${k < 0 ? '−' + -k : k}</text>` : ''}`; }).join('')}<circle cx="${x(v.at)}" cy="24" r="8" fill="var(--accent)" stroke="var(--ink)" stroke-width="2"/></svg>` }); }
    case 'chart': { const max = Math.max(...v.values, 1); return h('figure', { class: 'visual v-chart' }, h('figcaption', {}, v.title), v.labels.map((x, i) => h('div', { class: 'chart-row' }, h('span', {}, x), h('span', { class: 'chart-bar', style: { width: (v.values[i] / max) * 60 + '%' } }), h('b', {}, v.values[i])))); }
    case 'venn': return h('figure', { class: 'visual v-venn' }, h('figcaption', {}, v.title), h('dl', {}, [[v.aLabel, v.aOnly], [`${v.aLabel} + ${v.bLabel}`, v.both], [v.bLabel, v.bOnly], ['–', v.neither]].map(([a, b], i) => h('div', { class: 'z' + i }, h('dt', {}, i === 3 ? t('v_neither') : a), h('dd', {}, b)))));
    default: return null;
  }
}
