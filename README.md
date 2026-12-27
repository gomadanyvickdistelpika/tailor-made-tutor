# Tailor-Made Tutor

A free study buddy that is made to measure for one child.

**[Open the app](https://gomadanyvickdistelpika.github.io/tailor-made-tutor/)** · Try [Daniel's](https://gomadanyvickdistelpika.github.io/tailor-made-tutor/?try=daniel) · Try [Zion's](https://gomadanyvickdistelpika.github.io/tailor-made-tutor/?try=zion) · Try [Awa's (in French)](https://gomadanyvickdistelpika.github.io/tailor-made-tutor/?try=awa) · [Congo: CP2, BEPC, Bac D (in French)](#congo-brazzaville)

![The first screen, with a lion buddy and three ready-made examples](docs/images/welcome.png)

## Why

Many families cannot pay for a tutor. Many parents work long hours and cannot sit beside every homework. And most learning apps look and teach the same way for every child.

This project started as two apps made at home, one for Daniel and one for Zion. Each has its own hero, colours, pace and lessons. Here, any family can make one for their own child, for free.

No account, no adverts, no tracking. After the first visit it works without internet.

## What you can change

| | |
|---|---|
| **The buddy** | 7 characters (dinosaur, kid hero, robot, cat, owl, alien, lion), any colours, skin, hair, accessories, any name. Or your child's own drawing or toy, which stays on your device. |
| **The world** | 8 places: dinosaur valley, space, sea, city, sky, savanna, garden, or plain paper for children who like it quiet. Colours, corners and letters too. |
| **The school** | Ireland, England, USA, France, Burkina Faso, Congo, or "anywhere" by age. You can choose the class, switch topics on or off, and set the level of each one. |
| **How your child learns** | Tap or type, 2 to 4 choices, short or longer rounds, read aloud, big text, no moving parts, one activity at a time, watch an example first, breaks, time limit. |
| **The tutor** | Calm, playful, coach or explorer. Few words or more words. |
| **The lessons** | Add your own. The app helps you turn a school chapter into lessons with any chatbot, or you can write them by hand. |
| **The AI helper** | Off at the start. You can connect a free AI that runs on your own computer. |

The app speaks English and French.

![Daniel's day, Zion's day, a counting question and Awa's day in French](docs/images/examples.png)

## How it teaches

1. **A short plan each day**: something easy to start, one main topic, one more if there is energy.
2. **Clues before answers**: three clues that get stronger, then the full steps. A wrong answer gets a note about the likely mix-up, never a red cross.
3. **It adapts**: it estimates what your child knows, moves the level up or down, and brings topics back after a few days so they stick.
4. **Grown-ups can see it**: a simple page shows what was practised, what was done alone, and what needed help.

It makes its own practice questions for 33 topics, mostly for ages 4 to 13, and 22 more in French for exam classes. It comes with 50 lessons for the Irish Junior Cycle and 364 lessons in French for Congo (Brazzaville).

### The full day

In "What helps you?" you can switch on **the same day every time**: story, lesson, rest, game. The next step is always marked. A pause button in every activity keeps the child's place. It works for any class. Stories come from the lesson pack; without one, the day starts with the lesson.

### Congo (Brazzaville)

| Class | Try it | What is inside |
|---|---|---|
| **CP2** (age 7) | [Exaucé's app](https://gomadanyvickdistelpika.github.io/tailor-made-tutor/?try=congo-cp2) | 95 lessons in the eight subjects of the 2018 national programme: French (reading, speaking, writing and poetry), maths, discovery, health, civics and peace, music, art, sport. Reading follows the order of the ministry's 2022 guide. |
| **CM1** (age 10) | [Gloire's app](https://gomadanyvickdistelpika.github.io/tailor-made-tutor/?try=congo-cm1) | 92 lessons in eleven subjects, 8 of them original stories. The same calm day every time: a story, a lesson, a rest, a game. Three original heroes and four games with no clock. |
| **3e, BEPC** (like the Irish Junior Cert) | [Dorcas's app](https://gomadanyvickdistelpika.github.io/tailor-made-tutor/?try=congo-bepc) | 80 lessons: maths, physics and chemistry, SVT (biology and geology), French, history, geography, English. |
| **Terminale D, Bac D** (like the Leaving Cert, science side) | [Merveille's app](https://gomadanyvickdistelpika.github.io/tailor-made-tutor/?try=congo-bac-d) | 97 lessons: maths, physics, chemistry, SVT, French, philosophy, history, geography, English. |

The four names are invented. The lessons are original, and [the programmes they follow are listed here](CREDITS.md#congo-brazzaville). The BEPC and Bac D apps cover every subject on the ministry's 2026 exam timetables except sport (EPS). In CP2, music, art and sport lessons give the words and an activity to do away from the screen. For the Bac C and D, the ministry draws lots each year between French and philosophy, and between history and geography, so pupils prepare all four.

These four classes also exist as small Android apps in French that work without internet: [download the trial versions](https://github.com/gomadanyvickdistelpika/tailor-made-tutor/releases/tag/android-0.9.0), or [build them yourself](android/README.md).

## Make one for your child

1. [Open the app](https://gomadanyvickdistelpika.github.io/tailor-made-tutor/) and choose **Make my own**.
2. Go through the six parts together. Let your child pick the buddy and the world.
3. On a phone, use the browser menu and **Add to Home screen**. It then opens like an app.

Everything is saved in that browser only. If you clear the browser data it is gone, so save a copy in **Grown-ups → Share**.

## Run it at home

You need [Python](https://www.python.org/downloads/) 3.8 or newer. Nothing else to install.

1. On this page: **Code → Download ZIP**, then unzip it.
2. Windows: double-click `start.bat`. Mac or Linux: run `sh start.sh`.

To let phones and tablets on your home Wi-Fi use it, run `python serve.py --share` and open the address it prints. One computer can serve the whole house, or a small classroom.

Then, if you want, [connect the free AI helper](docs/AI-HELPER.md).

## Make your own version

Press **Fork** on GitHub, then in your copy go to **Settings → Pages** and choose **GitHub Actions**. You get your own web address for free. [Make it yours](docs/MAKE-IT-YOURS.md) shows how to add a child, a country, a language or lessons, mostly without programming.

## Please know

- This is a helper for practice at home. It does not replace a teacher, a therapist or a parent, and its records are not grades.
- **No teacher has checked the lessons yet.** Most country maps go by the usual age of each class. They are not official programmes, even where the topics follow one. Compare with the school book.
- If you switch on the AI helper, it can be wrong. Stay nearby. See [safety and privacy](docs/SAFETY.md).
- Daniel's and Zion's examples run on this shared app, with new drawings. They are not copies of the original home apps.

## Help us

Teachers, parents, translators and developers are welcome. The most useful things now: a teacher's check of the lessons, more countries, more languages (Lingala, Mooré, Arabic, Polish, Irish…), and lessons for teenagers. See [CONTRIBUTING](CONTRIBUTING.md).

## Thanks

This project learned a lot from OATutor, Oppia, Kolibri, GCompris, FSRS, MathCrew, Mentar, Natna AI and Ollama. [CREDITS](CREDITS.md) says what we took from each.

Free to use, copy and change under the [MIT licence](LICENSE).

---

### En français

Un tuteur gratuit, fait sur mesure pour un enfant : on choisit le personnage, le décor, l'école, le rythme et la façon d'expliquer. Sans compte, sans publicité, et il marche sans internet après la première visite. [Ouvrir l'application](https://gomadanyvickdistelpika.github.io/tailor-made-tutor/), puis choisir « Français » en haut, ou [essayer l'exemple d'Awa](https://gomadanyvickdistelpika.github.io/tailor-made-tutor/?try=awa).
