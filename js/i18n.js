import en from './lang/en.js';
import fr from './lang/fr.js';

export const LANGS = { en: { name: 'English', words: en }, fr: { name: 'Français', words: fr } };
let current = 'en';
export const lang = () => current;
export function setLang(l) { current = LANGS[l] ? l : 'en'; if (typeof document !== 'undefined') document.documentElement.lang = current; }
/** Look up a text. {name} parts are filled from vars. */
export function t(key, vars = {}) {
  const s = LANGS[current].words[key] ?? en[key] ?? key;
  return typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : s;
}
/** Pick the right language out of {en, fr}, or return plain text as it is. */
export const tr = (v) => (v && typeof v === 'object' ? v[current] ?? v.en : v);
