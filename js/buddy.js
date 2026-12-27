// The buddy: an original character the child builds. Everything is drawn here, so there is no artwork to license.
// Moods: 'happy', 'think', 'cheer', 'kind' (after a wrong answer).
import { mix, isHex } from './util.js';

export const KINDS = {
  dino: { en: 'Dinosaur', fr: 'Dinosaure' },
  hero: { en: 'Kid hero', fr: 'Enfant héros' },
  robot: { en: 'Robot', fr: 'Robot' },
  cat: { en: 'Cat', fr: 'Chat' },
  owl: { en: 'Owl', fr: 'Hibou' },
  alien: { en: 'Alien', fr: 'Extraterrestre' },
  lion: { en: 'Lion', fr: 'Lion' },
  fighter: { en: 'Energy fighter', fr: 'Combattant d’énergie' },
  runner: { en: 'Fast cheetah', fr: 'Guépard éclair' },
  weaver: { en: 'Thread weaver', fr: 'Tisseuse de fils' },
};
/** Three original heroes: they run the games, and a child can start with one of them. */
export const HEROES = {
  fighter: { name: 'Ngolo', kind: 'fighter', main: '#6b4fc9', accent: '#18b8a6', extra: 'none', skin: '#7b4a2d', hairColour: '#17120f' },
  runner: { name: 'Noki', kind: 'runner', main: '#f0b429', accent: '#d93a45', extra: 'none' },
  weaver: { name: 'Nansi', kind: 'weaver', main: '#0f7c80', accent: '#e8a90c', extra: 'none', skin: '#5a3521', hairColour: '#17120f' },
};
export const EXTRAS = {
  none: { en: 'Nothing', fr: 'Rien' },
  cape: { en: 'Cape', fr: 'Cape' },
  glasses: { en: 'Glasses', fr: 'Lunettes' },
  headphones: { en: 'Headphones', fr: 'Casque' },
  crown: { en: 'Crown', fr: 'Couronne' },
  scarf: { en: 'Scarf', fr: 'Écharpe' },
  cap: { en: 'Cap', fr: 'Casquette' },
  bow: { en: 'Bow', fr: 'Nœud' },
};
export const HAIR = {
  short: { en: 'Short', fr: 'Courts' }, afro: { en: 'Afro', fr: 'Afro' }, braids: { en: 'Braids', fr: 'Tresses' },
  long: { en: 'Long', fr: 'Longs' }, spiky: { en: 'Spiky', fr: 'En pics' }, scarf: { en: 'Headscarf', fr: 'Foulard' }, bald: { en: 'None', fr: 'Aucun' },
};
export const SKINS = ['#5a3521', '#7b4a2d', '#a3683f', '#c98d5f', '#e8b98d', '#f7d9bd'];
export const HAIR_COLOURS = ['#17120f', '#3b2418', '#7a4a22', '#d9a441', '#c2492f', '#5b5fc7'];

const DARK = '#1d1a26';

