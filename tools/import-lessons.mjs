// Turns lessons written for Daniel's app into a lesson pack for this app.
// Usage: node tools/import-lessons.mjs path/to/curriculum.json
// It keeps only the teaching content. Level labels, dates and names are left out on purpose.
import { readFileSync, writeFileSync } from 'node:fs';

const src = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const ICONS = { maths: '📐', english: '✍️', science: '🔬', engineering: '⚙️', geography: '🗺️', history: '🏛️', animals: '🐕', art: '🎨', 'visual-art': '🎨' };
const tidy = (s) => s.replace(/\bDaniel\b/g, 'Sam').replace(/\bEUR (\d)/g, '€$1').replace(/(\d) x (?=[\d€])/g, '$1 × ').replace(/(\d) x (?=EUR)/g, '$1 × ');
const deep = (v) => (typeof v === 'string' ? tidy(v) : Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : v);

const pack = {
  format: 'tailor-made-tutor/pack@1',
  id: 'ireland-junior-cycle',
  name: 'Junior Cycle starter lessons (Ireland)',
  language: 'en',
  ages: [12, 15],
  author: 'Written for Daniel\'s study app',
  licence: 'MIT',
  about: 'Original lessons, not official material. They mix easier and harder topics and no teacher has reviewed them yet, so compare them with the school book.',
  subjects: src.subjects.map((s) => ({ id: s.id, name: s.name.replace('A Personal Project: ', ''), icon: ICONS[s.id] || '📘' })),
  lessons: src.lessons.map((l) => deep({
    id: l.id, subject: l.subjectId, title: l.title, goal: l.goal, steps: l.steps, ...(l.passage ? { passage: l.passage } : {}), ...(l.safety ? { safety: l.safety } : {}),
    example: { question: l.workedExample.question, steps: l.workedExample.steps, answer: l.workedExample.answer },
    hint: l.hint, anotherWay: l.anotherWay, ...(l.visual ? { visual: l.visual } : {}),
    questions: l.questions.map((q) => ({ q: q.prompt, choices: q.choices, answer: q.answer, because: q.explain })),
  })),
};
writeFileSync(new URL('../data/packs/ireland-junior-cycle.json', import.meta.url), JSON.stringify(pack, null, 1) + '\n');
console.log(`${pack.lessons.length} lessons, ${pack.lessons.reduce((n, l) => n + l.questions.length, 0)} questions`);
