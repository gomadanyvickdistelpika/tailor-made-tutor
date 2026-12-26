// The tutor's voice, and the optional AI helper.
//
// The tutor works fully without AI: hints, worked steps and kind replies are built in.
// A grown-up can switch on an AI model for typed questions. The app always does the maths itself and tells the AI the
// right answer, so the AI only has to explain. What the AI writes is checked before the child sees it.
import { keepMarks, pick } from './util.js';

export const STYLES = {
  calm: { name: { en: 'Calm', fr: 'Calme' }, about: { en: 'Quiet, gentle, few words', fr: 'Doux, tranquille, peu de mots' } },
  playful: { name: { en: 'Playful', fr: 'Joueur' }, about: { en: 'Silly and full of energy', fr: 'Drôle et plein d’énergie' } },
  coach: { name: { en: 'Coach', fr: 'Coach' }, about: { en: 'Clear steps, like sports training', fr: 'Étapes claires, comme à l’entraînement' } },
  explorer: { name: { en: 'Explorer', fr: 'Explorateur' }, about: { en: 'Curious, always asking why', fr: 'Curieux, demande toujours pourquoi' } },
};

const LINES = {
  en: {
    calm: { hello: ['Hello {name}. Ready when you are.', 'Hi {name}. We can go slowly today.'], right: ['Yes. That is right.', 'Good. You worked that out.', 'Right. Nice and steady.'], wrong: ['Not yet. Let us look again.', 'That is okay. Try once more.'], hint: ['Here is a small clue.', 'Let us look together.'], shown: ['This one was tricky. Here is how it works.'], done: ['You finished. Well done for staying with it.'] },
    playful: { hello: ['{name}! You are here! I did a little dance.', 'Hey {name}! My brain is hungry. Let us feed it!'], right: ['Boom! Got it!', 'Yes! High five!', 'Ha! Too easy for you!'], wrong: ['Oops, sneaky one! Go again?', 'Nearly! That one tried to trick us.'], hint: ['Psst! Secret clue coming.', 'I found a clue under my foot!'], shown: ['That one was a wiggly one. Look how it works!'], done: ['We did it! Victory wiggle!'] },
    coach: { hello: ['Good to see you, {name}. Short session, full focus.', 'Let us go, {name}. One step at a time.'], right: ['Strong work.', 'That is it. Good method.', 'Right. Keep that rhythm.'], wrong: ['Not this time. Reset and go again.', 'Good attempt. Check your first step.'], hint: ['Break it into steps.', 'Here is your next move.'], shown: ['Hard one. Watch the steps, then we move on.'], done: ['Session complete. You put the work in.'] },
    explorer: { hello: ['{name}, I wonder what we will find out today?', 'Hello {name}! Ready to discover something?'], right: ['You found it! How did you know?', 'Yes! A real discovery.', 'Right! Your clue-hunting worked.'], wrong: ['Interesting! What else could it be?', 'Hmm, not that one. What do you notice?'], hint: ['I spotted a clue. Look here.', 'What happens if we look closer?'], shown: ['A real mystery! Here is the secret.'], done: ['What an adventure. You found out a lot.'] },
  },
  fr: {
    calm: { hello: ['Bonjour {name}. On commence quand tu veux.', 'Bonjour {name}. On peut aller doucement.'], right: ["Oui. C'est juste.", 'Bien. Tu as trouvé.', 'Juste. Tranquillement.'], wrong: ['Pas encore. Regardons bien.', "Ce n'est pas grave. Essaie encore."], hint: ['Voici un petit indice.', 'Regardons ensemble.'], shown: ['Celle-ci était difficile. Voici comment faire.'], done: ["C'est fini. Bravo d'être resté concentré."] },
    playful: { hello: ["{name} ! Te voilà ! J'ai fait une petite danse.", 'Coucou {name} ! Mon cerveau a faim, on le nourrit ?'], right: ['Boum ! Trouvé !', 'Oui ! Tape là !', 'Ha ! Trop facile pour toi !'], wrong: ['Oups, elle est maligne ! On recommence ?', 'Presque ! Elle a voulu nous piéger.'], hint: ['Psst ! Un indice secret.', "J'ai trouvé un indice sous mon pied !"], shown: ['Celle-là gigotait beaucoup. Regarde comment ça marche !'], done: ['On a réussi ! Danse de la victoire !'] },
    coach: { hello: ['Salut {name}. Séance courte, bien concentrée.', 'On y va, {name}. Une étape à la fois.'], right: ['Beau travail.', "C'est ça. Bonne méthode.", 'Juste. Garde ce rythme.'], wrong: ['Pas cette fois. On respire et on recommence.', 'Bon essai. Vérifie ta première étape.'], hint: ['On découpe en étapes.', 'Voici la prochaine étape.'], shown: ['Difficile. Regarde les étapes, puis on avance.'], done: ['Séance terminée. Tu as bien travaillé.'] },
    explorer: { hello: ["{name}, que va-t-on découvrir aujourd'hui ?", 'Bonjour {name} ! On part à la découverte ?'], right: ['Trouvé ! Comment as-tu fait ?', 'Oui ! Une vraie découverte.', 'Juste ! Tu as bien suivi les indices.'], wrong: ["Intéressant ! Qu'est-ce que ça pourrait être d'autre ?", 'Hmm, pas celle-là. Que remarques-tu ?'], hint: ["J'ai repéré un indice. Regarde ici.", 'Et si on regardait de plus près ?'], shown: ['Un vrai mystère ! Voici le secret.'], done: ['Quelle aventure. Tu as découvert plein de choses.'] },
  },
};
export function line(learner, moment, rng = Math.random) {
  const set = (LINES[learner.language] || LINES.en)[learner.tutor.style] || LINES.en.calm;
  const s = pick(rng, set[moment]);
  // No name saved: say "friend" (or "toi" in French) instead.
  const out = s.replace('{name}', learner.name || (learner.language === 'fr' ? 'toi' : 'friend'));
  return keepMarks(out[0].toUpperCase() + out.slice(1));
}

