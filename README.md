![Table for One: eight quiet games at a café table](art/cover.jpg)

# Table for One

Eight quiet games for one, at a walnut table by the window of an old café.

### [▶ Play it now](https://ivascaflavius.github.io/table-for-one/)

Nothing to download and no account. It runs in the browser on phones, tablets and computers, and you can install it from there to play offline. In English and Romanian.

## The games

| Game | What you do |
|---|---|
| **Steam Pipes** | Turn the pipes until every gauge has enough pressure and nothing leaks |
| **Don't Spill** | Lift the empty saucers and leave the full cups covered. You never have to guess |
| **Jigsaw** | Put twelve paintings back together, or your own photo |
| **Sliding Blocks** | Free the key from a crowded drawer. 180 drawers, up to 40 moves deep |
| **Small Change** | Slide equal coins together, and save tips for when you're stuck |
| **Memory** | Find the pairs in as few turns as you can |
| **Tic-Tac-Toe** | Best of three against the waiter, with Rock Paper Scissors for who starts |
| **Four in a Row** | Line up four discs before he does |

Each has three levels, **Mild**, **Medium** and **Strong**, and up to three stars on each.

## Around the table

- **The café fills up** as you collect stars: a lamp, a gramophone, a cat.
- **Today's table** is one puzzle a day, the same for everyone.
- **Share a round,** and a friend gets exactly the same board.
- **Leave any time.** Every game keeps its own unfinished round.
- No countdowns, no lives, no ads. Nothing is sent anywhere, and your photos never leave your device.

Two of you? Try [Dozen Duels](https://github.com/ivascaflavius/dozen-duels).

## Run it yourself

There's no build step and nothing to install. Serve the folder and open it:

```
python3 -m http.server 4173
```

Run the tests with Node 22 or later:

```
npm test
```

### Change it

[SPEC.md](SPEC.md) has the rules of every game and explains how it all works. In short:

- `js/games/`: one folder per game, with its rules, screen and how-to-play
- `js/shell/`: what the games share, such as rounds, stars, sound, the café and the waiter
- `js/screens/`: menus and dialogs
- `js/text/`: all wording, in English and Romanian
- `images/`: the café, the waiter, and what everything is made of
- `pictures/`: the jigsaw paintings

Three things to remember:

- After adding or removing a file, run `node tools/list-files.js`, or it won't work offline. A test checks this.
- If the same seed would now give a different board, raise that game's `makerVersion`, so old links and saved rounds aren't misread.
- Local copies skip the offline copy, so your edits always show. Add `?sw` to the address to try it.

### Publish it

Pushing to `main` runs the tests and publishes to GitHub Pages if they pass. In the repository, Settings > Pages > Source must be "GitHub Actions". In your own copy, change the web addresses in `index.html` and `js/screens/dialogs.js` too.

## Credits

An idea by [Flavius Ivașca](https://github.com/ivascaflavius), expanded and built using AI. The café, the waiter, the things around him and the jigsaw paintings are AI-generated pictures. The boards, pipes, coins and cards are drawn in code.

Lettering: [Yeseva One](https://fonts.google.com/specimen/Yeseva+One) by Jovanny Lemonad, under the [SIL Open Font License](fonts/LICENSE-yeseva.txt).

## License

[MIT](LICENSE) for the code. Use it, change it and share it.
