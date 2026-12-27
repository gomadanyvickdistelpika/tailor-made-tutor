// How the tutor decides what the child knows, and what to practise next.
// The mastery estimate is Bayesian Knowledge Tracing, the method used by OATutor (see CREDITS.md).
// This is an independent, much smaller implementation.
import { addDays } from './util.js';

const START = 0.3;   // chance the child already knows a new skill
const LEARN = 0.14;  // chance of learning it from one question
const SLIP = 0.1;    // chance of a slip even when they know it
export const LEVEL_UP = 0.9;
const GAPS = [1, 2, 4, 8, 16, 30]; // days until a skill comes back

export function newSkill(level = 1) {
  return { level, p: START, n: 0, here: 0, first: 0, helped: 0, shown: 0, gap: 0, last: '', due: '' };
}

/**
 * Record one answer.
 * result: 'first' (right, no help), 'helped' (right after a hint or a second try), 'shown' (the tutor showed the answer).
 * choices: how many answers were on screen. Fewer choices means a lucky guess is more likely, so it counts for less.
 */
export function recordAnswer(skill, result, choices = 4) {
  const s = { ...skill, n: skill.n + 1, here: skill.here + 1, [result]: skill[result] + 1 };
  const guess = choices > 1 ? 1 / choices : 0.05;
  let known = s.p;
  if (result === 'first') known = (s.p * (1 - SLIP)) / (s.p * (1 - SLIP) + (1 - s.p) * guess);
  if (result === 'shown') known = (s.p * SLIP) / (s.p * SLIP + (1 - s.p) * (1 - guess));
  // 'helped' is not proof either way, but the child still learned something.
  s.p = known + (1 - known) * LEARN;
  let change = null;
  if (s.p >= LEVEL_UP && s.here >= 4 && s.level < 3) {
    s.level += 1; s.here = 0; s.p = 0.45; change = 'up';
  } else if (s.p < 0.18 && s.here >= 4 && s.level > 1) {
    s.level -= 1; s.here = 0; s.p = 0.6; change = 'down'; // done quietly, never announced to the child
  }
  return { skill: s, change };
}

/** After an activity, choose when the skill should come back. */
export function scheduleSkill(skill, share, today) {
  const gap = share >= 0.8 ? Math.min(skill.gap + 1, GAPS.length - 1) : share >= 0.5 ? skill.gap : 0;
  return { ...skill, gap, last: today, due: addDays(today, GAPS[gap]) };
}

/** Plain words instead of marks. */
export function stage(skill) {
  if (!skill || skill.n === 0) return 'new';
  if (skill.n < 5 || skill.p < 0.4) return 'starting';
  if (skill.level < 3 && skill.p < 0.75) return 'growing';
  return skill.level === 3 && skill.p >= LEVEL_UP ? 'strong' : 'steady';
}

/** The story of the day: one the child has not read yet, or the one read longest ago. ids are in reading order. */
export function nextStory(ids, state, today) {
  const last = (id) => (state[id] && state[id].last) || '';
  const id = ids.find((x) => last(x) === today) || ids.slice().sort((a, b) => (last(a) < last(b) ? -1 : last(a) > last(b) ? 1 : 0))[0];
  return id ? { id, why: last(id) ? 'practice' : 'new' } : null;
}

/**
 * Today's plan.
 * skills: [{id, subject, level}] in teaching order. state: {skillId: skill}. focus: subject ids a grown-up picked.
 * Returns {warmup, main, extra} where each part is {id, why} or null.
 */
export function buildPlan({ skills, state, focus = [], today }) {
  const rows = skills.map((s, order) => {
    const st = state[s.id];
    let score, why;
    if (!st || !st.n) { score = 50 - order * 0.5; why = 'new'; }
    else if (st.last === today) { score = -100 - st.n; why = 'again'; }
    else if (st.due <= today) { score = 90; why = 'due'; }
    else { score = 10; why = 'practice'; }
    if (st && st.n >= 4 && st.p < 0.4 && st.last !== today) { score += 12; why = 'help'; }
    if (focus.includes(s.subject)) score += 25;
    return { id: s.id, subject: s.subject, score, why, p: st ? st.p : 0, n: st ? st.n : 0, last: st ? st.last : '', level: s.level || 1 };
  });
  const ranked = rows.slice().sort((a, b) => b.score - a.score);
  const main = ranked[0];
  if (!main) return { warmup: null, main: null, extra: null };
  const rest = ranked.filter((r) => r !== main);
  // Warm up with something the child is already good at. Success first.
  // On the first day we do not know yet, so take a topic from earlier school years.
  const warmup = rest.filter((r) => r.n > 0 && r.last !== today).sort((a, b) => b.p - a.p)[0] || rest.filter((r) => !r.n && r.level > main.level).sort((a, b) => b.level - a.level)[0] || null;
  const others = rest.filter((r) => r !== warmup);
  // The third stop goes to a topic that is due, or else to the subject practised least, so no subject is forgotten.
  const done = {}; rows.forEach((r) => { done[r.subject] = (done[r.subject] || 0) + r.n; });
  const elsewhere = others.filter((r) => r.subject !== main.subject && r.why !== 'again');
  const extra = elsewhere.find((r) => r.why === 'due') || elsewhere.sort((a, b) => done[a.subject] - done[b.subject] || b.score - a.score)[0] || others[0] || null;
  const slim = (r) => (r ? { id: r.id, why: r.why } : null);
  return { warmup: warmup && { id: warmup.id, why: 'warmup' }, main: slim(main), extra: slim(extra) };
}
