// One-class editions, used by the Android apps. The website has no edition and shows everything.
// The build script writes <html data-edition="congo-cp2">; see android/README.md.
const COMMON = {
  f_data_h: 'Tout reste sur ce téléphone : prénom, réglages, progrès, image. Pas de compte, pas de publicité, pas de suivi. L’application n’a pas accès à internet. Si vous la désinstallez, tout est effacé.',
  f_limits_h: 'C’est de l’entraînement, pas une école ni un professeur. Cette version d’essai n’est pas une application officielle du ministère, et aucun enseignant n’a encore relu les leçons. En cas de doute, suivez le professeur et le programme de la classe.',
  g_share: 'Élève', err: 'Fermez l’application puis ouvrez-la de nouveau.',
};
export const EDITIONS = {
  'congo-cp2': { programme: 'congo', classId: 'cp2', words: { ...COMMON, app: 'CP2 Congo', w_title: 'Mon année de CP2', w_sub: 'Français, maths, découverte, santé, civisme, musique, arts et sport. Les leçons sont lues à voix haute. Tout marche sans internet.' } },
  'congo-cm1': { programme: 'congo', classId: 'cm1', heroes: true, words: { ...COMMON, app: 'CM1 Congo', w_title: 'Mon année de CM1', w_sub: 'Chaque jour : une histoire, une leçon, un repos et un jeu. Tout est lu à voix haute. Tout marche sans internet.' } },
  'congo-bepc': { programme: 'congo', classId: '3e', words: { ...COMMON, app: 'BEPC Congo', w_title: 'Je prépare mon BEPC', w_sub: 'Maths, physique-chimie, SVT, français, histoire, géographie et anglais. Des leçons courtes, des exercices et des indices. Tout marche sans internet.' } },
  'congo-bac-d': { programme: 'congo', classId: 'terminale-d', words: { ...COMMON, app: 'Bac D Congo', w_title: 'Je prépare mon bac D', w_sub: 'Maths, physique-chimie, SVT, français, philosophie, histoire, géographie et anglais. Des leçons courtes, des exercices et des indices. Tout marche sans internet.' } },
};
const root = typeof document === 'undefined' ? null : document.documentElement;
export const editionId = root && (root.dataset.edition || '-') in EDITIONS ? root.dataset.edition : null;
export const edition = editionId && EDITIONS[editionId];
export const version = (root && root.dataset.version) || '';
/** What the Android app offers to the page: voice, share, colours. Not there in a browser. */
export const phone = typeof window !== 'undefined' && window.AppPhone ? window.AppPhone : null;
