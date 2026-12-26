# Sofa Quiz

**A quiz night for your living room.** Questions go on the TV, and everyone answers on their phone. It runs on your laptop, and nobody needs an app or an account.

![The TV before a game: a code to scan, and the players who have joined](docs/lobby.jpg)

- **Quick to start:** two commands, scan a code, play.
- **Your questions:** use the quizzes included, type your own, or have AI write them.
- **Made for mixed ages:** up to 24 people or teams, big buttons and friendly characters.
- **Two looks:** party and Christmas, each with its own characters and music.
- **A surprise ending:** share some news or a video after the winners.

## Set up

You need a laptop, a TV or big screen, and phones on the same Wi-Fi.

1. Install [Node.js](https://nodejs.org), version 22 or newer.
2. Download this project (on GitHub: **Code**, then **Download ZIP**) and unzip it.
3. Open a terminal in that folder and run:

   ```
   npm install
   npm start
   ```

You'll see this menu:

```
1  Play now
2  Write my own questions
3  Make a quiz with AI (needs an API key)
4  Make a quiz with an AI chat you already use (no key)
```

Press Enter, choose a quiz, and it opens in your browser. Next time, you only need `npm start`.

## Play

1. Put the browser window on the TV, with a cable or screen mirroring. Click **Full screen** and **Turn on sound**.
2. Everyone scans the code, types a name and picks a character.
3. Click **Start the quiz**.

![A question on the TV](docs/question.jpg)

![On the phones: joining, then answering in the party and Christmas looks](docs/phones.png)

You get 20 seconds for each question, and faster right answers score more. The game moves on by itself. If you're hosting, you can:

- click **Next**, or press the space bar, to skip ahead
- click **Pause after this** if someone needs a break
- click a player before the game starts to remove them

If a phone locks or loses the Wi-Fi, opening the page again puts that player back in with their score.

| The answer | The winners | The Christmas look |
|---|---|---|
| ![The right answer, with who picked what](docs/reveal.jpg) | ![The top three](docs/final.jpg) | ![The same screen with snow and a cabin](docs/christmas.jpg) |

## Quizzes

**General Knowledge**, **Bible Knowledge** and **Programming Knowledge** are included. There are two Christmas quizzes in `quizzes/extras`. To add those to the list, copy them into a folder called `my-quizzes`, next to this file.

### Write your own

Choose **2** and type them in, or make a text file in `my-quizzes`:

```
Title: Dad is 60
Theme: party

Q: What was Dad's first car?
* Ford Fiesta
- Mini
- Beetle
Fact: He still misses it.

Q: True or false: Dad can swim
* True
- False
```

| Line | Meaning |
|---|---|
| `Title:` | The name shown on the TV |
| `Theme:` | `party` or `christmas` |
| `Q:` | A question |
| `*` | The right answer |
| `-` | A wrong answer, from 1 to 3 of them |
| `Fact:` | Shown after the answer (optional) |
| `Level:` | `easy`, `medium` or `hard` (optional) |
| `#` | A note to yourself |

The game shuffles the answers. If every question has a level, each game builds from easy to hard; otherwise they come in the order you wrote them. If there's a mistake in a file, the game tells you which line.

### Let AI write one

Say what it's about, who's playing and how many questions you want.

| | Without a key: choose **4** | With an API key: choose **3** |
|---|---|---|
| **What you do** | Paste the instructions into any AI chat, copy its reply, come back and press Enter | Paste your key once |
| **Cost** | Nothing extra | About 10 US cents for 10 questions (our estimate) |
| **Can you play too?** | You'll see the questions as you copy them | Yes, they stay hidden |
| **Checking** | Read the answers through yourself | Claude answers every question again without seeing the answers, and any that don't match are dropped |

AI can still get things wrong either way.

<details>
<summary>More about using an API key</summary>

Option 3 uses Claude, through an account at [platform.claude.com](https://platform.claude.com). Paste a key when the game asks, or sign in first:

```
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

The key is only saved if you say yes, in a file called `.sofa-quiz-key` in your home folder. Delete that file to forget it.

The default model, Claude Opus 5.6, needs 30-day data retention. If your organization has zero data retention, set `SOFA_QUIZ_MODEL=claude-opus-5-5`.

</details>

## Add a surprise

These appear as buttons on the TV after a game. Phones are told nothing until you press one.

- **Some news:** copy `surprise/bonus.example.txt` to `surprise/bonus.txt` and change the words. Everyone gets one more question, and the answer reveals your news.
- **A video:** save it as `surprise/video.mp4`.

## If something goes wrong

| Problem | Try this |
|---|---|
| Phones can't open the page | Check they're on the same Wi-Fi as the laptop, and not a guest network. Turn off any VPN. |
| The laptop asks about incoming connections | Allow them. That's how the phones reach the game. |
| The address on the TV looks wrong | Set it yourself: `npm start -- --address http://192.168.1.20:2512` |
| The video won't play | Save it again as an MP4 (H.264). |

## Options

Add these after `npm start --`, for example `npm start -- --questions 20`.

| Option | What it does |
|---|---|
| `--play` | Skip the menu and start with General Knowledge |
| `--quiz my-quizzes/dad-is-60.txt` | Skip the menu and start with this quiz |
| `--questions 20` | Questions in each game (normally 10) |
| `--seconds 30` | Time for each question (normally 20) |
| `--port 3000` | Use another port (normally 2512) |
| `--address http://…` | Address to put in the code on the TV |
| `--no-open` | Don't open the browser |

## Privacy

The game stays on your laptop and your Wi-Fi. If you use AI, the topic and players you describe go to that AI. The clipboard is only read in option 4, when you press Enter after copying the reply.

Only a browser on the laptop can control the game, but anyone on your Wi-Fi can join. It's made for home, so don't put it on the open internet.

## Build on it

Ideas, quizzes and fixes are welcome. It's plain JavaScript with no build step, and `npm test` runs the tests.

| File | What it does |
|---|---|
| `src/cli.js` | The menu |
| `src/server.js` | The game: rules, timing and scores |
| `src/quiz.js` | Reads and writes quiz files |
| `src/prompt.js` | What the AI is asked for, and reading a chat's reply |
| `src/ai.js` | Writes quizzes with an API key |
| `public/screen.*` | The TV |
| `public/phone.*` | The phones |

**To add a quiz,** put the file in `quizzes/`. The tests check that it can be played.

**To add a look:**
1. Copy `public/themes/party.js` and change the characters, symbols and scenery.
2. List it in `public/shared.js`, and in `THEMES` in `src/quiz.js`.
3. Add its colours to `public/base.css` and its tunes to `public/sound.js`.

## Credits

Free to use, change and share under the [MIT licence](LICENSE).

The fonts are Nunito and Shrikhand, under the SIL Open Font License (see `public/fonts`). Bible quotes in the Christmas quizzes come from the World English Bible, and the tunes are traditional. Both are in the public domain.
