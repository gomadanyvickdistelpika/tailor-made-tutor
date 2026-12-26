// Worlds: the colours, scenery and treasures around the child.
// To add a world, copy one entry, change the colours and draw a new scene. The tests check the text is readable.
import { mix, inkOn, isHex, contrast } from './util.js';

export const WORLDS = {
  dino: {
    name: { en: 'Dino valley', fr: 'Vallée des dinos' },
    bg: '#fdf3dc', surface: '#ffffff', ink: '#2c2a16', muted: '#5f5a37', line: '#dccb9b', primary: '#2f6b3a', accent: '#f2933d',
    treasures: ['🥚', '🦕', '🌿', '🦴', '🌋', '🦖', '🪨', '🐾', '🍖', '🌴', '🐢', '🦎'],
    scene: () => sky('#ffd58a', '#fdf3dc') + `<circle cx="640" cy="90" r="46" fill="#fff4c9"/>
      <path d="M120 300 230 110q14-18 28 0l110 190z" fill="#b9694a"/><path d="M212 142l18-32q14-18 28 0l18 32-20-8-14 12-14-12z" fill="#f2933d"/>
      <path d="M236 98q-16-26 4-44 4 14 16 12 14 16-4 34z" fill="#fff" opacity=".7"/>
      <path d="M0 260q130-70 270-20t270-10 260 0v90H0z" fill="#7fa650"/><path d="M0 290q160-50 330-10t470-20v60H0z" fill="#4f8443"/>
      ${palm(90, 262, 1)}${palm(705, 250, 1.25)}${palm(560, 268, .8)}`,
  },
  space: {
    name: { en: 'Outer space', fr: 'Espace' },
    bg: '#141433', surface: '#22224d', ink: '#f4f3ff', muted: '#c3c1ec', line: '#4b4a86', primary: '#ffd166', accent: '#ff7aa8',
    treasures: ['⭐', '🚀', '🪐', '🌙', '☄️', '🛰️', '👽', '🌍', '🔭', '🌟', '🛸', '🌞'],
    scene: () => sky('#0b0b24', '#2a2a66') + stars(46) + `<circle cx="630" cy="92" r="50" fill="#ff7aa8"/><ellipse cx="630" cy="94" rx="88" ry="17" fill="none" stroke="#ffd166" stroke-width="9"/>
      <path d="M580 92a50 50 0 0 1 100 0z" fill="#ff7aa8"/><circle cx="150" cy="80" r="25" fill="#7fd6d0"/><circle cx="142" cy="74" r="6" fill="#5bb8b2"/><circle cx="158" cy="88" r="4" fill="#5bb8b2"/>
      <path d="M0 270q200-60 400-20t400-20v90H0z" fill="#6f6bb8"/><ellipse cx="190" cy="282" rx="52" ry="10" fill="#5a56a0"/><ellipse cx="560" cy="276" rx="70" ry="12" fill="#5a56a0"/><ellipse cx="380" cy="300" rx="36" ry="7" fill="#5a56a0"/>`,
  },
  sea: {
    name: { en: 'Deep sea', fr: 'Fond des mers' },
    bg: '#e2f5f4', surface: '#ffffff', ink: '#0d2f3a', muted: '#3d626c', line: '#a5d3d3', primary: '#0b6477', accent: '#ff7d5c',
    treasures: ['🐚', '🐠', '🐙', '🦀', '🐬', '🐳', '🦈', '🐡', '🪸', '🦑', '🐢', '⚓'],
    scene: () => sky('#8fe0dc', '#1b7f93') + `<path d="M120 0 60 320h90L200 0zM420 0l-20 320h110L480 0z" fill="#fff" opacity=".12"/>
      <path d="M0 278q150-40 330-8t470-12v62H0z" fill="#f1d9a2"/>${coral(90, 285, '#ff7d5c', 1.1)}${coral(690, 278, '#d9578d', 1.35)}${coral(600, 288, '#ffb33e', .8)}
      ${fish(520, 90, '#ffb33e', 1)}${fish(600, 135, '#ff7d5c', .7)}${fish(190, 120, '#fff', .8)}${[[330, 90, 7], [345, 60, 5], [325, 40, 9], [720, 150, 8], [735, 120, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="2.5" opacity=".8"/>`).join('')}`,
  },
  city: {
    name: { en: 'Neon city', fr: 'Ville néon' },
    bg: '#1a1430', surface: '#2a2147', ink: '#fbf6ff', muted: '#d0c2ea', line: '#5a4788', primary: '#5ce1e6', accent: '#ff5fa2',
    treasures: ['💎', '🏙️', '⚡', '🎧', '🛹', '🚁', '🎮', '🌃', '🔋', '🏎️', '🤖', '🎆'],
    scene: () => sky('#160f2e', '#6b2d7b') + stars(16) + `<circle cx="400" cy="170" r="88" fill="#ff9a6b"/><path d="M300 190h200M300 212h200" stroke="#6b2d7b" stroke-width="6"/>` +
      towers('#3a2a66', [[0, 150, 90], [95, 110, 70], [180, 170, 80], [540, 160, 80], [625, 90, 76], [710, 140, 90]], '#ffd166') +
      towers('#251a47', [[40, 210, 90], [150, 190, 70], [235, 235, 100], [345, 250, 90], [450, 225, 90], [560, 215, 70], [650, 195, 90], [750, 230, 60]], '#5ce1e6'),
  },
  sky: {
    name: { en: 'Sky track', fr: 'Piste du ciel' },
    bg: '#e9f1fb', surface: '#ffffff', ink: '#0b1f3a', muted: '#3a4f6b', line: '#a9c0dd', primary: '#0f4c9a', accent: '#f2b705',
    treasures: ['🥇', '🏁', '☁️', '🪁', '🎈', '✈️', '🏅', '🌈', '🏆', '🦅', '🔔', '⛰️'],
    scene: () => sky('#5ea2ea', '#d9ebfd') + cloud(120, 70, 1) + cloud(610, 56, 1.2) + cloud(380, 110, .7) +
      `<path d="M-10 300C120 300 120 200 240 200s110 70 230 70 130-120 340-110" fill="none" stroke="#0f4c9a" stroke-width="34"/><path d="M-10 300C120 300 120 200 240 200s110 70 230 70 130-120 340-110" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="20 18"/>
      ${[[240, 150], [330, 178], [560, 196], [660, 122]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="#f2b705" stroke-width="8"/>`).join('')}<path d="M0 305q200-24 400 0t400-6v30H0z" fill="#69b36b"/>`,
  },
  savanna: {
    name: { en: 'Sunny savanna', fr: 'Savane' },
    bg: '#fff1e0', surface: '#ffffff', ink: '#3a1d12', muted: '#75493a', line: '#eac4a3', primary: '#a33a1e', accent: '#e8a90c',
    treasures: ['🦁', '🐘', '🦒', '🌞', '🥁', '🦓', '🥭', '🌳', '🐆', '🪘', '🦩', '🦏'],
    scene: () => sky('#ff9b54', '#ffe0a8') + `<circle cx="560" cy="150" r="66" fill="#fff0b8"/><path d="M0 250q240-34 440-6t360-8v84H0z" fill="#d98a3a"/><path d="M0 284q220-24 420-4t380-10v50H0z" fill="#a8612a"/>
      ${acacia(170, 262, 1.2)}${acacia(690, 262, .9)}<path d="M430 246l6-40 6-14 6 14 6 40z" fill="#a8612a" opacity=".5"/>`,
  },
  garden: {
    name: { en: 'Flower garden', fr: 'Jardin fleuri' },
    bg: '#fcf0f5', surface: '#ffffff', ink: '#38152b', muted: '#744860', line: '#e8bfd2', primary: '#8c2f62', accent: '#5fae57',
    treasures: ['🌷', '🦋', '🐝', '🌻', '🐞', '🍓', '🌸', '🐛', '🍄', '🐌', '🌈', '🐇'],
    scene: () => sky('#bfe6f7', '#fcf0f5') + cloud(560, 60, 1) + cloud(180, 84, .7) + `<path d="M0 236q200-60 420-16t380-20v120H0z" fill="#a9d68f"/><path d="M0 278q220-30 420-6t380-10v60H0z" fill="#6fb566"/>` +
      [[60, 262, '#d9578d'], [130, 282, '#ffb33e'], [205, 266, '#9b6bd1'], [560, 270, '#ff7d5c'], [635, 284, '#d9578d'], [710, 262, '#ffb33e']].map(([x, y, c]) => flower(x, y, c)).join(''),
  },
  paper: {
    name: { en: 'Quiet paper', fr: 'Papier calme' },
    bg: '#f4f3ef', surface: '#ffffff', ink: '#24262b', muted: '#565a63', line: '#cfcdc4', primary: '#3d4f73', accent: '#8a9bbd',
    treasures: ['✏️', '📘', '🖍️', '📐', '🔖', '📎', '🧩', '🖊️', '📏', '📒', '🗂️', '🎨'],
    scene: () => `<rect width="800" height="320" fill="#e8e6de"/><path d="M0 262q200-22 400 0t400-6v64H0z" fill="#d5d2c6"/>`,
  },
};

