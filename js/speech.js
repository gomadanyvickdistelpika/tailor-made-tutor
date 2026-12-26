// Read aloud, using the voices already on the phone or computer.
const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
export const canSpeak = !!synth;
export function speak(text, { lang = 'en-GB', rate = 0.9 } = {}) {
  if (!synth || !text) return;
  synth.cancel();
  const clean = String(text).replace(/\p{Extended_Pictographic}/gu, '').replace(/___/g, lang.startsWith('fr') ? ' trou ' : ' blank ').replace(/=\s*\?/g, '=').replace(/\^\(/g, lang.startsWith('fr') ? ' puissance (' : ' to the power (').replace(/√/g, lang.startsWith('fr') ? ' racine de ' : ' square root of ');
  const u = new SpeechSynthesisUtterance(clean); u.lang = lang; u.rate = rate;
  const voices = synth.getVoices(); const v = voices.find((x) => x.lang.replace('_', '-') === lang) || voices.find((x) => x.lang.slice(0, 2) === lang.slice(0, 2));
  if (v) u.voice = v;
  synth.speak(u);
}
export const hush = () => synth && synth.cancel();
