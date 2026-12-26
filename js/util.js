// Small helpers shared by every file. No libraries needed.

/** Repeatable random numbers, so the same seed always gives the same questions (used by the tests). */
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export const pick = (rng, list) => list[Math.floor(rng() * list.length)];
export function shuffle(rng, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n, 12));
}

/** Formulas: "e^(2x)" in a lesson is shown with a real raised "2x". One level of brackets inside is fine. */
const POWER = /\^\(((?:[^()]|\([^()]*\))*)\)/g;
const power = (s) => s.split(POWER).map((x, i) => { if (i % 2 === 0) return x; const el = document.createElement('sup'); el.textContent = x; return el; });

/** Build a page element. Text is always added as text, never as HTML, so names and lesson packs cannot inject code. */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'svg') el.innerHTML = v; // only ever our own drawings, see buddy.js and worlds.js
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k === 'value') el.value = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  add(el, children);
  if (tag === 'select' && props && props.value != null) el.value = props.value;
  return el;
}
/** French puts a space before ? ! : ; and a sum has one before its ?. This stops the mark from dropping alone onto a new line. */
export const keepMarks = (s) => s.replace(/ (?=[?!:;»])/g, '\u00a0').replace(/« /g, '«\u00a0');
function add(el, kids) {
  for (const c of kids) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) add(el, c);
    else if (c instanceof Node) el.append(c);
    else el.append(...power(keepMarks(String(c))));
  }
}

/* ---------- colours ---------- */
export const isHex = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (parts) => '#' + parts.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
/** Mix colour a towards colour b. t = 0 keeps a, t = 1 gives b. */
export function mix(a, b, t) {
  const x = rgb(a), y = rgb(b);
  return hex(x.map((v, i) => v + (y[i] - v) * t));
}
function luminance(c) {
  const [r, g, b] = rgb(c).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** WCAG contrast ratio, 1 to 21. Normal text needs 4.5 or more. */
export function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
/** Dark or light text, whichever is easier to read on this colour. */
export const inkOn = (bg) => (contrast(bg, '#ffffff') >= contrast(bg, '#000000') ? '#ffffff' : '#000000');
