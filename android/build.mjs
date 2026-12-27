// Builds one small Android app per class. Needs the Android SDK and a JDK, nothing else (no Gradle, no downloads).
// Run: node android/build.mjs            all four, into android/dist
//      node android/build.mjs congo-cp2  only one
// Signing: uses Android's local test key, unless TUTOR_KEYSTORE, TUTOR_KEY_ALIAS and TUTOR_KEY_PASS are set.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = '0.9.0', CODE = 1, MIN = 24, TARGET = 35;
const APPS = {
  'congo-cp2': { pkg: 'cp2', name: 'CP2 Congo', file: 'CP2-Congo', bg: '#cfeafc' },
  'congo-cm1': { pkg: 'cm1', name: 'CM1 Congo', file: 'CM1-Congo', bg: '#cfe4ff' },
  'congo-bepc': { pkg: 'bepc', name: 'BEPC Congo', file: 'BEPC-Congo', bg: '#1d1436' },
  'congo-bac-d': { pkg: 'bacd', name: 'Bac D Congo', file: 'Bac-D-Congo', bg: '#141a3a' },
};
const here = fileURLToPath(new URL('.', import.meta.url)), root = join(here, '..'), out = join(here, 'build'), dist = join(here, 'dist');
const win = process.platform === 'win32';
const sdk = process.env.ANDROID_HOME || (win ? join(process.env.LOCALAPPDATA, 'Android/Sdk') : join(homedir(), 'Android/Sdk'));
const newest = (d) => join(d, readdirSync(d).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1));
const tools = newest(join(sdk, 'build-tools')), jar = join(sdk, `platforms/android-${TARGET}/android.jar`);
const run = (cmd, args, opts) => execFileSync(cmd, args, { stdio: ['ignore', 'inherit', 'inherit'], ...opts });
const tool = (n) => join(tools, n + (win ? '.exe' : ''));
const java = (jarName, cls, args, env) => run('java', ['-cp', join(tools, 'lib', jarName), cls, ...args], { env: { ...process.env, ...env } });

