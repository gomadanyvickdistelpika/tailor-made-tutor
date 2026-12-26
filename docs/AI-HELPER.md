# The AI helper

The tutor works without AI. If you switch the helper on, your child can also type questions to the buddy, such as "I don't understand".

The app works out every answer itself. It gives the AI the right answer and the correct clues, and the AI only puts them in other words.

## Free, on your own computer

You need a computer with about 8 GB of memory or more. Questions stay in your home.

1. Install [Ollama](https://ollama.com/download).
2. Download a model. Open a terminal and type:

   ```
   ollama pull gemma3:4b
   ```

   It is a few gigabytes, so use Wi-Fi. If the computer is slow, try a smaller model.
3. Start the tutor with `start.bat` (Windows) or `sh start.sh` (Mac, Linux). The AI helper on your computer does not work from the public website, only from this local copy.
4. In the app: **Grown-ups → AI helper → AI on our computer → Test the connection**.
5. Choose the model, read the note, and switch on the agreement.
6. Ask it a few questions yourself before your child does.

Phones on your Wi-Fi can use it too if you start with `python serve.py --share`.

**It says it cannot connect.** Check that Ollama is running, and that the address in your browser starts with `http://localhost:8017`.

**It is slow.** The first answer takes longest, because the model has to load. A computer without a graphics card can take 10 seconds or more.

**Ollama is on another address.** Set `TUTOR_AI` before you start, for example `TUTOR_AI=http://127.0.0.1:1234` for LM Studio.

## Another AI server

A school or a parent can use any server that works like the OpenAI chat API (`/v1/models` and `/v1/chat/completions`). It must use `https` and accept requests from this website.

**Check the age rules first.** Many online AI services do not allow children, or do not allow apps made for children. For example, the [Gemini API terms](https://ai.google.dev/gemini-api/terms) say it may not be used in apps directed at people under 18. That is why this project does not offer Gemini.

The key you type is saved in that browser only. Anyone who uses the browser could read it, so use a key with a spending limit.

## What is sent

Sent: the question on screen, its choices, answer and clues, the class, the interests, the buddy's name, and the last few chat messages.

Never sent: your child's name, picture, progress or design.

If a message looks like an address, a phone number, a password or an email, it is not sent. If it looks like a child in danger or very sad, it is not sent either. The child sees a kind message and, where we have one, a children's helpline.

## What it cannot promise

The app hides replies that give the answer away, contain links, use unkind words or ask for personal details. It uses simple word lists, so it will miss some things and block some harmless ones. Small models also make mistakes in their explanations. In our own tests a small model once suggested a wrong method for a percentage, which is why the app now gives it the correct clues. Stay nearby.

Models sold as "uncensored" or "abliterated" have had their safety training removed. The app does not list the ones it recognises. Do not use them with children.