/* ---------- safety ---------- */
const WORRY = /\b(kill (myself|me)|hurt(s|ing)? (me|myself)|want to die|suicid\w*|self.?harm|hits? me|beats? me|touch(es|ed|ing)? me|abus\w*|scared (of|at) home|run away from home|me (tuer|suicider)|envie de mourir|me fai(t|s|re) (du )?mal|me frapp\w*|me touch\w*|me bat\b|peur (à|a) la maison|fuguer)/i;
const PRIVATE = /([\w.+-]+@[\w-]+\.\w+)|(\+?\d[\d\s().-]{7,}\d)|\b(my (address|password|phone) is|i live at|mon (adresse|mot de passe|num[ée]ro) (est|c'est)|j'habite au)\b/i;
export function checkChildText(s) {
  if (WORRY.test(s)) return 'worry';
  if (PRIVATE.test(s)) return 'private';
  return 'ok';
}

const BAD_OUT = /(https?:|www\.|\S+@\S+\.\w+|\b(kill|suicid\w*|sex\w*|porn\w*|drugs?|cocaine|weapon|gun|alcohol|vodka|stupid|idiot|dumb|shut up|tuer|drogue|arme|alcool|idiote?|b[êe]te|tais-toi)\b|\b(your (address|phone|school|full name|password)|ton (adresse|num[ée]ro|école|nom de famille|mot de passe)|(keep|garde) (this|it|ça) (a )?secret|meet me|don't tell|ne le dis pas)\b)/i;
const EN1 = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const EN10 = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const FR1 = 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf'.split(' ');
const FR10 = '- - vingt trente quarante cinquante soixante soixante quatre-vingt quatre-vingt'.split(' ');
const enWords = (n) => n < 20 ? EN1[n] : n < 100 ? EN10[Math.floor(n / 10)] + (n % 10 ? '-' + EN1[n % 10] : '') : `${EN1[Math.floor(n / 100)]} hundred${n % 100 ? ' and ' + enWords(n % 100) : ''}`;
const frWords = (n) => {
  if (n < 20) return FR1[n];
  if (n >= 100) return `${n < 200 ? '' : FR1[Math.floor(n / 100)] + ' '}cent${n % 100 ? ' ' + frWords(n % 100) : n > 100 ? 's' : ''}`;
  const tens = Math.floor(n / 10), rest = tens === 7 || tens === 9 ? n % 10 + 10 : n % 10;
  if (n === 80) return 'quatre-vingts';
  return FR10[tens] + (rest ? ((rest === 1 || rest === 11) && tens < 8 ? ' et ' : '-') + FR1[rest] : '');
};
/** A whole number from 1 to 999 in English and French words. */
export const numberWords = (n) => [enWords(n), frWords(n)];

/**
 * Decide if an AI reply may be shown. Returns the cleaned text, or null to use the built-in help instead.
 * If the child has not answered yet, a reply that gives the answer away is refused.
 */
export function checkReply(reply, { answer, title = '', finished = false } = {}) {
  if (typeof reply !== 'string') return null;
  let s = reply.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/[*_`#>]+/g, '').replace(/\n{2,}/g, '\n').trim();
  if (!s || BAD_OUT.test(s)) return null;
  if (s.length > 700) { s = s.slice(0, 700); const cut = Math.max(s.lastIndexOf('. '), s.lastIndexOf('! '), s.lastIndexOf('? ')); if (cut < 80) return null; s = s.slice(0, cut + 1); }
  if (!finished && answer != null && String(answer).trim()) {
    const plain = String(answer).trim(); const n = Number(plain.replace(/[\s,\u202f\u00a0]/g, ''));
    // Models also write answers as words ("fifty-six"), so look for those too.
    const bare = (plain.match(/^[−-]?\d[\d\u202f]*(?:[.,]\d+)?(?=\s*[^\d\s]*$)/) || [])[0];
    const forms = [plain, ...(bare && bare !== plain && !/^[01]$/.test(bare) ? [bare] : []), ...(Number.isInteger(n) && n > 1 && n < 1000 ? [...numberWords(n), String(n)] : [])];
    const esc = forms.map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[- ]/g, '[-\\s\\u2010-\\u2015]+')).join('|');
    const re = new RegExp(`(^|[^\\p{L}\\p{N}])(${esc})(?![\\p{L}\\p{N}]|[.,]\\d)`, 'iu');
    if (re.test(s) && !re.test(title)) return null;
  }
  return s;
}

export function systemPrompt(learner, q, className, finished) {
  const lang = (q.helpLang || q.lang) === 'fr' ? 'French' : 'English'; const o = q.options[q.answer]; const right = o.text || o.say;
  return [
    `You are ${learner.buddy.name || 'Buddy'}, a kind study buddy for a child. Class or age: ${className}. Style: ${STYLES[learner.tutor.style].about.en}. The child likes: ${learner.learning.interests.join(', ') || 'many things'}.`,
    `Always reply in simple ${lang}. ${learner.tutor.length === 'short' ? 'Use 1 to 3 short sentences.' : 'Use at most 5 short sentences.'} No lists, no links, no symbols for formatting.`,
    `The question on screen: "${q.title}"${q.visual && q.visual.text ? ` Sentence: "${q.visual.text}"` : ''}${q.passage ? ` The child is reading this text: "${q.passage.slice(0, 1500)}"` : ''}. Choices: ${q.options.map((x) => x.text || x.say).join(' | ')}. Right answer (already checked, never doubt it): "${right}". Why: ${q.solution}`,
    // Small models invent wrong methods when left alone, so they only reword clues the app knows are right.
    `Correct clues, in order: ${(q.hints || []).map((x, i) => `(${i + 1}) ${x}`).join(' ')} Base your help only on these clues, in other words. Never invent another method, and never do a sum that is not in them.`,
    finished ? 'The child has finished this question. You may explain the answer.' : 'The child has not answered yet. Never say the right answer or which choice to pick. Give one small clue or ask one small question that helps them think.',
    'Only talk about this question and school learning. If the child asks about something else, say kindly that you will look at it with a grown-up and come back to the question. Never ask for personal details. Never pretend to be a real person. Never shame the child. If the child seems sad or in danger, tell them to talk to a grown-up they trust.',
  ].join('\n');
}

/* ---------- connection ---------- */
/** 'home' uses the small server in serve.py, which passes questions to Ollama on the same computer. */
export function aiBase(ai) {
  if (ai.mode === 'home') return new URL('ai/v1', document.baseURI).href;
  return ai.url.trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
}
export function allowedUrl(url) {
  try { const u = new URL(url); return !u.username && !u.password && (u.protocol === 'https:' || (u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname))); } catch { return false; }
}
async function call(ai, path, body, ms, f) {
  const base = aiBase(ai);
  if (ai.mode === 'server' && !allowedUrl(base)) throw new Error('url');
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await f(base + path, { method: body ? 'POST' : 'GET', signal: ctrl.signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(ai.mode === 'server' && ai.key ? { Authorization: 'Bearer ' + ai.key } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (!r.ok) throw new Error('status ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}
// Models with their safety training taken out are never offered to a child.
const UNSAFE_MODEL = /ablit|uncensor|unfilter|nsfw|dolphin|heretic|erotic|jailbr/i;
export async function listModels(ai, f = fetch) {
  const j = await call(ai, '/models', null, 8000, f);
  return (j.data || []).map((m) => m.id).filter((x) => typeof x === 'string' && !UNSAFE_MODEL.test(x)).slice(0, 60);
}
/** Ask the AI. 'reasoning_effort: none' stops thinking models in Ollama from making a child wait. Sends the question, the class and the child's words. Never the child's name, picture or progress. */
export async function askAI(ai, learner, q, className, history, finished, f = fetch) {
  const messages = [{ role: 'system', content: systemPrompt(learner, q, className, finished) }, ...history.slice(-6)];
  const j = await call(ai, '/chat/completions', { model: ai.model, messages, temperature: 0.4, max_tokens: 400, stream: false, ...(ai.mode === 'home' ? { reasoning_effort: 'none' } : {}) }, 60000, f);
  const o = q.options[q.answer];
  return checkReply(j.choices?.[0]?.message?.content, { answer: o.text || o.say, title: q.title + ' ' + (q.visual?.text || ''), finished });
}
