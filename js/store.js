// Everything is saved in this browser only. There is no account and no server.
import { isHex } from './util.js';
import { WORLDS } from './worlds.js';
import { KINDS, EXTRAS, HAIR, SKINS, HAIR_COLOURS } from './buddy.js';
import { INTERESTS, SKILLS } from './skills.js';
import { checkPack } from './packs.js';

const KEY = 'tailor-made-tutor';
export const LEARNER_FORMAT = 'tailor-made-tutor/learner@1';
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const text = (v, max, d = '') => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max) || d : d);
const bool = (v, d) => (typeof v === 'boolean' ? v : d);
const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const has = (table, key) => typeof key === 'string' && Object.hasOwn(table, key);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

/** Make any saved or shared learner safe and complete. Unknown or broken values fall back to defaults. */
export function cleanLearner(raw) {
  const r = obj(raw), look = obj(r.look), b = obj(r.buddy), s = obj(r.school), l = obj(r.learning), t = obj(r.tutor), g = obj(r.progress), time = obj(r.time);
  const skills = s.skills && typeof s.skills === 'object' ? Object.fromEntries(Object.entries(s.skills).filter(([k, v]) => has(SKILLS, k) && (v === 0 || v === 1 || v === 2 || v === 3))) : null;
  const state = {};
  for (const [k, v] of Object.entries(obj(g.skills))) {
    if (!/^[\w:/-]{1,160}$/.test(k) || !v || typeof v !== 'object') continue;
    const n = (x) => num(x, 0, 1e6, 0); const day = (x) => (/^\d{4}-\d\d-\d\d$/.test(x) ? x : '');
    state[k] = { level: Math.round(num(v.level, 1, 3, 1)), p: num(v.p, 0, 1, 0.3), n: n(v.n), here: n(v.here), first: n(v.first), helped: n(v.helped), shown: n(v.shown), gap: Math.round(num(v.gap, 0, 5, 0)), last: day(v.last), due: day(v.due) };
  }
  const pl = obj(g.plan); const stop = (p) => (p && typeof p.id === 'string' && /^(warmup|new|due|help|practice|again)$/.test(p.why) ? { id: p.id.slice(0, 160), why: p.why } : null);
  return {
    id: text(r.id, 40) || 'me-' + Math.random().toString(36).slice(2, 9),
    name: text(r.name, 24),
    language: oneOf(r.language, ['en', 'fr'], 'en'),
    look: { world: has(WORLDS, look.world) ? look.world : 'sea', primary: isHex(look.primary) ? look.primary : null, accent: isHex(look.accent) ? look.accent : null, corners: oneOf(look.corners, ['bubbly', 'round', 'square'], 'round'), font: oneOf(look.font, ['round', 'clear', 'hand', 'book'], 'round') },
    buddy: { name: text(b.name, 20), kind: has(KINDS, b.kind) ? b.kind : 'cat', main: isHex(b.main) ? b.main : '#e8743b', accent: isHex(b.accent) ? b.accent : '#2f8f9d', extra: has(EXTRAS, b.extra) ? b.extra : 'none', skin: oneOf(b.skin, SKINS, SKINS[2]), hair: has(HAIR, b.hair) ? b.hair : 'short', hairColour: oneOf(b.hairColour, HAIR_COLOURS, HAIR_COLOURS[0]),
      picture: typeof b.picture === 'string' && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(b.picture) && b.picture.length < 400000 ? b.picture : null },
    school: { programme: text(s.programme, 40, 'anywhere'), classId: text(s.classId, 40), className: text(s.className, 40), focus: (Array.isArray(s.focus) ? s.focus : []).filter((x) => typeof x === 'string').slice(0, 12), skills },
    learning: { interests: (Array.isArray(l.interests) ? l.interests : []).filter((i) => has(INTERESTS, i)).slice(0, 10), questions: oneOf(l.questions, [3, 5, 8, 10], 5), choices: oneOf(l.choices, [2, 3, 4], 4), answer: oneOf(l.answer, ['tap', 'type'], 'tap'), readAloud: bool(l.readAloud, false), bigText: bool(l.bigText, false), calm: bool(l.calm, false), showFirst: bool(l.showFirst, false), oneAtATime: bool(l.oneAtATime, false), fullDay: bool(l.fullDay, false), breakEvery: oneOf(l.breakEvery, [0, 1, 2, 3], 2), rate: num(l.rate, 0.5, 1.3, 0.9) },
    tutor: { style: oneOf(t.style, ['calm', 'playful', 'coach', 'explorer'], 'calm'), length: oneOf(t.length, ['short', 'normal'], 'short') },
    packs: (Array.isArray(r.packs) ? r.packs : []).map((p) => checkPack(p).pack).filter(Boolean).slice(0, 20),
    time: { limit: oneOf(time.limit, [0, 10, 15, 20, 30, 45, 60], 0), day: text(time.day, 10), used: num(time.used, 0, 86400, 0), extra: num(time.extra, 0, 600, 0) },
    progress: { plan: /^\d{4}-\d\d-\d\d$/.test(pl.day) && stop(pl.main) ? { day: pl.day, warmup: stop(pl.warmup), main: stop(pl.main), extra: stop(pl.extra), read: stop(pl.read), rest: bool(pl.rest, false), game: bool(pl.game, false) } : null, skills: state, rounds: num(g.rounds, 0, 1e6, 0), treasures: (Array.isArray(g.treasures) ? g.treasures : []).filter((x) => Number.isInteger(x) && x >= 0 && x < 12).slice(-600), days: (Array.isArray(g.days) ? g.days : []).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).slice(-400) },
  };
}

/** What gets shared: the design only. No progress, no picture, and the child's name only if you ask for it. */
export function shareable(learner, { withName = false } = {}) {
  const { language, look, school, learning, tutor, packs } = learner; const { picture, ...buddy } = learner.buddy;
  return { format: LEARNER_FORMAT, id: 'shared', name: withName ? learner.name : '', language, look, buddy, school, learning, tutor, ...(packs.length ? { packs } : {}) };
}

export function emptyData() { return { learners: [], active: null, uiLang: null, ai: { mode: 'off', url: '', model: '', key: '', agreed: false } }; }
export function cleanData(raw) {
  const r = obj(raw), ai = obj(r.ai); const learners = (Array.isArray(r.learners) ? r.learners : []).slice(0, 30).map(cleanLearner);
  return { learners, active: learners.some((l) => l.id === r.active) ? r.active : null, uiLang: oneOf(r.uiLang, ['en', 'fr'], null), ai: { mode: oneOf(ai.mode, ['off', 'home', 'server'], 'off'), url: typeof ai.url === 'string' ? ai.url.slice(0, 300) : '', model: typeof ai.model === 'string' ? ai.model.slice(0, 120) : '', key: typeof ai.key === 'string' ? ai.key.slice(0, 400) : '', agreed: bool(ai.agreed, false) } };
}

export const store = {
  data: emptyData(), saved: true,
  load() { try { this.data = cleanData(JSON.parse(localStorage.getItem(KEY))); } catch { this.data = emptyData(); } return this.data; },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); this.saved = true; } catch { this.saved = false; } return this.saved; },
  get learner() { return this.data.learners.find((l) => l.id === this.data.active) || null; },
  put(learner) { const i = this.data.learners.findIndex((l) => l.id === learner.id); if (i < 0) this.data.learners.push(learner); else this.data.learners[i] = learner; return this.save(); },
  remove(id) { this.data.learners = this.data.learners.filter((l) => l.id !== id); if (this.data.active === id) this.data.active = null; this.save(); },
};
