# Android apps

One small app per class. Each one is the same web app, locked to one class and one language, inside a thin Android shell.

| App | Class | File |
|---|---|---|
| CP2 Congo | CP2 | `CP2-Congo-0.9.0.apk` |
| CM1 Congo | CM1 | `CM1-Congo-0.9.0.apk` |
| BEPC Congo | 3e | `BEPC-Congo-0.9.0.apk` |
| Bac D Congo | Terminale D | `Bac-D-Congo-0.9.0.apk` |

## Build

You need the Android SDK (build tools and platform 35) and a JDK. There is no Gradle and nothing to download.

```
node android/build.mjs            # all of them, into android/dist
node android/build.mjs congo-cm1  # only one
```

## How it works

- `js/edition.js` lists the editions. The build writes `<html data-edition="congo-cm1">`, and the app then shows only that class, in French.
- Only the files that class needs are copied in.
- `src/tutor/app/MainActivity.java` shows the pages, reads aloud with the phone's own voice, and opens the phone's share menu. The app has **no internet permission**.
- `#relire` is a page for teachers: every lesson, with the right answers, and buttons to send remarks.

## Signing

These are trial builds signed with Android's local test key. A phone only accepts an update signed with the same key. Before a public release, make your own key, keep it out of this folder, and set `TUTOR_KEYSTORE`, `TUTOR_KEY_ALIAS` and `TUTOR_KEY_PASS`.

## Known limits

- Made for Android 7 and later. So far tested only on an Android 17 emulator.
- Reading aloud needs a French voice on the phone. Some phones must download it once (Settings, then Text-to-speech).
- No teacher has reviewed the lessons yet.
