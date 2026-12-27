// Countries, classes and lesson packs. All of it is plain JSON in /data, so a new country is one new file.
import { SKILLS, SUBJECTS } from './skills.js';
import { checkPack, lessonKey } from './packs.js';
import { edition, editionId } from './edition.js';

const cache = { programmes: [], bands: {}, examples: [], packs: new Map() };
export const school = cache;
const get = async (path) => { const r = await fetch(path); if (!r.ok) throw new Error(path + ' ' + r.status); return r.json(); };

export async function loadSchool() {
  const [pi, bands, li] = await Promise.all([edition ? [edition.programme] : get('data/programmes/index.json'), get('data/bands.json'), edition ? [editionId] : get('data/learners/index.json')]);
  const [programmes, examples] = await Promise.all([Promise.all(pi.map((id) => get(`data/programmes/${id}.json`))), Promise.all(li.map((id) => get(`data/learners/${id}.json`)))]);
  Object.assign(cache, { programmes, bands, examples });
}
export const programmeOf = (l) => cache.programmes.find((p) => p.id === l.school.programme) || cache.programmes.at(-1);
export function classOf(l) { const p = programmeOf(l); return p.classes.find((c) => c.id === l.school.classId) || p.classes[Math.min(3, p.classes.length - 1)]; }

/** Built-in packs for this class, plus the ones a grown-up added. */
export async function loadPacks(l) {
  for (const id of classOf(l).packs || []) if (!cache.packs.has(id)) { const { pack } = checkPack(await get(`data/packs/${id}.json`)); if (pack) cache.packs.set(id, pack); }
  return packsOf(l);
}
export function packsOf(l) { return [...(classOf(l).packs || []).map((id) => cache.packs.get(id)).filter(Boolean), ...l.packs]; }

export function bandFor(age, bands = cache.bands) { const ages = Object.keys(bands).map(Number); return bands[Math.min(Math.max(...ages), Math.max(Math.min(...ages), age))] || {}; }

/** Starting levels for a class: its own "skills" list if the country file has one, or the usual ones for its age. */
export const levelsOf = (cls, bands = cache.bands) => cls.skills || bandFor(cls.age, bands);

/** The topics for this learner: [{id, subject, level, name}], newest school topics first, subjects taking turns. */
export function topicsFor(l, { bands = cache.bands, cls = classOf(l), packs = packsOf(l) } = {}) {
  const levels = l.school.skills ? Object.fromEntries(Object.entries(l.school.skills).filter(([, v]) => v > 0)) : levelsOf(cls, bands);
  const groups = new Map(); const push = (key, item) => { if (!groups.has(key)) groups.set(key, []); groups.get(key).push(item); };
  Object.entries(levels).filter(([id]) => SKILLS[id] && SKILLS[id].langs.includes(l.language)).sort((a, b) => a[1] - b[1])
    .forEach(([id, level]) => push(SKILLS[id].subject, { id, subject: SKILLS[id].subject, level, name: SKILLS[id].name }));
  packs.forEach((p) => p.lessons.forEach((x) => push('p:' + p.id + ':' + x.subject, { id: lessonKey(p, x), subject: 'p:' + p.id + ':' + x.subject, level: 1, name: x.title, pack: p, lesson: x })));
  const out = []; const lists = [...groups.values()];
  for (let i = 0; lists.some((g) => i < g.length); i++) for (const g of lists) if (i < g.length) out.push(g[i]);
  return out;
}
/** Subjects shown on the home page and in the "practise more of" list. */
export function subjectsFor(topics) {
  const out = new Map();
  for (const x of topics) {
    if (!out.has(x.subject)) { const s = x.pack ? x.pack.subjects.find((y) => y.id === x.lesson.subject) : SUBJECTS[x.subject]; out.set(x.subject, { id: x.subject, name: x.pack ? s.name : s, icon: s.icon, pack: !!x.pack, topics: [] }); }
    out.get(x.subject).topics.push(x);
  }
  return [...out.values()];
}