const sky = (a, b) => { const id = 'k' + a.slice(1) + b.slice(1); return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="800" height="320" fill="url(#${id})"/>`; };
const stars = (n) => Array.from({ length: n }, (_, i) => `<circle cx="${(i * 137 + 31) % 800}" cy="${(i * 71 + 17) % 230}" r="${1 + (i % 3) * 0.8}" fill="#fff" opacity="${0.5 + (i % 4) * 0.15}"/>`).join('');
const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0q8-40 0-78h9q9 38 3 78z" fill="#8a5a35"/><path d="M0-78q-34-22-54 6 28-10 54-6zM0-78q34-22 54 6-28-10-54-6zM0-78q-16-34-44-28 28 6 44 28zM0-78q16-34 44-28-28 6-44 28z" fill="#2f6b3a"/></g>`;
const coral = (x, y, c, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round"><path d="M0 0v-56M0-22q-24-4-22-32M0-32q24-4 22-34"/></g>`;
const fish = (x, y, c, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><ellipse rx="28" ry="17"/><path d="M22 0l24-16v32z"/><circle cx="-14" cy="-4" r="4" fill="#0d2f3a"/></g>`;
const towers = (c, list, light) => list.map(([x, top, w], i) => `<rect x="${x}" y="${top}" width="${w}" height="${320 - top}" fill="${c}"/>` + Array.from({ length: 8 }, (_, k) => ((k + i) % 3 ? `<rect x="${x + 14 + (k % 2) * (w - 42)}" y="${top + 16 + Math.floor(k / 2) * 26}" width="13" height="13" fill="${light}" opacity=".75"/>` : '')).join('')).join('');
const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".92"><circle cx="-32" cy="4" r="20"/><circle r="29" cy="-6"/><circle cx="33" cy="4" r="22"/><rect x="-52" y="4" width="107" height="21" rx="10"/></g>`;
const acacia = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 6q4-46-20-78l8-3q16 24 18 46 4-26 24-46l7 5q-24 30-20 76z" fill="#4d2a18"/><ellipse cx="0" cy="-84" rx="74" ry="17" fill="#4e6b2a"/><ellipse cx="18" cy="-98" rx="46" ry="13" fill="#63833a"/></g>`;
const flower = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M0 0v44" stroke="#3f7d3a" stroke-width="6"/><path d="M0 26q18-14 26 0-14 10-26 0z" fill="#3f7d3a"/>${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="0" cy="-14" rx="10" ry="14" fill="${c}" transform="rotate(${r})"/>`).join('')}<circle r="8" fill="#fff0b8"/></g>`;

export function sceneSVG(id) {
  const w = WORLDS[id] || WORLDS.paper;
  return `<svg viewBox="0 0 800 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${w.scene()}</svg>`;
}

/** Colours for the page. A child can swap the main and second colour; the text colour is then worked out so it stays readable. */
export function palette(look) {
  const w = WORLDS[look.world] || WORLDS.paper;
  const primary = isHex(look.primary) ? look.primary : w.primary;
  const accent = isHex(look.accent) ? look.accent : w.accent;
  // A light main colour on a light page would vanish when used for text, so move it towards the ink until it reads well.
  let link = primary;
  for (let i = 0; i < 12 && Math.min(contrast(link, w.surface), contrast(link, w.bg)) < 4.6; i++) link = mix(link, w.ink, 0.18);
  return {
    bg: w.bg, surface: w.surface, ink: w.ink, muted: w.muted, line: w.line, primary, accent, link,
    'on-primary': inkOn(primary), 'on-accent': inkOn(accent),
    soft: mix(w.surface, primary, 0.12), 'accent-soft': mix(w.surface, accent, 0.22),
  };
}
