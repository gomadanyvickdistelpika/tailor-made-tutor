// Read aloud, using the voices already on the phone or computer.
import { phone } from './edition.js';
const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
export const canSpeak = !!(synth || phone);
const SHAPES = { '●': ['circle', 'rond'], '■': ['square', 'carré'], '▲': ['triangle', 'triangle'], '★': ['star', 'étoile'] };
/** text: a string, or a list of [string, voice] when one page mixes two languages. */
export function speak(text, voice) {
  if (!canSpeak || !text) return;
  hush();
  for (const [s, v] of Array.isArray(text) ? text : [[text, voice]]) say(s, v);
}
function say(text, { lang = 'en-GB', rate = 0.9 } = {}) {
  const clean = String(text).replace(/[●■▲★]/g, (c) => ` ${SHAPES[c][lang.startsWith('fr') ? 1 : 0]} `).replace(/\p{Extended_Pictographic}/gu, '').replace(/ \| /g, ', ').replace(/___/g, lang.startsWith('fr') ? ' trou ' : ' blank ').replace(/=\s*\?/g, '=').replace(/\^\(/g, lang.startsWith('fr') ? ' puissance (' : ' to the power (').replace(/√/g, lang.startsWith('fr') ? ' racine de ' : ' square root of ');
  if (phone) return phone.say(clean, lang, rate); // web pages inside Android apps have no voice of their own
  const u = new SpeechSynthesisUtterance(clean); u.lang = lang; u.rate = rate;
  const voices = synth.getVoices(); const v = voices.find((x) => x.lang.replace('_', '-') === lang) || voices.find((x) => x.lang.slice(0, 2) === lang.slice(0, 2));
  if (v) u.voice = v;
  synth.speak(u);
}
export const hush = () => (phone ? phone.hush() : synth && synth.cancel());
