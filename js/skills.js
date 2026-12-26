// Question makers. Each skill builds an endless supply of questions, with no AI and no internet.
//
// Every wrong answer can carry a short "why": a kind note about the likely mix-up, shown only if the child picks it.
// That idea comes from Oppia (see CREDITS.md). Every question also has three hints that get stronger, an idea from OATutor.
//
// The early-years makers grew out of Zion's app; the calm step-by-step hints grew out of Daniel's app.
import { makeRng, int, pick, shuffle } from './util.js';
import { examSkills } from './exam.js';

/* ---------- things the child likes: used inside the questions ---------- */
export const INTERESTS = {
  football: { e: '⚽', en: ['ball', 'balls'], fr: ['ballon', 'ballons'], name: { en: 'Football', fr: 'Football' } },
  dinosaurs: { e: '🦕', en: ['dinosaur', 'dinosaurs'], fr: ['dinosaure', 'dinosaures'], name: { en: 'Dinosaurs', fr: 'Dinosaures' } },
  space: { e: '🚀', en: ['rocket', 'rockets'], fr: ['fusée', 'fusées'], name: { en: 'Space', fr: 'Espace' } },
  animals: { e: '🐶', en: ['puppy', 'puppies'], fr: ['chiot', 'chiots'], name: { en: 'Animals', fr: 'Animaux' } },
  cooking: { e: '🧁', en: ['cake', 'cakes'], fr: ['gâteau', 'gâteaux'], name: { en: 'Cooking', fr: 'Cuisine' } },
  music: { e: '🥁', en: ['drum', 'drums'], fr: ['tambour', 'tambours'], name: { en: 'Music', fr: 'Musique' } },
  cars: { e: '🚗', en: ['car', 'cars'], fr: ['voiture', 'voitures'], name: { en: 'Cars', fr: 'Voitures' } },
  sea: { e: '🐠', en: ['fish', 'fish'], fr: ['poisson', 'poissons'], name: { en: 'The sea', fr: 'La mer' } },
  art: { e: '🖍️', en: ['crayon', 'crayons'], fr: ['crayon', 'crayons'], name: { en: 'Drawing', fr: 'Dessin' } },
  books: { e: '📚', en: ['book', 'books'], fr: ['livre', 'livres'], name: { en: 'Stories', fr: 'Histoires' } },
};
const PEOPLE = ['Ama', 'Leo', 'Nour', 'Kofi', 'Mia', 'Tom', 'Aya', 'Sam', 'Inès', 'Ben'];

const SIGNED = new Set(['negatives', 'logs', 'vectors', 'systems', 'affine', 'derivatives', 'sequences']);
/** Topics where the answer may be below zero. */
export const canBeNegative = (id) => SIGNED.has(id);

export const SUBJECTS = {
  maths: { en: 'Maths practice', fr: 'Exercices de maths', icon: '➗' },
  reading: { en: 'Reading and words', fr: 'Lecture et mots', icon: '📖' },
  physics: { en: 'Physics and chemistry practice', fr: 'Exercices de physique-chimie', icon: '⚛️' },
  world: { en: 'Science and world', fr: 'Sciences et monde', icon: '🔬' },
};

const NUM = {
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
  fr: ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'],
};
const HEX = { red: '#d93a45', blue: '#2f6fe0', yellow: '#f5c518', green: '#2c9c5e', orange: '#f28020', purple: '#8a4fd0', pink: '#f277b0', brown: '#855127' };
const COLOUR = { red: 'rouge', blue: 'bleu', yellow: 'jaune', green: 'vert', orange: 'orange', purple: 'violet', pink: 'rose', brown: 'marron' };
const SHAPE = { circle: 'cercle', square: 'carré', triangle: 'triangle', star: 'étoile', rectangle: 'rectangle', heart: 'cœur', diamond: 'losange', oval: 'ovale' };

/* ---------- helpers ---------- */
const L = (c, en, fr) => (c.lang === 'fr' ? fr : en);
const fmt = (c, n) => {
  const [a, b] = String(Math.abs(n)).split('.');
  const whole = a.replace(/\B(?=(\d{3})+$)/g, c.lang === 'fr' ? '\u202f' : ',');
  return (n < 0 ? '−' : '') + whole + (b ? (c.lang === 'fr' ? ',' : '.') + b : '');
};
const round = (n, d = 4) => Number(n.toFixed(d));
const de = (w) => (/^[aeiouéèêh]/i.test(w) ? "d'" : 'de ') + w;
const things = (c, n) => INTERESTS[c.interest][c.lang][n > 1 || (n === 0 && c.lang === 'en') ? 1 : 0];

const T = (text, extra) => ({ id: 't:' + text, text: String(text), ...extra });
const E = (emoji, say) => ({ id: 'e:' + emoji, emoji, say });
const S = (shape, colour, c) => ({ id: `s:${shape}:${colour}`, shape, hex: HEX[colour], say: L(c, `${colour} ${shape}`, `${SHAPE[shape]} ${COLOUR[colour]}`) });

/** Put the right answer among wrong ones, in a random order, with no duplicates. */
function options(c, right, wrong, max = 4) {
  const count = Math.min(c.choices, max);
  const seen = new Set([right.id]);
  const out = [];
  // Wrong answers that explain a real mix-up go first; fillers follow.
  for (const w of wrong.filter((x) => x.why).concat(shuffle(c.rng, wrong.filter((x) => !x.why)))) {
    if (out.length >= count - 1) break;
    if (!seen.has(w.id)) { seen.add(w.id); out.push(w); }
  }
  const list = shuffle(c.rng, [right, ...out]);
  return { options: list, answer: list.indexOf(right) };
}

/** A question whose answer is a number. wrong: [[number, why], ...]. */
function numberQ(c, q, answer, wrong = [], o = {}) {
  const { unit = '', before = '', step = 1, min = 0 } = o;
  const show = (n) => before + fmt(c, round(n)) + unit;
  const opt = (n, why) => ({ ...T(show(n)), why });
  const list = wrong.filter(([n]) => Number.isFinite(n) && round(n) !== round(answer) && n >= min).map(([n, why]) => opt(n, why));
  for (const k of shuffle(c.rng, [1, -1, 2, -2, 3, -3, 4, 5])) if (answer + k * step >= min) list.push(opt(answer + k * step));
  return { ...q, ...options(c, opt(answer), list), number: round(answer) };
}

/** Pick from a fixed list without the same item coming straight back. */
const from = (c, list) => list[Math.floor(c.rng() * list.length)];
const upTo = (c, table) => table.filter((r) => r.lv <= c.level && r.lv >= c.level - 1);

/** Questions written as a list: [level, question, right, [wrong...], hint, because]. */
function listQ(c, rows) {
  const table = rows.filter((r) => r[0] <= c.level && r[0] >= c.level - 1);
  const [, title, right, wrong, hint, because] = from(c, table);
  return { key: title + right, title, hints: [hint, L(c, 'Cross out the answers you know are wrong. What is left?', 'Barre les réponses que tu sais fausses. Que reste-t-il ?'), because], solution: because, ...options(c, T(right), wrong.map((w) => T(w))) };
}

