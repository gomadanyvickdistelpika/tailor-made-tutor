// Lesson packs: lessons written by people (a parent, a teacher, or this project), stored as simple JSON.
import { makeRng, shuffle } from './util.js';

const str = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const list = (v, max, each) => Array.isArray(v) && v.length > 0 && v.length <= max && v.every((x) => str(x, each));

/** Check a pack before using it. Returns {pack, errors}; errors are in plain words so a parent can fix them. */
export function checkPack(raw) {
  const errors = [];
  let p = raw;
  if (typeof raw === 'string') {
    // Chatbots often wrap JSON in ``` marks or add a sentence around it. Keep only the JSON.
    const a = raw.indexOf('{'), b = raw.lastIndexOf('}');
    try { p = JSON.parse(raw.slice(a, b + 1)); } catch { return { pack: null, errors: ['This is not a complete lesson pack. Copy everything from the first { to the last }.'] }; }
  }
  if (!p || typeof p !== 'object') return { pack: null, errors: ['The pack is empty.'] };
  if (!str(p.name, 120)) errors.push('The pack needs a "name".');
  if (!Array.isArray(p.lessons) || !p.lessons.length) errors.push('The pack needs at least one lesson.');
  else if (p.lessons.length > 200) errors.push('The pack is too big (200 lessons at most).');
  if (errors.length) return { pack: null, errors };

  const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'pack';
  const subjects = new Map((Array.isArray(p.subjects) ? p.subjects : []).filter((s) => s && str(s.id, 60) && str(s.name, 80)).map((s) => [s.id, { id: s.id, name: s.name, icon: str(s.icon, 8) ? s.icon : '📘', ...(['en', 'fr'].includes(s.language) ? { language: s.language } : {}) }]));
  const ids = new Set(); const lessons = [];
  p.lessons.forEach((l, i) => {
    const at = `Lesson ${i + 1}${l && str(l.title, 160) ? ` ("${l.title}")` : ''}`;
    if (!l || !str(l.title, 160)) return errors.push(`${at} needs a "title".`);
    if (!Array.isArray(l.questions) || !l.questions.length) return errors.push(`${at} needs at least one question.`);
    const questions = [];
    l.questions.slice(0, 60).forEach((q, k) => {
      const w = `${at}, question ${k + 1}`;
      if (!q || !str(q.q, 600)) return errors.push(`${w} needs the question text in "q".`);
      if (!list(q.choices, 6, 240) || q.choices.length < 2) return errors.push(`${w} needs 2 to 6 "choices".`);
      if (new Set(q.choices.map((c) => c.trim())).size !== q.choices.length) return errors.push(`${w} has the same choice twice.`);
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) return errors.push(`${w}: "answer" must be the position of the right choice, starting at 0.`);
      questions.push({ q: q.q, choices: q.choices, answer: q.answer, because: str(q.because, 600) ? q.because : '', hint: str(q.hint, 400) ? q.hint : '' });
    });
    if (!questions.length) return;
    let id = slug(l.id || l.title); while (ids.has(id)) id += '-2'; ids.add(id);
    const subject = str(l.subject, 60) ? l.subject : 'general';
    if (!subjects.has(subject)) subjects.set(subject, { id: subject, name: subject === 'general' ? p.name : subject, icon: '📘' });
    const ex = l.example && str(l.example.question, 600) ? { question: l.example.question, steps: list(l.example.steps, 10, 400) ? l.example.steps : [], answer: str(l.example.answer, 400) ? l.example.answer : '' } : null;
    lessons.push({ id, subject, title: l.title, goal: str(l.goal, 300) ? l.goal : '', steps: list(l.steps, 12, 500) ? l.steps : [], passage: str(l.passage, 5000) ? l.passage : '', story: list(l.story, 12, 700) ? l.story : [], safety: str(l.safety, 500) ? l.safety : '',
      example: ex, hint: str(l.hint, 500) ? l.hint : '', anotherWay: str(l.anotherWay, 800) ? l.anotherWay : '', visual: chart(l.visual), questions });
  });
  if (!lessons.length) return { pack: null, errors };
  const games = gameLists(p.games);
  return { pack: { format: 'tailor-made-tutor/pack@1', id: slug(p.id || p.name), name: p.name, language: p.language === 'fr' ? 'fr' : 'en', about: str(p.about, 600) ? p.about : '', author: str(p.author, 120) ? p.author : '', subjects: [...subjects.values()].filter((s) => lessons.some((l) => l.subject === s.id)), lessons, ...(games ? { games } : {}) }, errors };
}
/** Optional lists for the games. pairs: two things that go together. orders: things already in the right order. */
function gameLists(g) {
  const rows = (v) => (Array.isArray(v) ? v : []).filter((x) => x && str(x.title, 80) && Array.isArray(x.items) && x.items.length >= 3 && x.items.length <= 8).slice(0, 80);
  const different = (xs) => new Set(xs).size === xs.length;
  const pairs = rows(g && g.pairs).filter((x) => x.items.every((y) => list(y, 2, 60) && y.length === 2) && different(x.items.map((y) => y[0])) && different(x.items.map((y) => y[1]))).map((x) => ({ title: x.title, items: x.items }));
  const orders = rows(g && g.orders).filter((x) => list(x.items, 8, 60) && different(x.items)).map((x) => ({ title: x.title, items: x.items }));
  return pairs.length || orders.length ? { pairs, orders } : null;
}
function chart(v) {
  const num = Number.isFinite;
  if (v && v.type === 'bar' && list(v.labels, 12, 40) && Array.isArray(v.values) && v.values.length === v.labels.length && v.values.every((n) => num(n) && n >= 0)) return { type: 'chart', title: str(v.title, 120) ? v.title : '', labels: v.labels, values: v.values };
  if (v && v.type === 'venn' && [v.aOnly, v.both, v.bOnly, v.neither].every(num) && str(v.aLabel, 40) && str(v.bLabel, 40)) return { type: 'venn', title: str(v.title, 120) ? v.title : '', aLabel: v.aLabel, bLabel: v.bLabel, aOnly: v.aOnly, both: v.both, bOnly: v.bOnly, neither: v.neither };
  return null;
}