function page(id) {
  let html = readFileSync(join(root, 'index.html'), 'utf8'); const swap = (a, b) => { if (!html.includes(a)) throw new Error('index.html changed: ' + a); html = html.replace(a, b); };
  swap('<html lang="en">', `<html lang="fr" data-edition="${id}" data-version="${VERSION}">`);
  swap("connect-src 'self' https: http://localhost:* http://127.0.0.1:*", "connect-src 'self'");
  swap('<title>Tailor-Made Tutor</title>', `<title>${APPS[id].name}</title>`);
  html = html.replace(/\n\s*<meta name="description"[^>]*>/, '').replace(/\n\s*<link rel="(manifest|apple-touch-icon)"[^>]*>/g, '');
  swap('Skip to content', 'Aller au contenu'); swap('This app needs JavaScript.', 'Cette application a besoin de JavaScript.');
  swap('<script type="module" src="js/app.js">', '<script src="js/old-phones.js"></script>\n  <script type="module" src="js/app.js">');
  return html;
}
export function website(id, www) { // only the files this class needs
  rmSync(www, { recursive: true, force: true }); mkdirSync(join(www, 'data'), { recursive: true });
  for (const d of ['css', 'js']) cpSync(join(root, d), join(www, d), { recursive: true });
  const programme = 'congo'; mkdirSync(join(www, 'icons'));
  for (const f of ['icons/icon.svg', 'data/bands.json', `data/programmes/${programme}.json`, `data/learners/${id}.json`, `data/packs/${id}.json`, 'LICENSE']) cpSync(join(root, f), join(www, f));
  writeFileSync(join(www, 'index.html'), page(id));
}
function app(id) {
  const a = APPS[id], work = join(out, a.pkg); rmSync(work, { recursive: true, force: true }); const res = join(work, 'res'), assets = join(work, 'assets'), classes = join(work, 'classes');
  for (const d of ['mipmap-xxxhdpi', 'mipmap-anydpi-v26', 'values']) mkdirSync(join(res, d), { recursive: true }); mkdirSync(classes, { recursive: true });
  website(id, join(assets, 'www'));
  cpSync(join(here, `icons/${id}.png`), join(res, 'mipmap-xxxhdpi/icon.png')); cpSync(join(here, `icons/${id}-front.png`), join(res, 'mipmap-xxxhdpi/front.png'));
  writeFileSync(join(res, 'mipmap-anydpi-v26/icon.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/back"/><foreground android:drawable="@mipmap/front"/></adaptive-icon>');
  writeFileSync(join(res, 'values/values.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources><string name="app">${a.name}</string><color name="back">${a.bg}</color><style name="Look" parent="@android:style/Theme.Material.Light.NoActionBar"><item name="android:windowBackground">@color/back</item></style></resources>`);
  writeFileSync(join(work, 'AndroidManifest.xml'), `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="io.github.gomadanyvickdistelpika.tuteur.${a.pkg}" android:versionCode="${CODE}" android:versionName="${VERSION}">
  <uses-sdk android:minSdkVersion="${MIN}" android:targetSdkVersion="${TARGET}"/>
  <queries><intent><action android:name="android.intent.action.TTS_SERVICE"/></intent></queries>
  <application android:label="@string/app" android:icon="@mipmap/icon" android:theme="@style/Look" android:allowBackup="false" android:supportsRtl="false">
    <activity android:name="tutor.app.MainActivity" android:exported="true" android:launchMode="singleTask" android:windowSoftInputMode="adjustResize" android:configChanges="orientation|screenSize|smallestScreenSize|screenLayout|keyboard|keyboardHidden|uiMode|density|fontScale|locale|layoutDirection">
      <intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter>
    </activity>
  </application>
</manifest>`);
  run(tool('aapt2'), ['compile', '--dir', res, '-o', join(work, 'res.zip')]);
  run(tool('aapt2'), ['link', '-I', jar, '--manifest', join(work, 'AndroidManifest.xml'), '-o', join(work, 'raw.apk'), join(work, 'res.zip')]);
  run('javac', ['--release', '11', '-Xlint:-options', '-encoding', 'UTF-8', '-cp', jar, '-d', classes, join(here, 'src/tutor/app/MainActivity.java')]);
  java('d8.jar', 'com.android.tools.r8.D8', ['--release', '--min-api', String(MIN), '--lib', jar, '--output', work, ...readdirSync(join(classes, 'tutor/app')).map((f) => join(classes, 'tutor/app', f))]);
  // aapt2 writes backslashes into the names on Windows and the phone then finds nothing, so the pages are added with jar.
  run('jar', ['uf', join(work, 'raw.apk'), '-C', work, 'classes.dex', '-C', work, 'assets']);
  const names = execFileSync('jar', ['tf', join(work, 'raw.apk')], { encoding: 'utf8' }); if (!names.includes('assets/www/index.html')) throw new Error('The pages are missing from the app');
  run(tool('zipalign'), ['-f', '-p', '4', join(work, 'raw.apk'), join(work, 'aligned.apk')]);
  const own = process.env.TUTOR_KEYSTORE; const ks = own || join(homedir(), '.android/debug.keystore');
  if (!existsSync(ks)) throw new Error('No signing key at ' + ks);
  mkdirSync(dist, { recursive: true }); const apk = join(dist, `${a.file}-${VERSION}.apk`);
  java('apksigner.jar', 'com.android.apksigner.ApkSignerTool', ['sign', '--ks', ks, '--ks-key-alias', own ? process.env.TUTOR_KEY_ALIAS : 'androiddebugkey', '--ks-pass', 'env:KP', '--key-pass', 'env:KP', '--v4-signing-enabled', 'false', '--out', apk, join(work, 'aligned.apk')], { KP: own ? process.env.TUTOR_KEY_PASS : 'android' });
  java('apksigner.jar', 'com.android.apksigner.ApkSignerTool', ['verify', apk]);
  console.log('built', apk);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const id of process.argv[2] ? [process.argv[2]] : Object.keys(APPS)) app(id);