/* ---------- word tables ---------- */
const SOUNDS = { s: 'sss', a: 'ah', t: 'tuh', p: 'puh', i: 'ih', n: 'nnn', m: 'mmm', d: 'duh', g: 'guh', o: 'aw', c: 'kuh', h: 'huh', e: 'eh', u: 'uh', f: 'fff', b: 'buh', r: 'rrr', l: 'lll' };
const FIRST = {
  en: [['s', 'sun', '☀️'], ['a', 'apple', '🍎'], ['t', 'tiger', '🐯'], ['p', 'pig', '🐷'], ['n', 'nut', '🥜'], ['m', 'moon', '🌙'], ['d', 'dog', '🐶'], ['g', 'goat', '🐐'], ['o', 'octopus', '🐙'], ['c', 'cat', '🐱'], ['h', 'hat', '🎩'], ['e', 'egg', '🥚'], ['u', 'umbrella', '☂️'], ['f', 'fish', '🐟'], ['b', 'bus', '🚌'], ['l', 'lion', '🦁'], ['r', 'rocket', '🚀']],
  fr: [['s', 'soleil', '☀️'], ['a', 'ananas', '🍍'], ['t', 'tortue', '🐢'], ['p', 'poisson', '🐟'], ['n', 'nuage', '☁️'], ['m', 'maison', '🏠'], ['d', 'dauphin', '🐬'], ['g', 'gâteau', '🎂'], ['o', 'ours', '🐻'], ['c', 'canard', '🦆'], ['b', 'banane', '🍌'], ['é', 'éléphant', '🐘'], ['f', 'fleur', '🌷'], ['l', 'lion', '🦁'], ['r', 'renard', '🦊'], ['v', 'voiture', '🚗']],
};
const BLEND = {
  en: [['c-a-t', '🐱'], ['d-o-g', '🐶'], ['s-u-n', '☀️'], ['p-i-g', '🐷'], ['h-a-t', '🎩'], ['b-u-s', '🚌'], ['b-e-d', '🛏️'], ['h-e-n', '🐔'], ['f-o-x', '🦊'], ['b-a-t', '🦇'], ['w-e-b', '🕸️'], ['c-u-p', '🥤'], ['v-a-n', '🚐'], ['f-i-sh', '🐟'], ['sh-i-p', '🚢'], ['f-r-o-g', '🐸'], ['s-t-ar', '⭐'], ['d-r-u-m', '🥁']],
  fr: [['mo-to', '🏍️'], ['ro-bot', '🤖'], ['ba-na-ne', '🍌'], ['to-ma-te', '🍅'], ['la-pin', '🐰'], ['sou-ris', '🐭'], ['pan-da', '🐼'], ['che-val', '🐴'], ['ta-xi', '🚕'], ['ca-na-pé', '🛋️'], ['ci-tron', '🍋'], ['vé-lo', '🚲'], ['gi-ra-fe', '🦒']],
};
const RHYME = {
  en: [['cat', 'hat', 'dog', 'sun', 'pen'], ['fish', 'dish', 'frog', 'cake', 'tree'], ['moon', 'spoon', 'star', 'milk', 'ball'], ['bee', 'tree', 'bug', 'leaf', 'nut'], ['house', 'mouse', 'horse', 'door', 'roof'], ['cake', 'lake', 'cook', 'bread', 'king'], ['light', 'night', 'lamp', 'late', 'long'], ['bear', 'chair', 'beard', 'near', 'bird'], ['boat', 'goat', 'boot', 'bag', 'bat'], ['rain', 'train', 'run', 'cloud', 'ran']],
  fr: [['maison', 'poisson', 'jardin', 'porte', 'lune'], ['bateau', 'gâteau', 'banane', 'poire', 'mer'], ['lapin', 'sapin', 'carotte', 'lampe', 'chat'], ['souris', 'tapis', 'fromage', 'rat', 'livre'], ['orange', 'mésange', 'citron', 'pomme', 'olive'], ['nuage', 'fromage', 'pluie', 'neige', 'ciel'], ['fille', 'chenille', 'garçon', 'feuille', 'fil'], ['lion', 'avion', 'loup', 'tigre', 'train']],
};
// [level, sentence with ___, right, [wrong], why]
const HOMOPHONES = {
  en: [
    [1, 'I can ___ the sea.', 'see', ['sea'], '"See" is what your eyes do. "Sea" is the water.'],
    [1, 'I have ___ hands.', 'two', ['too', 'to'], '"Two" is the number 2.'],
    [1, 'Come over ___ and sit down.', 'here', ['hear'], '"Here" is a place. "Hear" has "ear" inside it.'],
    [2, '___ dog is very friendly. It belongs to them.', 'Their', ['There', "They're"], '"Their" means it belongs to them.'],
    [2, 'Look over ___! A rainbow!', 'there', ['their', "they're"], '"There" is a place. It has "here" inside it.'],
    [2, 'Can I come ___?', 'too', ['to', 'two'], '"Too" means "as well".'],
    [2, 'I hope ___ coming to the match.', "you're", ['your'], '"You\'re" is short for "you are". Try saying "you are" in the sentence.'],
    [3, 'The dog wagged ___ tail.', 'its', ["it's"], '"It\'s" always means "it is" or "it has". Here the tail belongs to the dog, so use "its".'],
    [3, 'I do not know ___ it will rain.', 'whether', ['weather'], '"Whether" means "if". "Weather" is sun, rain and wind.'],
    [3, '___ bag is this?', 'Whose', ["Who's"], '"Who\'s" means "who is". "Whose" asks who owns it.'],
    [3, 'We walked ___ the park.', 'through', ['threw'], '"Threw" is what you did with a ball. "Through" means in one side and out the other.'],
  ],
  fr: [
    [1, 'Léa ___ un chat.', 'a', ['à'], 'Essaie « avait » : « Léa avait un chat ». Ça marche, donc c\'est « a ».'],
    [1, 'Je vais ___ l\'école.', 'à', ['a'], 'Essaie « avait » : « je vais avait l\'école ». Ça ne marche pas, donc c\'est « à ».'],
    [1, 'Le chat ___ noir.', 'est', ['et'], 'Essaie « était » : « le chat était noir ». Ça marche, donc c\'est « est ».'],
    [1, 'Une pomme ___ une poire.', 'et', ['est'], '« Et » veut dire « et puis ».'],
    [2, 'Les enfants ___ contents.', 'sont', ['son'], 'Essaie « étaient » : ça marche, donc c\'est « sont ».'],
    [2, 'Il cherche ___ sac.', 'son', ['sont'], 'Le sac est à lui : on écrit « son ».'],
    [2, 'Ils ___ faim.', 'ont', ['on'], 'Essaie « avaient » : ça marche, donc c\'est « ont ».'],
    [2, '___ joue dehors.', 'On', ['Ont'], 'Essaie « il » : « il joue dehors ». Ça marche, donc c\'est « on ».'],
    [3, '___ habites-tu ?', 'Où', ['Ou'], 'On parle d\'un lieu, donc « où » prend un accent.'],
    [3, 'Il ___ lave les mains.', 'se', ['ce'], '« Se » est devant un verbe : se laver.'],
    [3, '___ livre est à moi.', 'Ce', ['Se'], '« Ce » montre une chose : ce livre-là.'],
    [3, 'Prends ___ manteau, il fait froid !', 'ton', ["t'ont"], 'Le manteau est à toi : on écrit « ton ».'],
  ],
};
const WORDS = {
  en: { noun: ['table', 'river', 'teacher', 'apple', 'school', 'garden'], verb: ['jump', 'write', 'sing', 'eat', 'climb', 'carry'], adjective: ['happy', 'tall', 'purple', 'noisy', 'soft', 'brave'], adverb: ['slowly', 'quietly', 'happily', 'often', 'carefully'] },
  fr: { nom: ['table', 'rivière', 'école', 'pomme', 'jardin', 'cahier'], verbe: ['sauter', 'écrire', 'chanter', 'manger', 'grimper', 'porter'], adjectif: ['heureux', 'grand', 'violet', 'bruyant', 'doux', 'courageux'], adverbe: ['lentement', 'doucement', 'souvent', 'joyeusement', 'prudemment'] },
};
const CLASS_HELP = {
  en: { noun: 'A noun names a person, place or thing.', verb: 'A verb is something you do.', adjective: 'An adjective describes a thing: what is it like?', adverb: 'An adverb tells how, when or how often something is done.' },
  fr: { nom: 'Un nom désigne une personne, un lieu ou une chose.', verbe: "Un verbe, c'est une action.", adjectif: "Un adjectif dit comment est une chose.", adverbe: 'Un adverbe dit comment ou quand on fait quelque chose.' },
};
// [level, singular, plural, [wrong], rule]
const PLURALS = {
  en: [[1, 'cat', 'cats', ['cates', 'cat'], 'Most words just add "s".'], [1, 'book', 'books', ['bookes', 'bookies'], 'Most words just add "s".'], [1, 'bus', 'buses', ['buss', 'busies'], 'Words ending in s, x, ch or sh add "es".'], [2, 'fox', 'foxes', ['foxs', 'foxies'], 'Words ending in s, x, ch or sh add "es".'], [2, 'baby', 'babies', ['babys', 'babyes'], 'A consonant then "y": change "y" to "ies".'], [2, 'toy', 'toys', ['toies', 'toyes'], 'A vowel before the "y": just add "s".'], [3, 'child', 'children', ['childs', 'childrens'], 'Some words change in their own way. This one you learn by heart.'], [3, 'leaf', 'leaves', ['leafs', 'leafes'], 'Many words ending in "f" change to "ves".'], [3, 'mouse', 'mice', ['mouses', 'mices'], 'Some words change in their own way. This one you learn by heart.'], [3, 'foot', 'feet', ['foots', 'feets'], 'Some words change in their own way. This one you learn by heart.']],
  fr: [[1, 'un chat', 'des chats', ['des chat', 'des chates'], 'Le plus souvent, on ajoute « s ».'], [1, 'une fleur', 'des fleurs', ['des fleur', 'des fleurx'], 'Le plus souvent, on ajoute « s ».'], [1, 'un livre', 'des livres', ['des livre', 'des livrex'], 'Le plus souvent, on ajoute « s ».'], [2, 'un gâteau', 'des gâteaux', ['des gâteaus', 'des gâteau'], 'Les noms en « eau » prennent un « x ».'], [2, 'un cheval', 'des chevaux', ['des chevals', 'des chevales'], 'Beaucoup de noms en « al » font « aux ».'], [2, 'une souris', 'des souris', ['des souriss', 'des sourisses'], 'Un nom qui finit déjà par « s » ne change pas.'], [3, 'un bijou', 'des bijoux', ['des bijous', 'des bijou'], 'Bijou fait partie des sept noms en « ou » qui prennent un « x ».'], [3, 'un nez', 'des nez', ['des nezs', 'des nezx'], 'Un nom qui finit par « z » ne change pas.'], [3, 'un œil', 'des yeux', ['des œils', 'des œil'], 'Ce mot change complètement. On l\'apprend par cœur.']],
};
const PUNCT = {
  en: [[1, 'Which sentence is written correctly?', 'My dog is brown.', ['my dog is brown.', 'My dog is brown'], 'A sentence starts with a capital letter and ends with a full stop.', 'It starts with a capital letter and ends with a full stop.'], [1, 'Which mark ends a question?', '?', ['.', ','], 'Think about "How are you".', 'A question ends with a question mark.'], [2, 'Which sentence is a question?', 'Where is my coat?', ['Put on your coat.', 'What a nice coat!'], 'A question wants an answer.', '"Where is my coat?" asks for an answer.'], [2, 'Where does the comma go?', 'I like apples, pears and plums.', ['I like, apples pears and plums.', 'I like apples pears, and, plums.'], 'Commas split up the things in a list.', 'The comma goes between the things in the list.'], [2, 'Which word always needs a capital letter?', 'Monday', ['table', 'summer'], 'Names of people, places, days and months.', 'Days of the week are names, so they get a capital letter.'], [3, 'Which one means "the ball of the boy"?', "the boy's ball", ['the boys ball', "the boys ball's"], 'The apostrophe goes after the owner.', 'The boy owns the ball, so: boy + \'s.'], [3, 'What is the short way to write "do not"?', "don't", ['dont', "do'nt"], 'The apostrophe takes the place of the missing letter.', 'The "o" of "not" is missing, so the apostrophe goes there.'], [3, 'Which one uses speech marks correctly?', '"Hello," said Mia.', ['Hello, "said Mia."', '"Hello, said Mia."'], 'Speech marks go around only the words that are spoken.', 'Mia only says "Hello", so only that goes inside.']],
  fr: [[1, 'Quelle phrase est bien écrite ?', 'Mon chien est brun.', ['mon chien est brun.', 'Mon chien est brun'], 'Une phrase commence par une majuscule et finit par un point.', 'Elle commence par une majuscule et finit par un point.'], [1, 'Quel signe finit une question ?', '?', ['.', ','], 'Pense à « Comment vas-tu ».', "Une question finit par un point d'interrogation."], [2, 'Quelle phrase est une question ?', 'Où est mon manteau ?', ['Mets ton manteau.', 'Quel beau manteau !'], 'Une question attend une réponse.', '« Où est mon manteau ? » attend une réponse.'], [2, 'Où va la virgule ?', "J'aime les pommes, les poires et les prunes.", ["J'aime, les pommes les poires et les prunes.", "J'aime les pommes les poires, et, les prunes."], 'La virgule sépare les choses dans une liste.', 'La virgule va entre les choses de la liste.'], [3, 'Quel mot prend toujours une majuscule ?', 'Paris', ['lundi', 'été'], 'Les noms propres prennent une majuscule.', 'Paris est un nom propre. En français, les jours n\'ont pas de majuscule.'], [3, 'Quelle phrase est à la forme négative ?', 'Je ne mange pas de pain.', ['Je mange du pain.', 'Je mange beaucoup de pain.'], 'Cherche « ne … pas ».', '« Ne … pas » entoure le verbe : la phrase est négative.']],
};
const LIVING = {
  en: [[1, 'Which one is a living thing?', 'a tree', ['a stone', 'a chair', 'a cup'], 'Living things grow and need water.', 'A tree grows, needs water and makes new trees.'], [1, 'What do plants need to grow?', 'light and water', ['toys and sweets', 'shoes', 'music'], 'Think about where you put a plant pot at home.', 'Plants use light, water and air to make their food.'], [1, 'Which animal lays eggs?', 'a hen', ['a dog', 'a cow', 'a horse'], 'Birds do this.', 'A hen is a bird, and birds lay eggs.'], [2, 'Which animal is a mammal?', 'a whale', ['a shark', 'an eagle', 'a frog'], 'Mammal babies drink milk from their mother.', 'A whale breathes air and feeds its baby milk, so it is a mammal.'], [2, 'How many legs does an insect have?', '6', ['4', '8', '10'], 'Think of an ant.', 'Insects have 6 legs. Spiders have 8, so spiders are not insects.'], [2, 'Which part of a plant takes in water from the soil?', 'the roots', ['the flower', 'the leaves', 'the fruit'], 'It is under the ground.', 'Roots grow in the soil and drink up the water.'], [2, 'What does a herbivore eat?', 'plants', ['meat only', 'stones', 'other animals'], 'Think of a cow or a rabbit.', 'Herbivores eat plants. Carnivores eat meat.'], [3, 'What pumps blood around your body?', 'the heart', ['the lungs', 'the stomach', 'the brain'], 'You can feel it beat.', 'The heart is a muscle that pushes blood all around the body.'], [3, 'What gas do we need to breathe in to stay alive?', 'oxygen', ['helium', 'steam', 'carbon dioxide'], 'It is part of the air, and plants give it out in the light.', 'Our bodies need oxygen from the air.'], [3, 'In a food chain, what does a plant do?', 'It makes its own food', ['It hunts', 'It eats insects first', 'It eats soil'], 'Plants use sunlight.', 'Plants use sunlight to make food, so they start most food chains.']],
  fr: [[1, 'Lequel est vivant ?', 'un arbre', ['une pierre', 'une chaise', 'une tasse'], "Un être vivant grandit et a besoin d'eau.", "Un arbre grandit, a besoin d'eau et fait de nouveaux arbres."], [1, 'De quoi une plante a-t-elle besoin pour pousser ?', "de lumière et d'eau", ['de jouets', 'de chaussures', 'de musique'], 'Où pose-t-on un pot de fleurs à la maison ?', "Une plante utilise la lumière, l'eau et l'air pour fabriquer sa nourriture."], [1, 'Quel animal pond des œufs ?', 'la poule', ['le chien', 'la vache', 'le cheval'], 'Les oiseaux font cela.', 'La poule est un oiseau, et les oiseaux pondent des œufs.'], [2, 'Quel animal est un mammifère ?', 'la baleine', ['le requin', "l'aigle", 'la grenouille'], 'Les petits des mammifères boivent le lait de leur mère.', "La baleine respire de l'air et allaite son petit : c'est un mammifère."], [2, 'Combien de pattes a un insecte ?', '6', ['4', '8', '10'], 'Pense à une fourmi.', "Un insecte a 6 pattes. L'araignée en a 8 : ce n'est pas un insecte."], [2, "Quelle partie de la plante prend l'eau dans le sol ?", 'les racines', ['la fleur', 'les feuilles', 'le fruit'], "C'est sous la terre.", "Les racines sont dans le sol et boivent l'eau."], [2, 'Que mange un herbivore ?', 'des plantes', ['seulement de la viande', 'des pierres', "d'autres animaux"], 'Pense à une vache ou à un lapin.', 'Un herbivore mange des plantes. Un carnivore mange de la viande.'], [3, 'Quel organe envoie le sang dans tout le corps ?', 'le cœur', ['les poumons', "l'estomac", 'le cerveau'], 'Tu peux le sentir battre.', 'Le cœur est un muscle qui pousse le sang dans tout le corps.'], [3, 'De quel gaz avons-nous besoin pour vivre ?', "l'oxygène", ["l'hélium", 'la vapeur', 'le gaz carbonique'], "Il est dans l'air.", "Notre corps a besoin de l'oxygène de l'air."], [3, 'Dans une chaîne alimentaire, que fait la plante ?', 'Elle fabrique sa nourriture', ['Elle chasse', "Elle mange d'abord des insectes", 'Elle mange la terre'], 'La plante utilise le soleil.', "La plante utilise la lumière du soleil : elle commence presque toutes les chaînes alimentaires."]],
};
const PLANET = {
  en: [[1, 'What do we see in the sky in the day that gives us light?', 'the Sun', ['the Moon', 'a lamp', 'a cloud'], 'It is very hot and bright.', 'The Sun gives us light and heat.'], [1, 'What is ice?', 'frozen water', ['cold sand', 'glass', 'salt'], 'What happens when it melts?', 'When water gets very cold it freezes and turns into ice.'], [1, 'Which one floats on water?', 'a wooden stick', ['a stone', 'a coin', 'a key'], 'Which one have you seen on top of a river?', 'Wood is light for its size, so most wood floats.'], [2, 'What does water turn into when it boils?', 'steam', ['ice', 'snow', 'smoke'], 'Watch a pot of hot water.', 'Heat changes liquid water into a gas. We call it steam, or water vapour.'], [2, 'Which planet do we live on?', 'Earth', ['Mars', 'Venus', 'Jupiter'], 'It has oceans and air we can breathe.', 'We live on Earth, the third planet from the Sun.'], [2, 'Which one is a solid?', 'a brick', ['milk', 'air', 'steam'], 'A solid keeps its own shape.', 'A brick keeps its shape. Milk flows, and air and steam spread out.'], [2, 'Which one uses electricity?', 'a fridge', ['a candle', 'a spoon', 'a bicycle'], 'Which one has a plug?', 'A fridge needs electricity to stay cold.'], [3, 'Why do we have day and night?', 'The Earth spins', ['The Sun switches off', 'Clouds cover the Sun', 'The Moon blocks the Sun'], 'Think of a spinning ball with a torch on one side.', 'The Earth turns once a day. When our side faces the Sun, it is day.'], [3, 'What force pulls things down to the ground?', 'gravity', ['friction', 'magnetism', 'electricity'], 'It is why a ball comes back down.', 'Gravity pulls everything towards the Earth.'], [3, 'About how long does the Earth take to go around the Sun?', 'one year', ['one day', 'one month', 'one week'], 'It is the time between two birthdays.', 'One trip around the Sun takes a year, about 365 days.']],
  fr: [[1, 'Qu\'est-ce qui nous éclaire dans le ciel le jour ?', 'le Soleil', ['la Lune', 'une lampe', 'un nuage'], "C'est très chaud et très brillant.", 'Le Soleil nous donne la lumière et la chaleur.'], [1, "Qu'est-ce que la glace ?", "de l'eau gelée", ['du sable froid', 'du verre', 'du sel'], 'Que se passe-t-il quand elle fond ?', "Quand l'eau devient très froide, elle gèle et devient de la glace."], [1, "Lequel flotte sur l'eau ?", 'un bâton en bois', ['une pierre', 'une pièce', 'une clé'], 'Lequel as-tu déjà vu flotter sur une rivière ?', 'Le bois est léger pour sa taille : presque tous les bois flottent.'], [2, "Que devient l'eau quand elle bout ?", 'de la vapeur', ['de la glace', 'de la neige', 'de la fumée'], "Regarde une casserole d'eau chaude.", "La chaleur change l'eau liquide en gaz : la vapeur d'eau."], [2, 'Sur quelle planète vivons-nous ?', 'la Terre', ['Mars', 'Vénus', 'Jupiter'], "Elle a des océans et de l'air.", 'Nous vivons sur la Terre, la troisième planète à partir du Soleil.'], [2, 'Lequel est un solide ?', 'une brique', ['le lait', "l'air", 'la vapeur'], 'Un solide garde sa forme.', "La brique garde sa forme. Le lait coule, l'air et la vapeur s'étalent."], [2, "Lequel utilise l'électricité ?", 'un réfrigérateur', ['une bougie', 'une cuillère', 'un vélo'], 'Lequel a une prise ?', "Le réfrigérateur a besoin d'électricité pour rester froid."], [3, 'Pourquoi y a-t-il le jour et la nuit ?', 'La Terre tourne', ["Le Soleil s'éteint", 'Les nuages cachent le Soleil', 'La Lune cache le Soleil'], 'Imagine une balle qui tourne devant une lampe.', 'La Terre fait un tour sur elle-même par jour. Quand notre côté est face au Soleil, il fait jour.'], [3, 'Quelle force attire les choses vers le sol ?', 'la gravité', ['le frottement', "l'aimant", "l'électricité"], "C'est pour cela qu'une balle retombe.", 'La gravité attire tout vers la Terre.'], [3, 'En combien de temps la Terre fait-elle le tour du Soleil ?', 'un an', ['un jour', 'un mois', 'une semaine'], "C'est le temps entre deux anniversaires.", 'Un tour du Soleil dure un an, environ 365 jours.']],
};