export function buddySVG(b, mood = 'happy', label = '') {
  const main = isHex(b.main) ? b.main : '#3f9b57';
  const accent = isHex(b.accent) ? b.accent : '#f2933d';
  const kind = KINDS[b.kind] ? b.kind : 'dino';
  const c = { main, accent, dark: mix(main, '#000000', 0.24), light: mix(main, '#ffffff', 0.62), up: mood === 'cheer', mood,
    skin: SKINS.includes(b.skin) ? b.skin : SKINS[2], hairColour: HAIR_COLOURS.includes(b.hairColour) ? b.hairColour : HAIR_COLOURS[0], hair: HAIR[b.hair] ? b.hair : 'short' };
  const d = DRAW[kind](c);
  const extra = EXTRAS[b.extra] ? b.extra : 'none';
  const safe = String(label).replace(/[&<>"']/g, '');
  return `<svg class="buddy buddy-${c.mood}" viewBox="0 0 200 220" ${safe ? `role="img" aria-label="${safe}"` : 'aria-hidden="true"'}>
    <ellipse cx="100" cy="211" rx="54" ry="7" fill="#000" opacity=".16"/>
    <g class="buddy-all">${extra === 'cape' ? `<path d="M66 116q34 16 68 0l24 78q-28-11-58 0-30-11-58 0z" fill="${accent}"/><path d="M100 124v70q-30-11-58 0l24-78z" fill="#000" opacity=".1"/>` : ''}
    ${d.back || ''}${d.body}${d.head}${face(d.face, c)}${d.front || ''}${wear(extra, d.wear, accent)}</g></svg>`;
}

/* ---------- shared pieces ---------- */
function arms(c, colour, y = 138, x = 58) {
  const hand = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="10" fill="${colour}"/>`;
  const line = (d) => `<path d="${d}" stroke="${colour}" stroke-width="17" stroke-linecap="round" fill="none"/>`;
  const X = 200 - x;
  if (c.up) return line(`M${x + 4} ${y}Q${x - 24} ${y - 8} ${x - 27} ${y - 38}`) + line(`M${X - 4} ${y}Q${X + 24} ${y - 8} ${X + 27} ${y - 38}`) + hand(x - 27, y - 40) + hand(X + 27, y - 40);
  if (c.mood === 'think') return line(`M${x + 4} ${y}Q${x - 18} ${y + 14} ${x - 12} ${y + 32}`) + hand(x - 12, y + 34) + `<g class="arm-front">${line(`M${X - 2} ${y + 4}Q${X + 18} ${y - 6} ${X - 8} ${y - 24}`)}${hand(X - 10, y - 26)}</g>`;
  return line(`M${x + 4} ${y}Q${x - 18} ${y + 14} ${x - 12} ${y + 32}`) + line(`M${X - 4} ${y}Q${X + 18} ${y + 14} ${X + 12} ${y + 32}`) + hand(x - 12, y + 34) + hand(X + 12, y + 34);
}
const feet = (colour, gap = 24) => `<ellipse cx="${100 - gap}" cy="202" rx="19" ry="11" fill="${colour}"/><ellipse cx="${100 + gap}" cy="202" rx="19" ry="11" fill="${colour}"/>`;

function face(f, c) {
  const { x = 100, y, gap = 21, r = 10, mouth = 21, ink = DARK, white = true, cheek = c.accent } = f;
  const look = c.mood === 'think' ? [3, -4] : [0, 0];
  const eye = (cx) => c.up
    ? `<path d="M${cx - r} ${y + 3}q${r} -${r * 1.5} ${2 * r} 0" stroke="${ink}" stroke-width="5" stroke-linecap="round" fill="none"/>`
    : `<g class="eye">${white ? `<ellipse cx="${cx}" cy="${y}" rx="${r}" ry="${r * 1.18}" fill="#fff"/>` : ''}<circle cx="${cx + look[0]}" cy="${y + 1 + look[1]}" r="${r * 0.62}" fill="${ink}"/><circle cx="${cx + look[0] + 2}" cy="${y - 2 + look[1]}" r="${r * 0.22}" fill="#fff"/></g>`;
  const m = y + mouth;
  const mouths = {
    happy: `<path d="M${x - 12} ${m}q12 12 24 0" stroke="${ink}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`,
    kind: `<path d="M${x - 9} ${m + 1}q9 8 18 0" stroke="${ink}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`,
    think: `<path d="M${x - 5} ${m + 2}q8 5 14 -2" stroke="${ink}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`,
    cheer: `<path d="M${x - 14} ${m - 3}h28q-1 18-14 18t-14-18z" fill="${ink}"/><path d="M${x - 7} ${m + 10}q7-6 14 0-3 5-7 5t-7-5z" fill="#ff7d7d"/>`,
  };
  const brows = c.mood === 'kind' ? `<path d="M${x - gap - 8} ${y - 15}l14-4M${x + gap + 8} ${y - 15}l-14-4" stroke="${ink}" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>` : '';
  return eye(x - gap) + eye(x + gap) + brows + `<circle cx="${x - gap - 9}" cy="${y + 17}" r="7" fill="${cheek}" opacity=".45"/><circle cx="${x + gap + 9}" cy="${y + 17}" r="7" fill="${cheek}" opacity=".45"/>` + mouths[c.mood];
}

/** w: {top, eyeY, gap, neck, side} says where hats, glasses, scarves and headphones sit on this kind. */
function wear(extra, w, accent) {
  const dk = mix(accent, '#000000', 0.25);
  switch (extra) {
    case 'glasses': return `<g fill="#fff" fill-opacity=".18" stroke="${dk}" stroke-width="4.5"><circle cx="${100 - w.gap}" cy="${w.eyeY}" r="17"/><circle cx="${100 + w.gap}" cy="${w.eyeY}" r="17"/><path d="M${100 - w.gap + 17} ${w.eyeY}h${2 * w.gap - 34}" fill="none"/></g>`;
    case 'crown': return `<path d="M70 ${w.top + 10}l-5-32 19 14 16-22 16 22 19-14-5 32z" fill="#ffd23f" stroke="#c98f00" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="${w.top - 2}" r="5" fill="${accent}"/>`;
    case 'cap': return `<path d="M62 ${w.top + 15}q0-37 38-37t38 37z" fill="${accent}"/><path d="M100 ${w.top + 9}h54q9 10-6 11h-48z" fill="${dk}"/><circle cx="100" cy="${w.top - 22}" r="5" fill="${dk}"/>`;
    case 'bow': return `<g transform="translate(136 ${w.top + 12}) rotate(18)"><path d="M0 0l-22-13v26zM0 0l22-13v26z" fill="${accent}"/><circle r="7" fill="${dk}"/></g>`;
    case 'headphones': return `<path d="M${100 - w.side} ${w.eyeY}Q${100 - w.side} ${w.top - 14} 100 ${w.top - 14}T${100 + w.side} ${w.eyeY}" fill="none" stroke="${dk}" stroke-width="8"/><rect x="${100 - w.side - 9}" y="${w.eyeY - 14}" width="18" height="32" rx="8" fill="${accent}"/><rect x="${100 + w.side - 9}" y="${w.eyeY - 14}" width="18" height="32" rx="8" fill="${accent}"/>`;
    case 'scarf': return `<path d="M64 ${w.neck}q36 18 72 0v13q-36 18-72 0z" fill="${accent}"/><path d="M120 ${w.neck + 14}l16-3 5 36-17 2z" fill="${dk}"/>`;
    default: return '';
  }
}

/* ---------- the characters ---------- */
const DRAW = {
  dino: (c) => ({
    back: `<path d="M134 176q46 6 52-34-2 54-44 60z" fill="${c.main}"/>${[[52, 74, -52], [48, 104, -76], [58, 48, -26]].map(([x, y, r]) => `<path d="M-13 0L0-22 13 0z" transform="translate(${x + 8} ${y}) rotate(${r})" fill="${c.accent}"/>`).join('')}`,
    body: `${feet(c.dark)}<path d="M56 152q0-46 44-46t44 46q0 50-44 50t-44-50z" fill="${c.main}"/><path d="M73 160q0-34 27-34t27 34q0 36-27 36t-27-36z" fill="${c.light}"/><path d="M77 150h46M75 165h50M79 180h42" stroke="${c.main}" stroke-width="3" opacity=".35"/>${arms(c, c.main, 140, 62)}`,
    head: `<path d="M50 76q0-48 50-48t50 48v14q0 32-50 32T50 90z" fill="${c.main}"/><path d="M62 96q0-16 38-16t38 16-38 22-38-22z" fill="${c.light}"/>${[[-14, 22], [0, 16], [14, 22]].map(([x, y]) => `<circle cx="${100 + x}" cy="${y + 10}" r="8" fill="${c.accent}"/>`).join('')}<circle cx="92" cy="86" r="2.4" fill="${c.dark}"/><circle cx="108" cy="86" r="2.4" fill="${c.dark}"/>`,
    face: { y: 66, gap: 24, r: 12, mouth: 32 }, wear: { top: 26, eyeY: 66, gap: 24, neck: 114, side: 52 },
  }),
  hero: (c) => {
    const s = c.skin, sd = mix(s, '#000000', 0.18), hc = c.hairColour;
    const back = { afro: `<circle cx="100" cy="62" r="57" fill="${hc}"/>`, long: `<path d="M50 66q0-46 50-46t50 46l6 62q-56 18-112 0z" fill="${hc}"/>`,
      braids: `<g fill="${hc}">${[0, 1, 2, 3, 4].map((i) => `<circle cx="${47 - i * 1.5}" cy="${72 + i * 14}" r="${9 - i * 0.6}"/><circle cx="${153 + i * 1.5}" cy="${72 + i * 14}" r="${9 - i * 0.6}"/>`).join('')}</g><circle cx="41" cy="138" r="6" fill="${c.accent}"/><circle cx="159" cy="138" r="6" fill="${c.accent}"/>`,
      scarf: `<path d="M46 74q0-54 54-54t54 54q0 40-18 58H64Q46 114 46 74z" fill="${c.accent}"/>` }[c.hair] || '';
    const front = { short: `<path d="M53 66q-3-42 47-42t47 42q-8-20-26-22-30 8-54-1-10 8-14 23z" fill="${hc}"/>`, afro: `<path d="M56 60q4-34 44-34t44 34q-10-14-22-14t-22-4-22 4-22 14z" fill="${hc}"/>`,
      braids: `<path d="M53 68q-3-44 47-44t47 44q-8-22-45-30-40 8-49 30z" fill="${hc}"/><path d="M100 24v16" stroke="${s}" stroke-width="2.5"/>`, long: `<path d="M53 72q-5-48 47-48t47 48q-6-24-32-32-30 18-62 32z" fill="${hc}"/>`,
      spiky: `<path d="M52 70 42 40l18 6 2-28 20 16L98 4l12 26 24-14-2 24 22-4-10 34q-10-22-24-24l-10 8-12-9-14 10-10-9q-16 4-22 24z" fill="${hc}"/>`,
      scarf: `<path d="M56 74q0-44 44-44t44 44q-6-24-44-24T56 74z" fill="${mix(c.accent, '#000000', 0.15)}"/>`, bald: '' }[c.hair];
    return {
      back, body: `${feet(c.dark, 19)}<path d="M72 160h22l-3 38H74zM128 160h-22l3 38h17z" fill="${c.dark}"/><path d="M66 128q0-14 34-14t34 14l3 40q-37 10-74 0z" fill="${c.main}"/><path d="M100 130l5.5 11 12 1.8-8.700 8.500 2 12L100 157.600 89.200 163.300l2-12-8.700-8.500 12-1.800z" fill="${c.accent}"/>${arms(c, c.main, 136, 64)}<circle cx="${c.up ? 37 : 52}" cy="${c.up ? 96 : 170}" r="10" fill="${s}"/><circle cx="${c.up ? 163 : c.mood === 'think' ? 126 : 148}" cy="${c.up ? 96 : c.mood === 'think' ? 110 : 170}" r="10" fill="${s}"/>`,
      head: `${c.hair === 'scarf' ? '' : `<circle cx="53" cy="78" r="9" fill="${sd}"/><circle cx="147" cy="78" r="9" fill="${sd}"/>`}<path d="M54 72q0-42 46-42t46 42q0 48-46 48T54 72z" fill="${s}"/>${front}`,
      face: { y: 76, gap: 20, r: 9.500, mouth: 21, cheek: '#e8604c' }, wear: { top: 26, eyeY: 76, gap: 20, neck: 113, side: 50 },
    };
  },
  robot: (c) => ({
    body: `${feet(c.dark)}<path d="M76 180v18M124 180v18" stroke="${c.dark}" stroke-width="13"/><rect x="58" y="118" width="84" height="70" rx="16" fill="${c.main}"/><rect x="74" y="132" width="52" height="34" rx="8" fill="${c.light}"/><path d="M80 150h9l5-10 8 19 6-9h12" stroke="${c.accent}" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>${arms(c, c.dark, 138, 58)}`,
    head: `<path d="M100 34V16" stroke="${c.dark}" stroke-width="6"/><circle class="lamp" cx="100" cy="13" r="9" fill="${c.accent}"/><rect x="38" y="64" width="16" height="28" rx="6" fill="${c.accent}"/><rect x="146" y="64" width="16" height="28" rx="6" fill="${c.accent}"/><rect x="48" y="32" width="104" height="82" rx="24" fill="${c.main}"/><rect x="60" y="46" width="80" height="55" rx="17" fill="#182033"/>`,
    face: { y: 67, gap: 18, r: 9, mouth: 17, ink: '#8df5e4', white: false }, wear: { top: 34, eyeY: 67, gap: 18, neck: 111, side: 54 },
  }),
  cat: (c) => ({
    back: `<path d="M136 184q46 2 38-42-3-15-13-9 6 32-28 32z" fill="${c.main}"/><path d="M174 142q-3-15-13-9l2 14z" fill="${c.accent}"/>`,
    body: `${feet(c.dark)}<path d="M60 156q0-44 40-44t40 44q0 46-40 46t-40-46z" fill="${c.main}"/><path d="M78 162q0-28 22-28t22 28q0 34-22 34t-22-34z" fill="${c.light}"/>${arms(c, c.main, 142, 64)}`,
    head: `<path d="M52 72 48 18l38 22zM148 72l4-54-38 22z" fill="${c.main}"/><path d="M59 54l-3-22 18 12zM141 54l3-22-18 12z" fill="${c.accent}"/><ellipse cx="100" cy="78" rx="53" ry="44" fill="${c.main}"/><path d="M91 35q9 14 0 22M100 33v26M109 35q-9 14 0 22" stroke="${c.dark}" stroke-width="5" stroke-linecap="round" fill="none"/><ellipse cx="100" cy="97" rx="25" ry="16" fill="${c.light}"/><path d="M94 88h12l-6 7z" fill="${c.dark}"/><path d="M60 92l-22-5M60 100l-22 3M140 92l22-5M140 100l22 3" stroke="${c.dark}" stroke-width="3" stroke-linecap="round"/>`,
    face: { y: 74, gap: 24, r: 11, mouth: 26 }, wear: { top: 36, eyeY: 74, gap: 24, neck: 116, side: 54 },
  }),
  owl: (c) => ({
    back: c.up ? `<path d="M56 130Q10 118 16 74q24 10 48 36zM144 130q46-12 40-56-24 10-48 36z" fill="${c.dark}"/>` : '',
    body: `<path d="M84 200v8M92 200v8M108 200v8M116 200v8" stroke="${c.accent}" stroke-width="7" stroke-linecap="round"/><path d="M46 96q0-62 54-62t54 62v34q0 74-54 74T46 130z" fill="${c.main}"/><path d="M68 152q0-34 32-34t32 34q0 44-32 44t-32-44z" fill="${c.light}"/>${[[84, 142], [100, 142], [116, 142], [92, 158], [108, 158], [100, 174]].map(([x, y]) => `<path d="M${x - 6} ${y}q6 9 12 0" stroke="${c.main}" stroke-width="3.500" fill="none" stroke-linecap="round"/>`).join('')}${c.up ? '' : `<path d="M47 112q-19 36 6 72 18-28 13-68zM153 112q19 36-6 72-18-28-13-68z" fill="${c.dark}"/>`}`,
    head: `<path d="M52 66 46 20l36 20zM148 66l6-46-36 20z" fill="${c.dark}"/><circle cx="77" cy="78" r="28" fill="${c.light}"/><circle cx="123" cy="78" r="28" fill="${c.light}"/><path d="M90 90h20l-10 17z" fill="${c.accent}"/>`,
    face: { y: 76, gap: 23, r: 14, mouth: 41 }, wear: { top: 38, eyeY: 76, gap: 23, neck: 114, side: 56 },
  }),
  alien: (c) => ({
    back: `<path d="M76 46Q62 18 46 20M124 46q14-28 30-26" stroke="${c.dark}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="45" cy="19" r="9" fill="${c.accent}"/><circle cx="155" cy="19" r="9" fill="${c.accent}"/>`,
    body: `${feet(c.dark, 20)}<path d="M66 160q2-46 34-46t34 46q4 40-34 40t-34-40z" fill="${c.main}"/>${[[86, 150, 6], [112, 164, 8], [90, 178, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.light}"/>`).join('')}${arms(c, c.main, 142, 68)}`,
    head: `<path d="M44 72q0-38 56-38t56 38q0 24-22 38-34 22-68 0-22-14-22-38z" fill="${c.main}"/><ellipse cx="80" cy="46" rx="16" ry="6" fill="${c.light}" opacity=".7" transform="rotate(-14 80 46)"/>`,
    face: { y: 74, gap: 27, r: 15, mouth: 27 }, wear: { top: 38, eyeY: 74, gap: 27, neck: 116, side: 58 },
  }),
  lion: (c) => ({
    back: `<path d="M138 180q38 0 36-34" stroke="${c.main}" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="174" cy="142" r="11" fill="${c.accent}"/>${Array.from({ length: 12 }, (_, i) => `<circle cx="${(100 + 50 * Math.cos((i * Math.PI) / 6)).toFixed(1)}" cy="${(74 + 46 * Math.sin((i * Math.PI) / 6)).toFixed(1)}" r="19" fill="${i % 2 ? c.accent : mix(c.accent, '#000000', 0.14)}"/>`).join('')}`,
    body: `${feet(c.dark)}<path d="M60 158q0-44 40-44t40 44q0 44-40 44t-40-44z" fill="${c.main}"/><path d="M78 164q0-28 22-28t22 28q0 32-22 32t-22-32z" fill="${c.light}"/>${arms(c, c.main, 144, 64)}`,
    head: `<circle cx="64" cy="42" r="13" fill="${c.main}"/><circle cx="136" cy="42" r="13" fill="${c.main}"/><circle cx="100" cy="76" r="44" fill="${c.main}"/><ellipse cx="100" cy="95" rx="23" ry="16" fill="${c.light}"/><path d="M92 84h16l-8 9z" fill="${c.dark}"/>`,
    face: { y: 70, gap: 20, r: 10.500, mouth: 28 }, wear: { top: 34, eyeY: 70, gap: 20, neck: 116, side: 50 },
  }),
  fighter: (c) => {
    const s = c.skin, sd = mix(s, '#000000', 0.18), hc = c.hairColour, fist = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="${s}"/><path d="M${x - 11} ${y + (c.up ? 12 : -13)}h22" stroke="${c.accent}" stroke-width="8" stroke-linecap="round"/>`;
    return {
      back: `<path d="M100 0q16 22 34 26 26 8 26 40 26 26 16 62 12 34-10 72H34q-22-38-10-72-10-36 16-62 0-32 26-40 18-4 34-26z" fill="${c.accent}" opacity="${c.up ? 0.34 : 0.16}"/><path d="M58 70Q34 62 30 44q14 6 22 4-8-14-4-28 12 14 22 14l4-20 22 16 14-22 10 24 22-12 0 22q12-2 22-10 0 18-10 28 10 0 20-6-6 20-26 26z" fill="${hc}"/>`,
      body: `${feet(c.dark, 21)}<path d="M66 156h30l-4 42H68zM134 156h-30l4 42h24z" fill="${c.main}"/><path d="M64 130q0-16 36-16t36 16l2 40q-38 10-76 0z" fill="${c.main}"/><path d="M84 114l16 26 16-26q-16-4-32 0z" fill="${c.light}"/><path d="M62 156l76-4v12l-76 5z" fill="${c.accent}"/><path d="M104 126l-15 19h11l-7 17 20-23h-12l9-13z" fill="${c.accent}" stroke="${c.dark}" stroke-width="2" stroke-linejoin="round"/>${arms(c, c.main, 136, 64)}${fist(c.up ? 37 : 52, c.up ? 96 : 170)}${fist(c.up ? 163 : c.mood === 'think' ? 126 : 148, c.up ? 96 : c.mood === 'think' ? 110 : 170)}`,
      head: `<circle cx="53" cy="78" r="9" fill="${sd}"/><circle cx="147" cy="78" r="9" fill="${sd}"/><path d="M54 72q0-42 46-42t46 42q0 48-46 48T54 72z" fill="${s}"/><path d="M52 72q-6-40 48-44 54 4 48 44l-13-20-9 12-12-19-13 17-13-17-12 19-10-12z" fill="${hc}"/><path d="M96 14l8-14 8 20-6 22z" fill="${c.accent}"/>`,
      face: { y: 80, gap: 20, r: 9.500, mouth: 19, cheek: '#e8604c' }, wear: { top: 26, eyeY: 80, gap: 20, neck: 113, side: 50 },
    };
  },
  runner: (c) => {
    const spot = (l) => l.map(([x, y, r = 4]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.8}" fill="${c.dark}" opacity=".75"/>`).join('');
    const shoe = (x) => `<path d="M${x - 20} 206q-2-18 12-18h12q4 8 16 10 6 2 4 8z" fill="${c.accent}"/><path d="M${x - 21} 205h46v6h-46z" fill="#fff"/><path d="M${x - 3} 191l8 7" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
    return {
      back: `<path d="M134 182q50 2 46-48-1-18-14-22" stroke="${c.main}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M172 118q-2-4-6-6M180 140l-13-2M176 158l-12-6" stroke="${c.dark}" stroke-width="7" stroke-linecap="round"/>`,
      body: `<path d="M80 176v18M120 176v18" stroke="${c.main}" stroke-width="17"/>${shoe(76)}${shoe(122)}<path d="M62 154q0-42 38-42t38 42q0 38-38 38t-38-38z" fill="${c.main}"/><path d="M80 158q0-28 20-28t20 28q0 30-20 30t-20-30z" fill="${c.light}"/>${spot([[69, 146], [71, 162], [131, 146], [129, 162], [76, 176], [124, 176]])}${arms(c, c.main, 140, 64)}`,
      head: `<circle cx="62" cy="42" r="15" fill="${c.main}"/><circle cx="138" cy="42" r="15" fill="${c.main}"/><circle cx="62" cy="43" r="7" fill="${c.dark}"/><circle cx="138" cy="43" r="7" fill="${c.dark}"/><ellipse cx="100" cy="77" rx="49" ry="43" fill="${c.main}"/>${spot([[60, 84], [58, 96, 3], [140, 84], [142, 96, 3], [100, 63, 3], [92, 68, 2.500], [108, 68, 2.500]])}<ellipse cx="100" cy="99" rx="25" ry="17" fill="${c.light}"/><path d="M84 82q-3 14 0 24M116 82q3 14 0 24" stroke="${DARK}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M93 90h14l-7 7z" fill="${DARK}"/><path d="M55 58q45-22 90 0l2 12q-47-22-94 0z" fill="${c.accent}"/><path d="M146 62l22-8-6 12 10 8-26-3z" fill="${c.accent}"/>`,
      face: { y: 78, gap: 22, r: 10, mouth: 25 }, wear: { top: 36, eyeY: 78, gap: 22, neck: 116, side: 52 },
    };
  },
  weaver: (c) => {
    const s = c.skin, thread = (d, w = 2.500) => `<path d="${d}" stroke="${c.light}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    return {
      back: `${c.up ? thread('M163 94L198 2', 4) : ''}<path d="M46 80q0-58 54-58t54 58q2 32-14 50H60Q44 112 46 80z" fill="${c.dark}"/>`,
      body: `${feet(c.accent, 20)}<path d="M72 160h23l-3 38H74zM128 160h-23l3 38h18z" fill="${c.dark}"/><path d="M66 128q0-14 34-14t34 14l3 40q-37 10-74 0z" fill="${c.main}"/>${thread('M70 130q30 14 60 0M68 146q32 14 64 0M100 118v52M84 118l-8 50M116 118l8 50')}<path d="M64 162q36 10 72 0v10q-36 10-72 0z" fill="${c.accent}"/><circle cx="100" cy="171" r="9" fill="${c.light}" stroke="${c.dark}" stroke-width="3"/><path d="M94 169h12M94 173h12" stroke="${c.dark}" stroke-width="2"/>${arms(c, c.main, 136, 64)}<circle cx="${c.up ? 37 : 52}" cy="${c.up ? 96 : 170}" r="10" fill="${c.accent}"/><circle cx="${c.up ? 163 : c.mood === 'think' ? 126 : 148}" cy="${c.up ? 96 : c.mood === 'think' ? 110 : 170}" r="10" fill="${c.accent}"/>`,
      head: `<path d="M48 76q0-52 52-52t52 52q0 46-52 46T48 76z" fill="${c.main}"/><path d="M62 82q0-34 38-34t38 34q0 36-38 36T62 82z" fill="${s}"/><path d="M63 74q4-28 37-28t37 28q-8-14-22-15-18 10-34 1-12 2-18 14z" fill="${c.hairColour}"/><path d="M50 50q50-20 100 0" stroke="${c.dark}" stroke-width="6" fill="none"/><circle cx="82" cy="40" r="13" fill="${c.light}" stroke="${c.accent}" stroke-width="5"/><circle cx="118" cy="40" r="13" fill="${c.light}" stroke="${c.accent}" stroke-width="5"/><path d="M76 44l8-9M112 44l8-9" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
      face: { y: 82, gap: 18, r: 9, mouth: 18, cheek: '#e8604c' }, wear: { top: 24, eyeY: 82, gap: 18, neck: 113, side: 52 },
    };
  },
};