/** A subject can have its own language: English lessons for a French-speaking class have questions in English and help in French. */
export const languageOf = (pack, lesson) => pack.subjects.find((s) => s.id === lesson.subject)?.language || pack.language;

/** Questions for one lesson, in the same shape as the ones made by skills.js. */
export function lessonRound(pack, lesson, size, seed, { choices = 4 } = {}) {
  const rng = makeRng(seed); const fr = pack.language === 'fr'; const lang = languageOf(pack, lesson);
  return shuffle(rng, lesson.questions).slice(0, size).map((q) => {
    const right = q.choices[q.answer]; const others = shuffle(rng, q.choices.filter((_, i) => i !== q.answer)).slice(0, Math.max(1, choices - 1));
    const opts = shuffle(rng, [right, ...others]);
    const cross = fr ? 'Barre les réponses que tu sais fausses. Que reste-t-il ?' : 'Cross out the answers you know are wrong. What is left?';
    return { key: q.q, skill: lessonKey(pack, lesson), lang, helpLang: pack.language, title: q.q, passage: lesson.story.length ? lesson.story.join('\n\n') : lesson.passage, visual: lesson.visual, options: opts.map((t) => ({ id: 't:' + t, text: t })), answer: opts.indexOf(right),
      hints: [q.hint || lesson.hint || cross, lesson.anotherWay || lesson.steps[0] || cross, q.because || cross], solution: q.because || right };
  });
}
export const lessonKey = (pack, lesson) => `pack:${pack.id}/${lesson.id}`;

/** A ready-made message a parent can paste into any chatbot they already use, to turn a school chapter into a pack. */
export function packPrompt({ topic, className, language, interests }) {
  const lang = language === 'fr' ? 'French' : 'English';
  return `Make a lesson pack for a child. Topic: ${topic || '(write the topic here)'}. Class or age: ${className}. Write everything in simple ${lang}. The child likes: ${interests || 'many things'}; use this in a few questions.

Rules: 3 lessons, 5 questions each. Short sentences. Kind tone. Only facts you are sure about. Each question has 3 or 4 different choices and exactly one right answer. "answer" is the position of the right choice, starting at 0. Mix the position of the right answer. Check every answer twice.

Reply with only this JSON, no other text:
{
  "name": "Name of the pack",
  "language": "${language}",
  "lessons": [
    {
      "title": "Lesson title",
      "goal": "What the child will be able to do",
      "steps": ["Short step 1", "Short step 2", "Short step 3"],
      "example": { "question": "A worked example", "steps": ["First ...", "Then ..."], "answer": "..." },
      "hint": "A small clue that does not give the answer",
      "anotherWay": "The same idea explained differently",
      "questions": [
        { "q": "Question?", "choices": ["A", "B", "C"], "answer": 1, "because": "Why it is right" }
      ]
    }
  ]
}`;
}