/* ---------- the skills ---------- */
const skill = (subject, en, fr, build, langs = ['en', 'fr']) => ({ subject, name: { en, fr }, build, langs });

// A fact the child probably knows and can build on. It must never be the question itself.
function timesClue(c, a, b) {
  if (a === 2) return L(c, `That is ${b} + ${b}.`, `C'est ${b} + ${b}.`);
  if (a < 5) return L(c, `Start with 2 × ${b} = ${2 * b}.`, `Pars de 2 × ${b} = ${2 * b}.`);
  if (a === 5) return L(c, `10 × ${b} = ${10 * b}. Now take half of that.`, `10 × ${b} = ${10 * b}. Prends-en la moitié.`);
  if (a === 10) { const n = b === 3 ? 4 : 3; return L(c, `Look: 10 × 1 = 10 and 10 × ${n} = ${n * 10}. What do you notice?`, `Regarde : 10 × 1 = 10 et 10 × ${n} = ${n * 10}. Que remarques-tu ?`); }
  return L(c, `Start with 5 × ${b} = ${5 * b}, or 10 × ${b} = ${10 * b}.`, `Pars de 5 × ${b} = ${5 * b}, ou de 10 × ${b} = ${10 * b}.`);
}

export const SKILLS = {
  /* reading and words */
  'letter-sounds': skill('reading', 'Letter sounds', 'Le son des lettres', (c) => {
    const pool = Object.keys(SOUNDS).slice(0, [6, 11, 18][c.level - 1]);
    const l = pick(c.rng, pool);
    return { key: l, title: 'Which letter makes this sound?', visual: { type: 'sound', text: SOUNDS[l] }, say: `Which letter says ${SOUNDS[l]}?`, speak: true,
      hints: [`Listen again: ${SOUNDS[l]}.`, `Say it slowly: ${SOUNDS[l]}, ${SOUNDS[l]}.`, `${SOUNDS[l]} is the letter ${l}.`], solution: `${SOUNDS[l]} is ${l}.`, ...options(c, T(l), pool.map((x) => T(x))) };
  }, ['en']),
  'first-sound': skill('reading', 'First letter', 'Première lettre', (c) => {
    const table = FIRST[c.lang].slice(0, [7, 12, 99][c.level - 1]);
    const [l, w, e] = from(c, table);
    return { key: w, title: L(c, `What letter does "${w}" start with?`, `Par quelle lettre commence « ${w} » ?`), visual: { type: 'emoji', emoji: e, label: w },
      hints: [L(c, `Say the word slowly: ${w}.`, `Dis le mot lentement : ${w}.`), L(c, 'What does your mouth do first?', 'Que fait ta bouche en premier ?'), L(c, `"${w}" starts with ${l}.`, `« ${w} » commence par ${l}.`)],
      solution: L(c, `"${w}" starts with ${l}.`, `« ${w} » commence par ${l}.`), ...options(c, T(l), table.map((x) => T(x[0]))) };
  }),
  blend: skill('reading', 'Build a word', 'Assembler un mot', (c) => {
    const all = BLEND[c.lang]; const table = all.slice(0, [6, 12, 99][c.level - 1]);
    const [w, e] = from(c, table); const parts = w.split('-'); const word = parts.join('');
    return { key: word, title: L(c, 'Put the sounds together. What is the word?', 'Assemble les morceaux. Quel est le mot ?'), visual: { type: 'tiles', items: parts }, say: parts.join(', '),
      hints: [L(c, `Say each part: ${parts.join(', ')}.`, `Dis chaque morceau : ${parts.join(', ')}.`), L(c, 'Now say them faster, with no gaps.', 'Maintenant plus vite, sans pause.'), L(c, `The word is "${word}".`, `Le mot est « ${word} ».`)],
      solution: `${parts.join(' + ')} = ${word}`, ...options(c, E(e, word), all.map((x) => E(x[1], x[0].replace(/-/g, '')))) };
  }),
  rhyme: skill('reading', 'Rhymes', 'Rimes', (c) => {
    const [w, r, ...wrong] = from(c, RHYME[c.lang].slice(0, [4, 7, 99][c.level - 1]));
    return { key: w, title: L(c, `Which word rhymes with "${w}"?`, `Quel mot rime avec « ${w} » ?`),
      hints: [L(c, 'Rhyming words sound the same at the end.', 'Deux mots qui riment finissent par le même son.'), L(c, `Say "${w}", then say each answer out loud.`, `Dis « ${w} », puis chaque réponse à voix haute.`), `${w} … ${r}`], solution: L(c, `"${w}" and "${r}" end with the same sound.`, `« ${w} » et « ${r} » finissent par le même son.`), ...options(c, T(r), wrong.map((x) => T(x))) };
  }),
  plurals: skill('reading', 'One and many', 'Singulier et pluriel', (c) => {
    const [, one, many, wrong, rule] = from(c, PLURALS[c.lang].filter((r) => r[0] <= c.level && r[0] >= c.level - 1));
    return { key: one, title: L(c, `One ${one}, two …`, `${one[0].toUpperCase() + one.slice(1)}, …`), hints: [L(c, 'Say it out loud. Which one sounds right?', 'Regarde bien la fin du mot.'), rule, L(c, `It is "${many}".`, `C'est « ${many} ».`)], solution: `${many}. ${rule}`, ...options(c, T(many), wrong.map((w) => T(w, { why: rule })), 3) };
  }),
  'word-types': skill('reading', 'Kinds of words', 'Nature des mots', (c) => {
    const W = WORDS[c.lang]; const kinds = Object.keys(W).slice(0, [2, 3, 4][c.level - 1]);
    const k = pick(c.rng, kinds); const w = pick(c.rng, W[k]); const help = CLASS_HELP[c.lang];
    return { key: w, title: L(c, `What kind of word is "${w}"?`, `Quelle est la nature du mot « ${w} » ?`), hints: [L(c, 'Can you do it? Can you touch it? Does it describe something?', 'Peut-on le faire ? Le toucher ? Décrit-il quelque chose ?'), kinds.map((x) => help[x]).join(' '), help[k]], solution: `« ${w} » : ${k}. ${help[k]}`.replace(/^« (.*) » :/, c.lang === 'fr' ? '« $1 » :' : '"$1":'), ...options(c, T(k), kinds.map((x) => T(x, x === k ? {} : { why: help[x] }))) };
  }),
  homophones: skill('reading', 'Words that sound the same', 'Homophones', (c) => {
    const [, s, right, wrong, why] = from(c, HOMOPHONES[c.lang].filter((r) => r[0] <= c.level && r[0] >= c.level - 1));
    return { key: s, title: L(c, 'Which word fits the gap?', 'Quel mot va dans le trou ?'), visual: { type: 'sentence', text: s }, say: L(c, 'Which word fits the gap?', 'Quel mot va dans le trou ?'), hints: [L(c, 'These words sound the same, but they mean different things.', 'Ces mots se disent pareil, mais ne veulent pas dire la même chose.'), why, s.replace('___', right)], solution: `${s.replace('___', right)} ${why}`, ...options(c, T(right), wrong.map((w) => T(w, { why }))) };
  }),
  punctuation: skill('reading', 'Sentences', 'Phrases', (c) => listQ(c, PUNCT[c.lang])),

  /* early maths */
  numerals: skill('maths', 'Know the numbers', 'Connaître les chiffres', (c) => {
    const max = [5, 10, 10][c.level - 1]; const n = int(c.rng, 0, max); const w = NUM[c.lang][n];
    return { key: 'n' + n, title: L(c, `Find the number ${w}`, `Trouve le nombre ${w}`), speak: true, hints: [L(c, `Listen: ${w}.`, `Écoute : ${w}.`), L(c, `Count up to ${w} on your fingers.`, `Compte jusqu'à ${w} sur tes doigts.`), `${w} = ${n}`], solution: `${w} = ${n}`, ...options(c, T(n), Array.from({ length: max + 1 }, (_, i) => T(i))) };
  }),
  counting: skill('maths', 'Counting', 'Compter', (c) => {
    const [lo, hi] = [[1, 5], [4, 10], [8, 16]][c.level - 1]; const n = int(c.rng, lo, hi); const it = INTERESTS[c.interest];
    return numberQ(c, { key: 'c' + n, title: L(c, `How many ${it.en[1]}?`, `Combien ${de(it.fr[1])} ?`), visual: { type: 'row', emoji: it.e, count: n }, hints: [L(c, 'Touch each one as you count.', 'Touche chaque objet en comptant.'), L(c, 'Count one row first, then keep going.', "Compte d'abord une ligne, puis continue."), L(c, `Count with me: ${n <= 10 ? NUM.en.slice(1, n + 1).join(', ') : `ten, then ${n - 10} more`}.`, `Compte avec moi : ${n <= 10 ? NUM.fr.slice(1, n + 1).join(', ') : `dix, puis encore ${n - 10}`}.`)], solution: L(c, `There are ${n}.`, `Il y en a ${n}.`) }, n, [[n - 1, L(c, 'Very close. Maybe one was missed. Touch each one.', 'Presque. Tu en as peut-être oublié un. Touche chaque objet.')], [n + 1, L(c, 'Very close. Maybe one was counted twice.', 'Presque. Tu en as peut-être compté un deux fois.')]]);
  }),
  'next-number': skill('maths', 'Before and after', 'Avant et après', (c) => {
    const max = [9, 20, 100][c.level - 1]; const n = int(c.rng, 1, max - 1); const before = c.level > 1 && c.rng() < 0.5; const a = before ? n - 1 : n + 1;
    return numberQ(c, { key: (before ? 'b' : 'a') + n, title: before ? L(c, `What number comes just before ${n}?`, `Quel nombre vient juste avant ${n} ?`) : L(c, `What number comes just after ${n}?`, `Quel nombre vient juste après ${n} ?`), visual: { type: 'tiles', items: before ? ['?', n, n + 1] : [n - 1, n, '?'] }, hints: [L(c, 'Say the numbers in order.', "Dis les nombres dans l'ordre."), before ? L(c, 'Go back one step.', "Recule d'un pas.") : L(c, 'Go forward one step.', "Avance d'un pas."), before ? `${a}, ${n}` : `${n}, ${a}`], solution: before ? `${a}, ${n}, ${n + 1}` : `${n - 1}, ${n}, ${a}` }, a, [[before ? n + 1 : n - 1, before ? L(c, 'That one comes after. We want the one before.', 'Celui-là vient après. On cherche celui d\'avant.') : L(c, 'That one comes before. We want the one after.', 'Celui-là vient avant. On cherche celui d\'après.')]]);
  }),
  compare: skill('maths', 'Bigger or smaller', 'Plus grand, plus petit', (c) => {
    const max = [10, 100, 1000][c.level - 1]; const small = c.level > 1 && c.rng() < 0.5; const count = c.level === 1 ? 2 : 3; const set = new Set(); while (set.size < count) set.add(int(c.rng, 0, max));
    const list = [...set]; const a = small ? Math.min(...list) : Math.max(...list);
    return { key: list.join(), title: small ? L(c, 'Which number is the smallest?', 'Quel est le plus petit nombre ?') : c.level === 1 ? L(c, 'Which number is bigger?', 'Quel nombre est le plus grand ?') : L(c, 'Which number is the biggest?', 'Quel est le plus grand nombre ?'), hints: [c.level === 1 ? L(c, 'Count up. Which one do you reach last?', 'Compte. Lequel arrive en dernier ?') : L(c, 'Which number has more digits?', 'Quel nombre a le plus de chiffres ?'), L(c, 'If they have the same number of digits, look at the first digit.', "S'ils ont autant de chiffres, regarde le premier chiffre."), L(c, `In order: ${list.slice().sort((x, y) => x - y).join(', ')}.`, `Dans l'ordre : ${list.slice().sort((x, y) => x - y).join(', ')}.`)], solution: list.slice().sort((x, y) => x - y).join(' < '), ...options(c, T(fmt(c, a)), list.map((x) => T(fmt(c, x))), 3) };
  }),
  shapes: skill('maths', 'Shapes', 'Les formes', (c) => {
    const pool = Object.keys(SHAPE).slice(0, [4, 6, 8][c.level - 1]); const s = pick(c.rng, pool); const cols = shuffle(c.rng, Object.keys(HEX).slice(0, 6));
    const clue = { circle: ['It is round, with no corners.', "Il est rond, sans coin."], square: ['It has 4 sides, all the same.', 'Il a 4 côtés égaux.'], triangle: ['It has 3 sides.', 'Il a 3 côtés.'], star: ['It has points, like in the sky.', 'Elle a des pointes, comme dans le ciel.'], rectangle: ['It has 4 corners: 2 long sides and 2 short sides.', 'Il a 4 coins : 2 grands côtés et 2 petits.'], heart: ['It means love.', "Il veut dire l'amour."], diamond: ['It looks like a square standing on one corner.', 'On dirait un carré posé sur un coin.'], oval: ['It is like an egg.', 'On dirait un œuf.'] }[s][c.lang === 'fr' ? 1 : 0];
    const name = L(c, s, SHAPE[s]);
    return { key: s, title: L(c, `Find the ${s}`, `Trouve la forme : ${name}`), speak: true, hints: [clue, L(c, 'Look at the edges with your finger.', 'Suis le bord avec ton doigt.'), L(c, `Look for the ${S(s, cols[0], c).say}.`, `Cherche : ${S(s, cols[0], c).say}.`)], solution: clue, ...options(c, S(s, cols[0], c), pool.filter((x) => x !== s).map((x, i) => S(x, cols[(i + 1) % cols.length], c))) };
  }),
  patterns: skill('maths', 'Patterns', 'Suites logiques', (c) => {
    const unit = pick(c.rng, [[[0, 1]], [[0, 0, 1], [0, 1, 1], [0, 1]], [[0, 1, 2], [0, 0, 1, 1], [0, 1, 1, 2]]][c.level - 1]);
    const cols = shuffle(c.rng, Object.keys(HEX).slice(0, 6)), shs = shuffle(c.rng, ['circle', 'square', 'triangle', 'star']); const byColour = c.rng() < 0.5;
    const tok = (u) => (byColour ? S(shs[0], cols[u], c) : S(shs[u], cols[0], c)); const seq = [...unit, ...unit, ...(unit.length === 2 ? unit : [])];
    return { key: seq.join('') + byColour + cols[0] + shs[0], title: L(c, 'What comes next?', 'Que vient ensuite ?'), visual: { type: 'pattern', items: seq.slice(0, -1).map(tok) }, hints: [L(c, 'Say the pattern out loud from the start.', 'Dis la suite à voix haute depuis le début.'), L(c, `The part that repeats has ${unit.length} pieces.`, `Le morceau qui se répète a ${unit.length} pièces.`), L(c, `It is the ${tok(seq.at(-1)).say}.`, `C'est : ${tok(seq.at(-1)).say}.`)], solution: L(c, 'The same small part repeats again and again.', 'Le même petit morceau se répète encore et encore.'), ...options(c, tok(seq.at(-1)), [0, 1, 2, 3].map(tok)) };
  }),

  /* number work */
  adding: skill('maths', 'Adding', 'Additions', (c) => {
    const [lo, hi] = [[1, 5], [4, 20], [18, 99]][c.level - 1]; const a = int(c.rng, lo, hi), b = int(c.rng, lo, hi), s = a + b; const it = INTERESTS[c.interest]; const carry = (a % 10) + (b % 10) >= 10;
    const parts = L(c, `Split ${b} into ${b - (b % 10)} and ${b % 10}.`, `Coupe ${b} en ${b - (b % 10)} et ${b % 10}.`);
    return numberQ(c, { key: `${a}+${b}`, title: `${a} + ${b} = ?`, say: L(c, `${a} plus ${b}`, `${a} plus ${b}`), visual: s <= 12 ? { type: 'sum', emoji: it.e, a, b } : null, hints: s <= 12 ? [L(c, 'Put both groups together and count them all.', 'Mets les deux groupes ensemble et compte tout.'), L(c, `Start at ${Math.max(a, b)} and count on ${Math.min(a, b)} more.`, `Pars de ${Math.max(a, b)} et avance de ${Math.min(a, b)}.`), L(c, `${Math.max(a, b)}, then ${Array.from({ length: Math.min(a, b) }, (_, i) => Math.max(a, b) + i + 1).join(', ')}.`, `${Math.max(a, b)}, puis ${Array.from({ length: Math.min(a, b) }, (_, i) => Math.max(a, b) + i + 1).join(', ')}.`)] : [L(c, 'Add the tens first, then the ones.', "Ajoute d'abord les dizaines, puis les unités."), b >= 10 && b % 10 ? parts : L(c, `Start at ${a}.`, `Pars de ${a}.`), b >= 10 && b % 10 ? `${a} + ${b - (b % 10)} = ${a + b - (b % 10)}. ${L(c, 'Now add', 'Maintenant ajoute')} ${b % 10}.` : L(c, `Start at ${a} and add ${b}.`, `Pars de ${a} et ajoute ${b}.`)], solution: `${a} + ${b} = ${s}` }, s, [[carry && s > 12 ? s - 10 : -1, L(c, 'Good adding. The ones made more than ten, so one extra ten needs to be added.', 'Bien calculé. Les unités dépassent dix : il faut ajouter une dizaine de plus.')], [Math.abs(a - b), L(c, 'That is taking away. The + sign means put together.', 'Ça, c\'est une soustraction. Le signe + veut dire mettre ensemble.')], [s - 1, L(c, 'So close. Count on again, starting with the next number.', 'Tout près. Recompte en partant du nombre suivant.')]]);
  }),
  subtracting: skill('maths', 'Taking away', 'Soustractions', (c) => {
    const [lo, hi] = [[3, 9], [10, 20], [30, 99]][c.level - 1]; const a = int(c.rng, lo, hi), b = int(c.rng, 1, c.level === 3 ? a - 5 : Math.min(a, 9)), r = a - b; const it = INTERESTS[c.interest];
    const swap = Math.abs(Math.floor(a / 10) - Math.floor(b / 10)) * 10 + Math.abs((a % 10) - (b % 10));
    return numberQ(c, { key: `${a}-${b}`, title: `${a} − ${b} = ?`, say: L(c, `${a} take away ${b}`, `${a} moins ${b}`), visual: a <= 12 ? { type: 'take', emoji: it.e, a, b } : null, hints: [L(c, `Start at ${a} and go back.`, `Pars de ${a} et recule.`), c.level === 3 && b >= 10 ? L(c, `Take away the tens first: ${a} − ${b - (b % 10)} = ${a - b + (b % 10)}.`, `Enlève d'abord les dizaines : ${a} − ${b - (b % 10)} = ${a - b + (b % 10)}.`) : L(c, `You can also count up from ${b} to ${a}.`, `Tu peux aussi compter de ${b} jusqu'à ${a}.`), L(c, `Check: what number plus ${b} makes ${a}?`, `Vérifie : quel nombre plus ${b} fait ${a} ?`)], solution: `${a} − ${b} = ${r}. ${r} + ${b} = ${a}` }, r, [[c.level === 3 && a % 10 < b % 10 ? swap : -1, L(c, 'Careful with the ones. We cannot swap them round, so we need to borrow a ten.', 'Attention aux unités. On ne peut pas les inverser : il faut emprunter une dizaine.')], [a + b, L(c, 'That is adding. The − sign means take away.', 'Ça, c\'est une addition. Le signe − veut dire enlever.')], [r + 1, L(c, 'So close. Do not count the number you start on.', 'Tout près. Ne compte pas le nombre de départ.')]]);
  }),
  'place-value': skill('maths', 'Tens and ones', 'Dizaines et unités', (c) => {
    const n = [int(c.rng, 11, 99), int(c.rng, 101, 999), int(c.rng, 1001, 9999)][c.level - 1]; const d = String(n).split('').map(Number); const i = int(c.rng, 0, d.length - 1); const v = d[i] * 10 ** (d.length - 1 - i);
    if (d[i] === 0 || d.filter((x) => x === d[i]).length > 1) return null; // the question would be unclear, so make another
    const names = L(c, ['ones', 'tens', 'hundreds', 'thousands'], ['unités', 'dizaines', 'centaines', 'milliers']); const place = names[d.length - 1 - i];
    return numberQ(c, { key: n + '/' + i, title: L(c, `In ${fmt(c, n)}, how much is the ${d[i]} worth?`, `Dans ${fmt(c, n)}, combien vaut le ${d[i]} ?`), hints: [L(c, 'Count the places from the right: ones, tens, hundreds …', 'Compte les places depuis la droite : unités, dizaines, centaines…'), L(c, `The ${d[i]} is in the ${place} place.`, `Le ${d[i]} est à la place des ${place}.`), d.map((x, k) => x * 10 ** (d.length - 1 - k)).join(' + ')], solution: `${fmt(c, n)} = ${d.map((x, k) => fmt(c, x * 10 ** (d.length - 1 - k))).join(' + ')}` }, v, [[v !== d[i] ? d[i] : -1, L(c, `That is the digit. Its place makes it worth more.`, 'Ça, c\'est le chiffre. Sa place lui donne plus de valeur.')], [v * 10], [v >= 100 ? v / 10 : v * 100]], { step: Math.max(1, v / d[i]) });
  }),
  times: skill('maths', 'Times tables', 'Tables de multiplication', (c) => {
    const a = pick(c.rng, [[2, 5, 10], [2, 3, 4, 5, 10], [3, 4, 6, 7, 8, 9]][c.level - 1]), b = int(c.rng, 2, 10), it = INTERESTS[c.interest];
    return numberQ(c, { key: `${a}x${b}`, title: `${a} × ${b} = ?`, say: L(c, `${a} times ${b}`, `${a} fois ${b}`), visual: a * b <= 30 ? { type: 'groups', emoji: it.e, a, b } : null, hints: [L(c, `${a} × ${b} means ${a} groups of ${b}.`, `${a} × ${b}, c'est ${a} groupes de ${b}.`), timesClue(c, a, b), L(c, `Count in ${b}s: ${Array.from({ length: a - 1 }, (_, i) => (i + 1) * b).join(', ')}, …`, `Compte de ${b} en ${b} : ${Array.from({ length: a - 1 }, (_, i) => (i + 1) * b).join(', ')}, …`)], solution: `${a} × ${b} = ${a * b}` }, a * b, [[a + b !== a * b ? a + b : -1, L(c, 'That is adding. The × sign means groups of.', 'Ça, c\'est une addition. Le signe × veut dire des groupes de.')], [a * (b - 1), L(c, 'One group is missing.', 'Il manque un groupe.')], [a * (b + 1), L(c, 'That is one group too many.', "C'est un groupe de trop.")]]);
  }),
  sharing: skill('maths', 'Sharing equally', 'Divisions', (c) => {
    const b = pick(c.rng, [[2, 5, 10], [2, 3, 4, 5, 10], [3, 4, 6, 7, 8, 9]][c.level - 1]), q = int(c.rng, 2, 10), a = b * q;
    return numberQ(c, { key: `${a}/${b}`, title: `${a} ÷ ${b} = ?`, say: L(c, `${a} shared by ${b}`, `${a} divisé par ${b}`), hints: [L(c, `Share ${a} ${things(c, a)} between ${b} children.`, `Partage ${a} ${things(c, a)} entre ${b} enfants.`), L(c, `Think: ${b} × what = ${a}?`, `Pense : ${b} × combien = ${a} ?`), L(c, `Count in ${b}s until you reach ${a}, and count your steps.`, `Compte de ${b} en ${b} jusqu'à ${a}, et compte tes pas.`)], solution: `${a} ÷ ${b} = ${q} (${b} × ${q} = ${a})` }, q, [[a - b, L(c, 'That is taking away once. Sharing means making equal groups.', 'Ça, c\'est une soustraction. Diviser, c\'est faire des groupes égaux.')], [q + 1, L(c, `Check it: ${b} × ${q + 1} = ${b * (q + 1)}. A little too much.`, `Vérifie : ${b} × ${q + 1} = ${b * (q + 1)}. Un peu trop.`)]], { min: 1 });
  }),
  stories: skill('maths', 'Number stories', 'Petits problèmes', (c) => {
    const who = pick(c.rng, PEOPLE), other = pick(c.rng, PEOPLE.filter((p) => p !== who)); const kind = pick(c.rng, [['add', 'sub'], ['add', 'sub', 'times'], ['times', 'share', 'two']][c.level - 1]); const big = [6, 20, 12][c.level - 1];
    const wrongOp = L(c, 'Read the story again. Is there more at the end, or less?', "Relis l'histoire. À la fin, y en a-t-il plus ou moins ?");
    const plan = L(c, 'What do you know? What do you want to find?', 'Que sais-tu ? Que cherches-tu ?');
    const draw = L(c, 'Draw it. A quick picture is enough.', 'Dessine-le. Un petit dessin suffit.');
    if (kind === 'add') { const a = int(c.rng, 2, big), b = int(c.rng, 2, big); return numberQ(c, { key: `s${a}+${b}`, title: L(c, `${who} has ${a} ${things(c, a)}. ${other} gives ${who} ${b} more. How many now?`, `${who} a ${a} ${things(c, a)}. ${other} lui en donne ${b} de plus. Combien maintenant ?`), hints: [plan, draw, L(c, 'It is a "getting more" story, so add.', "On en reçoit : c'est une addition.")], solution: `${a} + ${b} = ${a + b}` }, a + b, [[Math.abs(a - b), wrongOp]]); }
    if (kind === 'sub') { const a = int(c.rng, 5, big + 5), b = int(c.rng, 2, a - 1); return numberQ(c, { key: `s${a}-${b}`, title: L(c, `${who} has ${a} ${things(c, a)} and gives away ${b}. How many are left?`, `${who} a ${a} ${things(c, a)} et en donne ${b}. Combien en reste-t-il ?`), hints: [plan, draw, L(c, 'It is a "giving away" story, so take away.', "On en donne : c'est une soustraction.")], solution: `${a} − ${b} = ${a - b}` }, a - b, [[a + b, wrongOp]]); }
    const a = int(c.rng, 2, 9), b = int(c.rng, 2, c.level === 3 ? 9 : 5);
    if (kind === 'times') return numberQ(c, { key: `s${a}x${b}`, title: L(c, `There are ${a} boxes with ${b} ${things(c, b)} in each. How many ${INTERESTS[c.interest].en[1]} in all?`, `Il y a ${a} boîtes avec ${b} ${things(c, b)} dans chacune. Combien ${de(INTERESTS[c.interest].fr[1])} en tout ?`), hints: [plan, L(c, 'The same number again and again: that is multiplying.', "Le même nombre plusieurs fois : c'est une multiplication."), `${a} × ${b}`], solution: `${a} × ${b} = ${a * b}` }, a * b, [[a + b !== a * b ? a + b : -1, L(c, `Each box has ${b}. Adding ${a} and ${b} mixes boxes with what is inside.`, `Chaque boîte en contient ${b}. Ajouter ${a} et ${b} mélange les boîtes et leur contenu.`)]]);
    if (kind === 'share') return numberQ(c, { key: `s${a * b}/${a}`, title: L(c, `${who} shares ${a * b} ${things(c, 5)} equally between ${a} friends. How many does each friend get?`, `${who} partage ${a * b} ${things(c, 5)} entre ${a} amis, à parts égales. Combien chacun en reçoit-il ?`), hints: [plan, L(c, 'Equal shares: that is dividing.', "Des parts égales : c'est une division."), `${a} × ? = ${a * b}`], solution: `${a * b} ÷ ${a} = ${b}` }, b, [[a * b - a, wrongOp]], { min: 1 });
    const x = int(c.rng, 2, 9); return numberQ(c, { key: `s${a}x${b}+${x}`, title: L(c, `${who} fills ${a} bags with ${b} ${things(c, b)} each, and has ${x} left over. How many at the start?`, `${who} remplit ${a} sacs de ${b} ${things(c, b)}, et il en reste ${x}. Combien y en avait-il au départ ?`), hints: [L(c, 'There are two steps here.', 'Il y a deux étapes ici.'), L(c, `Step 1: how many are in the bags? ${a} × ${b}.`, `Étape 1 : combien dans les sacs ? ${a} × ${b}.`), L(c, `Step 2: add the ${x} left over.`, `Étape 2 : ajoute les ${x} qui restent.`)], solution: `${a} × ${b} = ${a * b}, ${a * b} + ${x} = ${a * b + x}` }, a * b + x, [[a * b, L(c, 'Great first step. Do not forget the ones left over.', 'Bonne première étape. N\'oublie pas ceux qui restent.')]]);
  }),
  clock: skill('maths', 'Telling the time', "Lire l'heure", (c) => {
    const h = int(c.rng, 1, 12), m = pick(c.rng, [[0], [0, 15, 30, 45], [5, 10, 20, 25, 35, 40, 50, 55]][c.level - 1]); const show = (H, M) => L(c, `${H}:${String(M).padStart(2, '0')}`, `${H} h ${String(M).padStart(2, '0')}`); const nx = (h % 12) + 1, pv = ((h + 10) % 12) + 1;
    return { key: show(h, m), title: L(c, 'What time is it?', 'Quelle heure est-il ?'), visual: { type: 'clock', h, m }, hints: [L(c, 'The short hand shows the hour.', "La petite aiguille montre l'heure."), L(c, 'The long hand shows the minutes. Each number is 5 minutes.', 'La grande aiguille montre les minutes. Chaque nombre vaut 5 minutes.'), L(c, `The long hand is at ${m} minutes.`, `La grande aiguille est à ${m} minutes.`)], solution: show(h, m), ...options(c, T(show(h, m)), [T(show(nx, m), { why: L(c, 'The short hand has not reached that number yet.', "La petite aiguille n'est pas encore arrivée à ce nombre.") }), T(show(pv, m)), T(show(h, (m + 30) % 60)), T(show(((m / 5) | 0) || 12, (h * 5) % 60), { why: L(c, 'The two hands were swapped. The short one is the hour.', "Les deux aiguilles sont inversées. La petite, c'est l'heure.") })]) };
  }),
  money: skill('maths', 'Money', 'La monnaie', (c) => {
    const cur = c.currency; const show = (n) => (cur.after ? fmtMoney(c, n, cur) + '\u00a0' + cur.sign : cur.sign + fmtMoney(c, n, cur)); const unit = cur.unit;
    const price = int(c.rng, 2, [9, 19, 45][c.level - 1]) * unit + (c.level === 3 && cur.dec ? pick(c.rng, [0.5, 0.25, 0.8]) : 0); const pay = [10, 20, 50][c.level - 1] * unit; const change = round(pay - price, 2);
    const opt = (n, why) => ({ ...T(show(n)), why });
    return { key: 'm' + price, number: change, title: L(c, `Something costs ${show(price)}. You pay with ${show(pay)}. How much change do you get?`, `Un objet coûte ${show(price)}. Tu paies avec ${show(pay)}. Combien te rend-on ?`), hints: [L(c, 'Change is what you get back.', "La monnaie, c'est ce qu'on te rend."), L(c, `Count up from ${show(price)} to ${show(pay)}.`, `Compte de ${show(price)} jusqu'à ${show(pay)}.`), `${show(pay)} − ${show(price)}`], solution: `${show(pay)} − ${show(price)} = ${show(change)}`, ...options(c, opt(change), [opt(price, L(c, 'That is the price. We want what is left.', 'Ça, c\'est le prix. On cherche ce qui reste.')), opt(change + unit, L(c, 'A little too much. Count up again.', 'Un peu trop. Recompte.')), opt(pay + price), opt(change + 2 * unit)]) };
  }),

  /* bigger maths */
  fractions: skill('maths', 'Fractions', 'Fractions', (c) => {
    if (c.level === 1) {
      const d = pick(c.rng, [2, 3, 4, 5, 6, 8]), n = int(c.rng, 1, d - 1); const F = (a, b, why) => T(`${a}/${b}`, { why });
      return { key: `f${n}/${d}`, title: L(c, 'What fraction is coloured?', 'Quelle fraction est coloriée ?'), visual: { type: 'bar', parts: d, on: n }, hints: [L(c, 'Count all the parts. That number goes on the bottom.', 'Compte toutes les parts. Ce nombre va en bas.'), L(c, 'Count the coloured parts. That number goes on top.', 'Compte les parts coloriées. Ce nombre va en haut.'), L(c, `${n} out of ${d}.`, `${n} sur ${d}.`)], solution: `${n}/${d}`, ...options(c, F(n, d), [F(d - n, d, d - n !== n ? L(c, 'Those are the parts that are not coloured.', 'Ça, ce sont les parts non coloriées.') : undefined), F(n, d - n || 1, L(c, 'The bottom number counts all the parts, coloured or not.', 'Le nombre du bas compte toutes les parts, coloriées ou non.')), F(d, n), F(n, d + 1), F(n + 1, d + 2)].filter((o) => { const [x, y] = o.text.split('/'); return x * d !== y * n; /* 2/4 is also right when the answer is 1/2 */ })) };
    }
    const d = pick(c.rng, c.level === 2 ? [2, 3, 4, 5, 10] : [3, 4, 5, 6, 8]), n = c.level === 2 ? 1 : int(c.rng, 2, d - 1), k = int(c.rng, 2, 9), total = d * k;
    return numberQ(c, { key: `f${n}/${d}of${total}`, title: L(c, `What is ${n}/${d} of ${total}?`, `Combien font ${n}/${d} de ${total} ?`), visual: { type: 'bar', parts: d, on: n, label: String(total) }, hints: [L(c, `Cut ${total} into ${d} equal parts.`, `Coupe ${total} en ${d} parts égales.`), `${total} ÷ ${d} = ${k}`, n === 1 ? L(c, 'One part is all you need.', 'Il te faut une seule part.') : L(c, `Now take ${n} of those parts.`, `Maintenant, prends ${n} de ces parts.`)], solution: n === 1 ? `${total} ÷ ${d} = ${k}` : `${total} ÷ ${d} = ${k}, ${k} × ${n} = ${n * k}` }, n * k, [[n > 1 ? k : total - d, n > 1 ? L(c, `That is one part. You need ${n} parts.`, `Ça, c'est une part. Il en faut ${n}.`) : undefined], [total - n * k, L(c, 'That is the part left over.', 'Ça, c\'est la partie qui reste.')]]);
  }),
  area: skill('maths', 'Around and inside', 'Périmètre et aire', (c) => {
    const w = int(c.rng, 3, [6, 10, 15][c.level - 1]), h = int(c.rng, 2, [5, 9, 12][c.level - 1]); if (w === h) return null; const per = c.level === 1 || c.rng() < 0.5; const P = 2 * (w + h), A = w * h; if (P === A) return null;
    return numberQ(c, { key: (per ? 'p' : 'a') + w + h, title: per ? L(c, 'How far is it all the way around?', 'Quel est le périmètre (le tour) ?') : L(c, 'What is the area inside?', "Quelle est l'aire (la surface) ?"), visual: { type: 'rect', w, h, unit: 'cm' }, hints: per ? [L(c, 'Walk around the edge with your finger.', 'Fais le tour avec ton doigt.'), L(c, 'There are 2 long sides and 2 short sides.', 'Il y a 2 grands côtés et 2 petits.'), `${w} + ${h} + ${w} + ${h}`] : [L(c, 'Think of little squares covering the shape.', 'Imagine des petits carreaux qui couvrent la forme.'), L(c, `Each row has ${w} squares, and there are ${h} rows.`, `Chaque ligne a ${w} carreaux, et il y a ${h} lignes.`), `${w} × ${h}`], solution: per ? `${w} + ${h} + ${w} + ${h} = ${P} cm` : `${w} × ${h} = ${A} cm²` }, per ? P : A, per ? [[w + h, L(c, 'You added two sides. There are four.', 'Tu as ajouté deux côtés. Il y en a quatre.')], [c.level > 1 ? A : -1, L(c, 'That is the inside. We want the way around.', "Ça, c'est l'intérieur. On cherche le tour.")]] : [[P, L(c, 'That is the way around. We want the inside.', "Ça, c'est le tour. On cherche l'intérieur.")], [w + h]], { unit: per ? ' cm' : ' cm²' });
  }),
  decimals: skill('maths', 'Decimals', 'Nombres décimaux', (c) => {
    if (c.level === 1) { const a = int(c.rng, 1, 9), b = int(c.rng, 11, 89); if (b % 10 === 0 || a * 10 === b || b > a * 10) return null; const x = round(a / 10), y = round(b / 100);
      return { key: `d${x}${y}`, title: L(c, 'Which number is bigger?', 'Quel nombre est le plus grand ?'), hints: [L(c, 'Line up the points.', 'Aligne les virgules.'), L(c, `Write ${fmt(c, x)} as ${fmt(c, x)}0.`, `Écris ${fmt(c, x)} comme ${fmt(c, x)}0.`), L(c, `Compare ${a * 10} hundredths and ${b} hundredths.`, `Compare ${a * 10} centièmes et ${b} centièmes.`)], solution: `${fmt(c, x)}0 > ${fmt(c, y)}`, ...options(c, T(fmt(c, x)), [T(fmt(c, y), { why: L(c, 'More digits does not always mean bigger. Look at the first digit after the point.', 'Plus de chiffres ne veut pas dire plus grand. Regarde le premier chiffre après la virgule.') })], 2) }; }
    const a = int(c.rng, 11, 89) / 10, b = int(c.rng, 11, 89) / (c.level === 3 ? 100 : 10), s = round(a + b);
    return numberQ(c, { key: `d${a}+${b}`, title: `${fmt(c, a)} + ${fmt(c, b)} = ?`, hints: [L(c, 'Line up the points, one under the other.', "Aligne les virgules, l'une sous l'autre."), L(c, `First add the whole numbers: ${Math.floor(a)} + ${Math.floor(b)}.`, `Ajoute d'abord les entiers : ${Math.floor(a)} + ${Math.floor(b)}.`), L(c, `Then add ${fmt(c, round(a % 1, 2))} + ${fmt(c, round(b % 1, 2))}.`, `Ensuite ajoute ${fmt(c, round(a % 1, 2))} + ${fmt(c, round(b % 1, 2))}.`)], solution: `${fmt(c, a)} + ${fmt(c, b)} = ${fmt(c, s)}` }, s, [[round(s - 1), L(c, 'Check if the tenths made one more whole.', 'Vérifie si les dixièmes font un entier de plus.')], [round(s * 10), L(c, 'The point has moved. About how big should the answer be?', 'La virgule a bougé. À peu près combien doit-on trouver ?')]], { step: 0.1 });
  }),
  percent: skill('maths', 'Percent', 'Pourcentages', (c) => {
    const p = pick(c.rng, [[10, 50], [10, 20, 25, 50], [5, 15, 30, 40, 75]][c.level - 1]), base = (p % 10 === 5 ? (p === 25 || p === 75 ? 4 : 20) : 10) * int(c.rng, 2, 12), a = round((base * p) / 100);
    return numberQ(c, { key: `${p}%${base}`, title: L(c, `What is ${p}% of ${base}?`, `Combien font ${p} % de ${base} ?`), hints: [L(c, `Percent means "out of 100". Is ${p}% more or less than half?`, `Pour cent veut dire « sur 100 ». ${p} %, c'est plus ou moins que la moitié ?`), L(c, `10% of ${base} is ${fmt(c, base / 10)}.`, `10 % de ${base}, c'est ${fmt(c, base / 10)}.`), `${base} × ${p} ÷ 100`], solution: `${base} × ${p} ÷ 100 = ${fmt(c, a)}` }, a, [[round(base / 10) !== a ? round(base / 10) : -1, L(c, 'That is 10%. How many tens do you need?', 'Ça, c\'est 10 %. Combien de fois 10 % te faut-il ?')], [base - a, L(c, 'That is what is left after taking the percent away.', "Ça, c'est ce qui reste après avoir enlevé le pourcentage.")], [p]]);
  }),
  negatives: skill('maths', 'Below zero', 'Nombres négatifs', (c) => {
    const a = int(c.rng, -9, c.level === 1 ? 5 : -1), b = int(c.rng, 2, 9), up = c.rng() < 0.5, r = up ? a + b : a - b; if (c.level === 1 && r >= 0 && a >= 0) return null; const neg = c.level === 3;
    const title = neg ? `${fmt(c, a)} ${up ? '−' : '+'} (−${b}) = ?` : L(c, `It is ${fmt(c, a)}°C. The temperature goes ${up ? 'up' : 'down'} by ${b}°C. What is it now?`, `Il fait ${fmt(c, a)} °C. La température ${up ? 'monte' : 'baisse'} de ${b} °C. Combien fait-il ?`);
    return numberQ(c, { key: 'g' + a + up + b, title, visual: { type: 'line', from: Math.min(a, r) - 2, to: Math.max(a, r) + 2, at: a }, hints: [neg ? (up ? L(c, 'Taking away a negative is the same as adding.', 'Enlever un négatif, c\'est ajouter.') : L(c, 'Adding a negative is the same as taking away.', 'Ajouter un négatif, c\'est enlever.')) : L(c, 'Use the number line.', 'Sers-toi de la droite des nombres.'), L(c, `Start at ${fmt(c, a)}.`, `Pars de ${fmt(c, a)}.`), up ? L(c, `Go ${b} steps to the right.`, `Avance de ${b} pas à droite.`) : L(c, `Go ${b} steps to the left.`, `Avance de ${b} pas à gauche.`)], solution: `${fmt(c, a)} ${up ? '+' : '−'} ${b} = ${fmt(c, r)}` }, r, [[-r, r !== 0 ? L(c, 'Right distance, other side of zero.', "Bonne distance, mais de l'autre côté de zéro.") : undefined], [up ? a - b : a + b, L(c, 'You went the other way.', "Tu es allé dans l'autre sens.")]], { min: -999 });
  }),
  order: skill('maths', 'Order of operations', 'Priorités de calcul', (c) => {
    const a = int(c.rng, 2, 9), b = int(c.rng, 2, 9), d = int(c.rng, 2, 6), br = c.level > 1 && c.rng() < 0.5, ans = br ? (a + b) * d : a + b * d;
    if (c.level === 3) { const e = int(c.rng, 1, 9), r = d * (a + b) - e; return numberQ(c, { key: `o${d}${a}${b}${e}`, title: `${d} × (${a} + ${b}) − ${e} = ?`, hints: [L(c, 'Brackets first.', "Les parenthèses d'abord."), `${a} + ${b} = ${a + b}`, `${d} × ${a + b} = ${d * (a + b)}`], solution: `${d} × ${a + b} − ${e} = ${r}` }, r, [[d * a + b - e, L(c, 'Do the brackets before you multiply.', 'Calcule les parenthèses avant de multiplier.')]]); }
    return numberQ(c, { key: `o${a}${b}${d}${br}`, title: br ? `(${a} + ${b}) × ${d} = ?` : `${a} + ${b} × ${d} = ?`, hints: [br ? L(c, 'Brackets first.', "Les parenthèses d'abord.") : L(c, 'Multiply before you add.', "La multiplication avant l'addition."), br ? `${a} + ${b} = ${a + b}` : `${b} × ${d} = ${b * d}`, br ? `${a + b} × ${d}` : `${a} + ${b * d}`], solution: br ? `${a + b} × ${d} = ${ans}` : `${a} + ${b * d} = ${ans}` }, ans, [[br ? a + b * d : (a + b) * d, br ? L(c, 'The brackets say: add first.', "Les parenthèses disent : ajoute d'abord.") : L(c, 'You went left to right. Multiplying comes first.', 'Tu as calculé de gauche à droite. La multiplication passe en premier.')]]);
  }),
  equations: skill('maths', 'Find the missing number', 'Trouver le nombre caché', (c) => {
    const x = int(c.rng, 2, 12), k = int(c.rng, 2, 9), b = int(c.rng, 2, 15);
    if (c.level === 1) return numberQ(c, { key: `x+${b}=${x + b}`, title: `? + ${b} = ${x + b}`, hints: [L(c, 'What do you add to get there?', 'Que faut-il ajouter ?'), L(c, 'Undo it: take away instead.', "Fais l'inverse : enlève."), `${x + b} − ${b}`], solution: `${x} + ${b} = ${x + b}` }, x, [[x + 2 * b, L(c, 'The total is already there. Go backwards.', 'Le total est déjà là. Fais le chemin inverse.')]]);
    if (c.level === 2) return numberQ(c, { key: `${k}x=${k * x}`, title: `${k}x = ${k * x}.  x = ?`, say: L(c, `${k} times x equals ${k * x}`, `${k} fois x égale ${k * x}`), hints: [L(c, `${k}x means ${k} × x.`, `${k}x veut dire ${k} × x.`), L(c, 'Undo the multiplying: divide.', 'Fais l\'inverse : divise.'), `${k * x} ÷ ${k}`], solution: `x = ${k * x} ÷ ${k} = ${x}` }, x, [[k * x - k, L(c, `The ${k} is multiplied, so divide. Do not take away.`, `Le ${k} est multiplié : il faut diviser, pas soustraire.`)]]);
    return numberQ(c, { key: `${k}x+${b}=${k * x + b}`, title: `${k}x + ${b} = ${k * x + b}.  x = ?`, hints: [L(c, `First undo the + ${b}.`, `Enlève d'abord le + ${b}.`), `${k}x = ${k * x}`, `x = ${k * x} ÷ ${k}`], solution: `${k * x + b} − ${b} = ${k * x}, ${k * x} ÷ ${k} = ${x}` }, x, [[k * x, L(c, `Good first step. That is ${k}x, now find one x.`, `Bonne première étape. Ça, c'est ${k}x. Trouve maintenant x.`)]]);
  }),
  averages: skill('maths', 'Averages', 'Moyennes', (c) => {
    const n = [3, 4, 5][c.level - 1], m = int(c.rng, 4, 14); const list = []; for (let i = 0; i < n - 1; i++) list.push(m + int(c.rng, -3, 3)); const last = m * n - list.reduce((s, v) => s + v, 0); if (last < 1) return null; list.push(last); if (new Set(list).size === 1) return null; const total = m * n;
    return numberQ(c, { key: 'v' + list, title: L(c, `What is the mean (average) of ${list.join(', ')}?`, `Quelle est la moyenne de ${list.join(', ')} ?`), hints: [L(c, 'Imagine sharing everything out evenly.', 'Imagine que tu répartis tout également.'), L(c, `Add them all: ${list.join(' + ')} = ${total}.`, `Ajoute tout : ${list.join(' + ')} = ${total}.`), L(c, `Now divide by how many there are: ${n}.`, `Divise par le nombre de valeurs : ${n}.`)], solution: `${total} ÷ ${n} = ${m}` }, m, [[total, L(c, 'That is the total. One more step: divide.', "Ça, c'est le total. Encore une étape : divise.")], [Math.max(...list), L(c, 'That is the biggest one. The mean is the fair share.', "Ça, c'est le plus grand. La moyenne, c'est la part égale.")]]);
  }),
  ratio: skill('maths', 'Sharing in a ratio', 'Partages proportionnels', (c) => {
    const a = int(c.rng, 1, c.level + 1), b = int(c.rng, a + 1, c.level + 3), k = int(c.rng, 2, 9), t = (a + b) * k; const p1 = pick(c.rng, PEOPLE), p2 = pick(c.rng, PEOPLE.filter((p) => p !== p1));
    return numberQ(c, { key: `r${a}:${b}:${t}`, title: L(c, `${p1} and ${p2} share ${t} ${things(c, 5)} in the ratio ${a}:${b}. How many does ${p2} get?`, `${p1} et ${p2} se partagent ${t} ${things(c, 5)} dans le rapport ${a}:${b}. Combien en reçoit ${p2} ?`), visual: { type: 'bar', parts: a + b, on: b, label: String(t) }, hints: [L(c, `How many parts in total? ${a} + ${b} = ${a + b}.`, `Combien de parts en tout ? ${a} + ${b} = ${a + b}.`), `${t} ÷ ${a + b} = ${k}`, L(c, `${p2} has ${b} parts.`, `${p2} a ${b} parts.`)], solution: `${t} ÷ ${a + b} = ${k}, ${k} × ${b} = ${b * k}` }, b * k, [[a * k, L(c, `That is the share for ${p1}.`, `Ça, c'est la part de ${p1}.`)], [k !== b * k ? k : -1, L(c, `That is one part. ${p2} has ${b}.`, `Ça, c'est une part. ${p2} en a ${b}.`)]]);
  }),

  /* science and world */
  living: skill('world', 'Living things', 'Le vivant', (c) => listQ(c, LIVING[c.lang])),
  planet: skill('world', 'Our planet and stuff', 'La Terre et la matière', (c) => listQ(c, PLANET[c.lang])),

  /* exam classes, see exam.js */
  ...examSkills({ skill, numberQ, options, T, fmt, int, pick }),
};
const fmtMoney = (c, n, cur) => (cur.dec && !Number.isInteger(n) ? n.toFixed(2).replace('.', c.lang === 'fr' ? ',' : '.') : fmt(c, n));

const EURO = { sign: '€', after: false, unit: 1, dec: true };

/**
 * Make one round of questions.
 * opts: {lang, level, choices, interests, currency}. The same seed always gives the same round.
 */
export function makeRound(id, size, seed, opts) {
  const def = SKILLS[id]; if (!def) return [];
  const rng = makeRng(seed);
  const lang = def.langs.includes(opts.lang) ? opts.lang : def.langs[0];
  const likes = (opts.interests || []).filter((i) => INTERESTS[i]); const pool = likes.length ? likes : ['football', 'animals', 'space'];
  const out = []; const used = new Set();
  for (let tries = 0; out.length < size && tries < size * 60; tries++) {
    const c = { rng, lang, level: opts.level || 1, choices: opts.choices || 4, interest: pick(rng, pool), currency: opts.currency || (lang === 'fr' ? { ...EURO, after: true } : EURO) };
    const q = def.build(c);
    if (!q) continue;
    // No repeats while there is something new to ask. Short lists may repeat after a while.
    if (used.has(q.key) && tries < size * 30) continue;
    if (out.length && out.at(-1).key === q.key) continue;
    used.add(q.key);
    out.push({ ...q, skill: id, lang });
  }
  return out;
}
