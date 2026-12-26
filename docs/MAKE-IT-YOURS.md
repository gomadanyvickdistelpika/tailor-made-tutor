# Make it yours

Most changes need no programming. The files are plain text (JSON) that you can edit on GitHub or in any text editor.

After a change, run these two commands ([Node.js](https://nodejs.org) 20 or newer). The first updates the offline list, the second checks everything.

```
node tools/build-offline-list.mjs
node --test
```

## Add a child

1. Design the buddy in the app.
2. **Grown-ups → Share** and save the design file.
3. Put it in `data/learners/`, for example `sami.json`. Give it an `"id": "sami"`, a `"name"` and a short `"about"` in `en` and `fr`.
4. Add `"sami"` to `data/learners/index.json`.

It now shows on the first page, and `?try=sami` opens it directly. This file is public, so read [what not to include](SAFETY.md#sharing).

## Add lessons

**Without files.** In the app: **Grown-ups → Lessons → Turn a school chapter into lessons**. It writes a message for you to paste into any chatbot, and checks the reply. Read the questions yourself before your child does.

**By hand.** A lesson pack looks like this:

```json
{
  "format": "tailor-made-tutor/pack@1",
  "id": "my-pack",
  "name": "Water, chapter 3",
  "language": "en",
  "subjects": [{ "id": "science", "name": "Science", "icon": "🔬" }],
  "lessons": [
    {
      "id": "water-cycle",
      "subject": "science",
      "title": "The water cycle",
      "goal": "Say how water moves around the Earth.",
      "steps": ["The sun warms the water.", "Water rises as vapour.", "It cools and becomes clouds.", "It falls as rain."],
      "example": { "question": "Why does a puddle disappear?", "steps": ["The sun warms it.", "The water turns into vapour."], "answer": "It evaporates." },
      "hint": "Think about what the sun does to water.",
      "questions": [
        { "q": "What are clouds made of?", "choices": ["Tiny drops of water", "Smoke", "Cotton"], "answer": 0, "because": "Vapour cools and turns into tiny drops." }
      ]
    }
  ]
}
```

`answer` counts from 0, so 0 is the first choice. Paste the pack in **Grown-ups → Lessons**, or put it in `data/packs/` and name it in a class (see below) so every child in that class gets it.

Some extras are optional. A lesson can have a `"passage"`: a text shown above every question. Put ` | ` between the parts of a line to make a table; its first line is the heading. A lesson about something dangerous can have a `"safety"` note: it is shown first, and the tutor drops its jokes for that lesson. A subject can have its own `"language"` (`en` or `fr`), for lessons in a foreign language: the questions are then read aloud in that language, and the help stays in the language of the pack. The English lessons in `data/packs/congo-bepc.json` do this.

Write your own words. Do not copy pages from a school book into a public pack.

## Add a country

1. Copy `data/programmes/anywhere.json` to, for example, `senegal.json`.
2. Change the `id`, the name, the language (`en` or `fr`), the `voice` (such as `fr-FR`), the currency and the helpline.
3. List the classes. Each one has an `id`, a `name` and the usual `age`:

   ```json
   { "id": "ci", "name": "CI", "age": 6, "packs": ["my-pack"] }
   ```

4. Add the file name to `data/programmes/index.json`.

The age chooses the topics and levels, using `data/bands.json`. `packs` is optional. A class can also have its own `skills` list, for example `{"logs": 1, "thales": 1}`, which replaces the list for its age. The exam classes in `data/programmes/congo.json` do this.

## Add a language

Copy `js/lang/fr.js`, translate the right-hand side, and add it in `js/i18n.js`. The tutor's lines are in `js/tutor.js`, and topic names and question texts are in `js/skills.js`. This one is a bigger job, so open an issue first and we can share it.

## Add a character, a world or a topic

- Characters are drawings in code: `js/buddy.js`
- Worlds and their colours: `js/worlds.js`. A test checks that the text stays readable.
- Topics that make their own questions: `js/skills.js`. Each question needs a right answer, three clues that get stronger, and if you can a note for the likely mix-ups.

Use your own drawings. Please do not add film, game or cartoon characters: we do not have the right to publish them. A family can still use a picture their child loves at home with **Use my own picture**, which is never shared.

## How the code is laid out

Plain JavaScript with no build step and no libraries.

| | |
|---|---|
| `js/app.js`, `js/screens/` | the pages |
| `js/learn.js` | what the child knows, levels, spacing, the daily plan |
| `js/skills.js`, `js/packs.js` | questions |
| `js/tutor.js` | the tutor's voice, the AI helper and its checks |
| `js/store.js` | saving, and cleaning anything that is loaded |
| `serve.py` | the small home server |
