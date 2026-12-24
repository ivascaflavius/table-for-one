# Table for One: specification

How the game works and why it's built the way it is. For playing it and running the code, see the [README](README.md).

## 1. Overview

Table for One is a collection of eight games for one player: six puzzles, and two short games against the computer. You sit at a walnut table by the window of an old café. Every game is laid out on that table, and as you collect stars the café around it comes to life.

It's the solo companion to [Dozen Duels](https://github.com/ivascaflavius/dozen-duels), and replaces the older separate Tic-Tac-Toe, Pipes and Memory games.

**Player:** one person with a few quiet minutes, on a phone, tablet or computer.

**Principles**
- Every game is understandable within about 10 seconds.
- A round takes 1 to 10 minutes and can be left at any moment without losing anything.
- Every puzzle can be solved. Losing is never down to a bad board.
- No pressure: no lives, no countdowns, no reminders, no ads.
- No accounts and no server. A static site on GitHub Pages that works offline.

**Out of scope**
- A second player, on one screen or online. That's Dozen Duels.
- Global leaderboards
- Dots and Boxes, Nine Men's Morris, Reversi and Checkers. Dozen Duels has them, with a computer opponent, and About links to it.

### Decisions

| Question | Answer |
|---|---|
| Languages | English and Romanian |
| Light and dark | Both, following the device: the café by day and in the evening |
| Sound | Effects and quiet music, made in the browser |
| Orientation | Upright and on its side |
| Published | GitHub Pages, from a public repository |
| Saved data | Settings, unfinished rounds, stars and records, with a backup |

## 2. How it plays

### 2.1 From the menu to a round

1. The menu shows the café and eight tiles, plus **Today's table** (see 5.2).
2. Tapping a tile opens that game's page: three levels, the stars earned on each, and the best result.
3. **Play** starts a new round. If one is unfinished, **Continue** comes first.

Each game keeps **its own unfinished round**, so starting Memory doesn't lose a half-finished jigsaw. The menu marks those tiles. Starting a new round over an unfinished one asks first.

### 2.2 Levels

Every game has the same three, named after coffee: **Mild**, **Medium** and **Strong**. Medium is chosen at first, and each game remembers the last one used. All levels are open from the start.

### 2.3 Stars

A finished round earns one to three stars. The best result for each game and level is kept, so there are 8 × 3 × 3 = **72 stars** in all. Replaying can only improve the total.

| Game | ★ | ★★ | ★★★ |
|---|---|---|---|
| Steam Pipes | Solved | Within 1.5 × target | At or under target |
| Don't Spill | Finished after a spill | No spill, hints used | No spill, no hints |
| Jigsaw | Finished | No hints | No hints, no ghost picture |
| Sliding Blocks | Solved | Within 1.25 × fewest moves | Fewest possible moves |
| Small Change | First goal coin | Second goal coin | Third goal coin |
| Memory | Finished | Within the good target | Within the great target |
| Tic-Tac-Toe | Won on the deciding throw | Won on rounds, or with undo | Won 2–0 on rounds, without undo |
| Four in a Row | Draw | Won, with undo | Won, without undo |

- Using a hint in Steam Pipes or Sliding Blocks limits the round to two stars.
- Time is shown at the end and kept as a record where it makes sense, but **never affects stars**.
- Numbers come from the rules in section 3 and sit together in one file, so they're easy to tune.

### 2.4 Undo and hints

- **Undo** is free and unlimited in Steam Pipes and Sliding Blocks, and takes the move off the count. It's available against the computer too. Small Change sells it (see 3.5). Don't Spill, Memory and Jigsaw have none, because a move there reveals something or is already free to change.
- **Hints** explain, not just point: "These two saucers can't both be full, so this one is safe." Memory, Small Change and the two versus games have none.

## 3. The games

| # | Game | Type | Length | Boards come from |
|---|---|---|---|---|
| 1 | Steam Pipes | Puzzle | 2 to 5 min | A seed |
| 2 | Don't Spill | Puzzle | 2 to 6 min | A seed |
| 3 | Jigsaw | Puzzle | 3 to 10 min | A picture and a seed |
| 4 | Sliding Blocks | Puzzle | 2 to 8 min | A prepared set |
| 5 | Small Change | Puzzle | 5 to 10 min | A seed |
| 6 | Memory | Puzzle | 1 to 4 min | A seed |
| 7 | Tic-Tac-Toe | Against the waiter | 1 to 2 min | |
| 8 | Four in a Row | Against the waiter | 3 min | |

The numbers were checked by simulation and are meant to be adjusted by playing.

### 3.1 Steam Pipes
Bring the café's old coffee machine back to life.

- A grid of pipe pieces, one boiler and one or more gauges. **Tap a piece to turn it a quarter.** Pieces are straight, corner, T and cross.
- **Solved** when every gauge has enough pressure and nothing leaks. Arrows in the pipes show which way the steam goes, away from the boiler, and an open end that has steam puffs. A pipe that's cut off loses its steam at once.
- **Pressure:** steam leaves the boiler with a set pressure and loses 1 for each piece it passes on the shortest open route. Each gauge shows the least it needs, so a long detour may not be enough.
- **Valves:** a valve blocks its pipe until the handwheel with the same mark has steam. The marks are a dot and a cross, never anything that looks like an arrow. Once open, it stays open only while its handwheel has steam.
- Any arrangement that meets the goal counts, not only the one it was made from.

| Level | Grid | Gauges | Pressure matters | Valves |
|---|---|---|---|---|
| Mild | 5 × 6 | 1 | No | 0 |
| Medium | 6 × 8 | 2 | Yes | 0 |
| Strong | 7 × 9 | 3 | Yes | 1 or 2 |

- **Making a board:** build a leak-free network from the boiler to the gauges, set the pressures from its real distances, fill the rest with pieces that don't matter, then turn everything at random. Pieces outside the network can only leak if steam reaches them. A test solves every board from its known answer.
- **Moves:** turning one piece several times in a row is one move. The **target** is how many pieces start out of place compared with the known answer. Another answer may beat it.
- **Working out steam:** spread from the boiler, open the valves whose handwheels have steam, and repeat until nothing changes. If a leak or gauge depends on a valve, this always settles, because opening a valve only ever adds steam.
- **Hint:** turns one wrong piece on the way to a gauge and marks it.

### 3.2 Don't Spill
A tray of covered saucers. Some hold a full cup. Find them without lifting one.

- **Lift** a saucer: if it's safe, a number says how many of its eight neighbours are full. A zero lifts its neighbours too. Lift every safe saucer to finish.
- **Mark** the ones you think are full. Marks don't count for anything and a marked saucer can't be lifted by accident. A number with more marks around it than cups turns red, and the count says how many marks are too many.
- **No guessing, ever.** One safe patch is already lifted at the start, and from there every board can be finished by reasoning alone.
- **Touch:** tap lifts, press and hold marks. A Lift / Mark switch below the board swaps them for people who prefer tapping. With a mouse, right-click marks. Tapping a number whose full neighbours are all marked lifts the rest.
- **A spill** doesn't end the round. The cup is wiped up and marked, and you carry on for one star.

| Level | Grid | Full cups |
|---|---|---|
| Mild | 7 × 9 | 9 |
| Medium | 8 × 11 | 15 |
| Strong | 9 × 13 | 24 |

- **Making a board:** place cups from the seed, then run a solver that uses only what a player could see. If it gets stuck, try the next placement from the same seed. The solver uses single numbers, pairs of numbers, then every possible arrangement along the edge, together with the number of cups left. **Mild and Medium only allow the first two.**
- The seed decides the whole board, starting patch included, so a shared link gives exactly the same one.
- **Hint:** the solver's easiest next step, with its reason in words.
- The tray is laid on its side on a wide screen. On the smallest phones, Strong's saucers are about 30 px. Holding shows an enlarged ring around the chosen saucer before the finger lifts, and sliding away cancels.

### 3.3 Jigsaw
Paintings from the café walls, cut into real jigsaw shapes.

- Pieces wait in a tray. **Drag** one onto the table and it clicks in when it's near its place. Anywhere else, it stays where it's dropped. **Tapping** a piece, then a place, works too.
- The piece being dragged is a layer of its own, so nothing else is painted while it moves. Its place lights up once it's close enough to click in.
- The tray scrolls sideways. A piece is only picked up when the finger moves towards the board, so scrolling never grabs one by accident. An **Edges only** button filters it.
- The finished picture is always a tap away. The **ghost picture** shows it faintly on the board, and costs the third star.

| Level | Pieces | Turned |
|---|---|---|
| Mild | 12 (3 × 4) | No |
| Medium | 24 (4 × 6) | No |
| Strong | 48 (6 × 8) | Yes, tap to turn |

- **The seed** cuts the pieces and shuffles the tray. The knobs are drawn as curves, and every neighbouring pair shares one curve, so there are no gaps.
- **Hint:** puts one piece in its place.
- With one of your own photos in landscape, columns and rows swap.

**The paintings**
- Twelve, made with an AI image generator in one style, ink and watercolour: towns, landscapes and close-ups with detail in every corner. About says how they were made. They're shown in an album, and finished ones get a stamp for each level.
- Cropped to 3:4, 1200 × 1600 px, WebP, under 300 KB each, with a small copy for the album. `tools/prepare-pictures.py` does this and drops all hidden data, which a test checks.
- The small copies are part of the first download. The large ones load quietly once the jigsaw has been opened or the game installed, unless the connection saves data. Then all of them work offline.
- To add one: run the tool, then add its name to `album.js` and to both text files.

**Your own photo**
- "Use my photo" opens the device's picker. The photo is turned the right way up, scaled down to 1600 px and kept **on this device only**. It's never uploaded.
- Up to 12 are kept, each with a Delete button. They're left out of backups and shared links, and earn stars like the others.

### 3.4 Sliding Blocks
The key is stuck in a crowded drawer. Clear its way out.

- A 6 × 6 drawer. Blocks are two or three squares long and slide only along their length. Get the key block out through the gap on the right.
- **Drag** a block as far as it goes. One drag is one move, whatever the distance. With a keyboard, choose a block and use the arrows.
- The **fewest possible moves** is known for every drawer and shown from the start.

| Level | Fewest moves | Drawers |
|---|---|---|
| Mild | 5 to 10 | 60 |
| Medium | 12 to 20 | 60 |
| Strong | 22 to 40 | 60 |

- **Where the drawers come from:** hard ones are too rare to find while someone waits. `tools/make-drawers.js` searches ahead of time and writes a small data file. All of them are found by this tool, never copied from another game or book. Tests solve each one again and check its number.
- A new round always brings the next unsolved drawer, so it plays like the games that make their boards as they go. Solved ones are kept in a list, to play again.
- **Hint:** works out the shortest way from the current position and shows its next move.

### 3.5 Small Change
Slide the coins together, and keep a few for a rainy day.

- A 4 × 4 tray. **Swipe** in one of four directions, or use the arrow keys, and every coin slides that way. Two equal coins that meet become the next one up: 1, 2, 4, 8 and so on. A coin joins only once per swipe.
- After each swipe that moved something, a new coin appears: a 1 nine times out of ten, otherwise a 2.
- **The tip jar** is what makes it ours. Making a coin of 32 or more puts one tip in the jar, which holds up to nine. Tips buy:

| Help | Tips |
|---|---|
| Undo the last swipe | 1 |
| Take one coin off the tray | 2 |
| Swap any two coins | 3 |

- When no coin can move, the round is over unless the jar can still help. It says so, and never ends by itself while there are enough tips.
- Reaching the third goal offers **Keep going** or **Finish**. The best total is kept as a record.

| Level | Tray | Goal coins for ★ / ★★ / ★★★ |
|---|---|---|
| Mild | 5 × 5 | 128 / 256 / 512 |
| Medium | 4 × 4 | 128 / 256 / 512 |
| Strong | 4 × 4, no tip jar | 128 / 256 / 512 |

- **Why these goals:** a simple simulated player always reaches all three on Mild. On Medium it nearly always reaches the first and about one time in eight the third; on Strong it misses the first about one time in five. 1024 would take over a thousand swipes.
- A new coin depends only on the seed, the number of the swipe and the free squares. Undoing and swiping the same way brings the same coin, so undo can't be used to fish for luck.
- Coins differ in size, edge and engraving as well as colour, and always show their value. They belong to no real currency. The colours, sounds and wording are our own, not those of 2048.

### 3.6 Memory
Find the pairs in as few turns as you can.

- Turn over two cards. A pair stays open, anything else turns back. Turning two cards is one turn.
- The cards show things from the café and from its paintings: the cat, a lamp, a tram, a turtle. All stand on the same plain card, cut out of their paintings where needed, and each is recognisable by its shape alone.

| Level | Cards | Great (★★★) | Good (★★) |
|---|---|---|---|
| Mild | 16 | 15 turns | 21 turns |
| Medium | 20 | 19 turns | 26 turns |
| Strong | 30 | 28 turns | 39 turns |

- A player with a perfect memory needs about 1.6 turns for each pair on average. The great target allows 1.9 and the good one 2.6.
- Two wrong cards stay up for about a second. Tapping another card turns them back at once, so nobody waits.

### 3.7 Tic-Tac-Toe
Best of three against the waiter.

- **Rock Paper Scissors decides who starts the first round.** Then the loser of a round starts the next. After a drawn round, whoever didn't start it does.
- First to win two rounds wins. After three rounds, whoever has won more wins.
- **Level after three rounds:** one more throw of Rock Paper Scissors decides it.
- **Levels:** Mild often plays at random. Medium sees wins and threats. Strong plays perfectly except for about one move in eight, because a perfect opponent could never be beaten. Against himself he wins about half.

### 3.8 Four in a Row
- 7 columns by 6 rows. Discs fall to the lowest free space, and four in a line in any direction wins. A full board is a draw.
- **Rock Paper Scissors decides who starts**, since starting is a real advantage. In a rematch the loser starts. After a draw, whoever didn't start does.
- **Touch:** a quick tap just drops. Holding or dragging shows the column first, and releasing drops.
- **Levels:** look-ahead search, deeper at higher levels.

### 3.9 Rock Paper Scissors
- The waiter's choice is made before you choose, and never depends on yours. Matching choices are played again.
- Both fists shake three times and open together, and a tap skips it. It's the face-off from Dozen Duels, in the café's look.
- Settings can turn it off for deciding who starts. Then a coin is tossed.

### 3.10 The waiter
A polite clockwork gentleman in a waistcoat, who plays the two versus games.

- He moves at the edge of the table: thinks, places a piece, bows when he loses. The cog beside his portrait turns while he thinks, faster on Strong.
- He speaks in short lines, seldom, and never mocks. Every line is on screen as text and none is needed to play.
- He answers within 300 ms, plus a short pause so that it feels like a turn.

### 3.11 Names
Games go by the names above. "Don't Spill" was called Tripwire while planning, but Tripwire is a well-known game company. Avoid 2048, Unblock Me, Rush Hour, Connect Four and Minesweeper anywhere in the game, its description or its code.

| English | Romanian |
|---|---|
| Steam Pipes | Țevi cu abur |
| Don't Spill | Nu vărsa! |
| Jigsaw | Puzzle |
| Sliding Blocks | Sertarul blocat |
| Small Change | Mărunțiș |
| Memory | Perechi |
| Tic-Tac-Toe | X și 0 |
| Four in a Row | Patru în linie |
| Mild, Medium, Strong | Slabă, Medie, Tare |

"Table for One" stays the name in both languages.

## 4. The café

### 4.1 Look
- **A storybook café:** drawn in ink and warm watercolour. Everything on the screen follows the paintings: a dark ink outline that wanders a little, matt colour, light from the top left. Never glossy gradients, perfect corners or a system font on a button.
- **The table:** dark walnut planks, seen from above, with nails and the ring of somebody's cup. Everything lies on it.
- **The room:** on the menu you look across the table to the window. In a game only the table is left, so the board stands out. On a wide screen the café fills the left half and the menu lies on the table beside it.
- **Menus are the café's menu card:** old paper with an inked edge, where each thing you can do is a line with an icon, like a dish. The way forward is a painted green sign, other buttons are paper labels, and counts stand on a brass plate. Every item has an icon.
- **Each game is its own object:**

| Game | Made of |
|---|---|
| Steam Pipes | Copper pipes and brass fittings on cream enamel, in a riveted brass frame: the front of the coffee machine |
| Don't Spill | Silver covers and porcelain on a beaded silver tray, on red damask |
| Jigsaw | A gilded picture frame, with the loose pieces in a mahogany box |
| Sliding Blocks | A dovetailed walnut drawer with felt and a brass handle; blocks of oak, mahogany and walnut |
| Small Change | Coins in a leather tray framed in mahogany, and a glass jar that fills with tips |
| Memory | Worn, yellowed cards on green felt, edged with stitched leather |
| Tic-Tac-Toe | Chalk on slate, in a mahogany frame |
| Four in a Row | Ruby and amber glass behind green enamel, in a gilded stand |

- **By day,** the light theme: morning in the street, pale paper. **In the evening,** the dark one: blue dusk, lamplight, and the same paper in a warmer, darker light.
- **Weather** at the window is chosen each day by the date: sun, clouds, rain or snow. It's decoration only.
- **Pictures:** made with an AI image generator, all in one style. `tools/art/` cuts them out, calms them down where text goes on top, adds the numbers to the coins, and saves them small. Chalk, borders, icons, the string of lights in the café and the backs of the cards are drawn in code.
- **Motion:** pieces have a little weight. Most animations last under 400 ms and never hold up the next move. With reduced motion on, they become fades, and steam and weather stand still.
- **Samsung Internet** recolours pages in its own dark mode, and a page can neither stop nor notice it for certain. It ignores `color-scheme`, as a tag and in the styles. The café's menu there shows a note on how to turn it off (⋮, Light sites), until it's dismissed.
- It must not look like Dozen Duels: a dark table with metal, leather and enamel here, pale pine there.

### 4.2 The café fills up
Stars add things to the room, and they stay.

| Stars | What arrives |
|---|---|
| 3 | A reading lamp |
| 8 | A plant on the windowsill |
| 15 | A gramophone, with a second set of tunes |
| 23 | A cat, asleep on the table |
| 32 | A shelf of old clocks |
| 42 | String lights outside |
| 54 | A second table top: a red checked cloth |
| 72 | The golden espresso machine |

- They change how it looks and sounds, never how it plays.
- What's next, and how many stars it takes, is always shown. Nothing is secret.
- Tapping the cat makes it purr. It never sits on the board.

## 5. Coming back

### 5.1 Records
- For each game and level: stars, the best result (moves, turns, total or wins) and rounds finished. For Don't Spill, the best time without a spill or hint.
- Against the waiter: wins, draws and losses for each level.
- Records stay on this device and are never called a leaderboard.
- **Backup:** copy or save as a file, and restore. Restoring keeps the better of the two results.

### 5.2 Today's table
- One puzzle a day, the same for everyone, always on Medium. It takes turns between the six puzzles and never brings the same game two days in a row.
- It's worked out from the date on the device, so it needs no server. The day is fixed when the round starts, even if it ends after midnight.
- The first finished attempt counts, and it can be played again for fun. A small calendar shows the finished days. A missed day is simply empty: no lost streaks, no warnings.
- Its stars count for that game's Medium level, too.
- The jigsaw uses one of the paintings.

### 5.3 Sharing a round
- On the result, after Play again: one line of text and a link to **the same board**. "I freed the key in 14 moves, the fewest possible. Your turn:"
- The link holds the game, level, seed and result, such as `?g=pipes&l=2&s=k3f9x2&v=1&r=18`. It holds nothing about the player.
- `v` is the version of that game's board maker. If the maker has changed since, the game says the board is no longer available and offers a new one.
- Everything in a link is checked before use, and removed from the address afterwards. A bad link opens the menu.
- The versus games and jigsaws of your own photos can't be shared.

## 6. Screens

1. **Menu:** the café, eight tiles with stars, Today's table, Records, Settings, About
2. **Game page:** level, stars, best result, Continue or Play, and the album or the solved drawers where there are any
3. **Rock Paper Scissors,** before the versus games
4. **The game:** its name, level and count on top, the board in the middle, Undo, Hint and Pause within thumb reach
5. **Paused:** Resume, How to play, Start again, Settings, Main menu
6. **Result:** stars, the numbers that count, what arrived in the café, Play again, Next level, Share
7. **Today's table** with its calendar
8. **Records,** with the backup
9. **How to play:** an animation of a few seconds and at most three short lines for each game. Shown before the first round of each game, then from the pause menu
10. **Settings:** language, theme, effects, music, Rock Paper Scissors on or off, how-to-play cards, install, and the table top and tunes once they've arrived
11. **About:** the author, Dozen Duels, privacy, credits, license, version

Settings, About, Records' backup and the list of what's in the café are full pages on the bare table, with a way back at the top. While one is open the café isn't drawn: on some phones it flickered through cards that lay over it. For the same reason a card appears at once, without fading or sliding in, and the weather is one canvas instead of an element for every flake.

On every screen and dialog with more than fits, the title and the buttons stay in place and only the middle scrolls.

## 7. Technical design

### 7.1 Stack
- Plain HTML, CSS and JavaScript modules. No framework, no build step and no outside code.
- `node --test` for tests, and GitHub Actions to publish.
- Installable, with a service worker for offline play.
- It starts from the starter project of the responsive-webapp skill, and takes from Dozen Duels, adapted to one player: the rules and computer players of Tic-Tac-Toe and Four in a Row, Rock Paper Scissors, and the idea behind `demo.js`. Both projects are Flavius's, under the MIT license.

### 7.2 Layout

```
index.html  style.css  LICENSE
manifest.webmanifest  icons/
sw.js                offline copy of every file
art/                 the cover
images/              the café, the waiter, textures and pieces
pictures/            the jigsaw paintings, large and small
js/
  main.js            startup, menu, dialogs
  text.js  text/     all wording: en.js and ro.js
  version.js
  shell/
    round.js         one round: start, moves, undo, hint, result
    stars.js         results into stars, and what's in the café
    records.js  daily.js  share.js  backup.js
    save.js          settings and unfinished rounds
    cafe.js          the room, the weather, the cat
    waiter.js        his drawing and his lines
    versus.js  throw.js  throw-view.js   what both games against him share
    icons.js  dom.js  motion.js
    profile.js  rng.js  settings.js
    pictures.js      fetches a game's pictures before its board is shown
    navigation.js  updates.js  phone.js  errors.js
    audio.js  demo.js
  screens/           play.js, the other screens, dialogs
  games/
    index.js         the list of all games
    steam-pipes/     index.js  rules.js  make.js  view.js  demo.js
    dont-spill/      ...  reason.js
    jigsaw/          ...  album.js  cut.js  photos.js
    sliding-blocks/  ...  drawers.js
    four-in-a-row/   ...  ai.js
tools/
  make-drawers.js    finds the drawers for Sliding Blocks
  list-files.js      updates the offline list in sw.js
  prepare-pictures.py  crops and scales pictures, and removes hidden data
  art/               makes images/ and the icons
tests/
```

The shell never contains rules for a particular game, and a game never touches storage or other games.

### 7.3 What every game provides

```js
export default {
  id: 'pipes',
  makerVersion: 1,            // goes up when the same seed would give a different board
  images: ['pipes'],          // from images/, fetched before the board is shown
  demo,                       // { create(), moves }: how to play, as legal moves

  // Pure: no DOM, no clock, no Math.random()
  create({ level, seed, options }),   // -> state
  reduce(state, move),        // -> new state; the same one if the move isn't allowed
  result(state, { hints, undone, ms }),   // null | { stars, best, count, outcome }
  hint(state),                // optional; -> { move, cells }
  canUndo,                    // undoTo(moves, state) if it's more than one move
  isValidSeed(seed, level),   // optional; also nextSeed and dailySeed
  compact(moves),             // optional; keeps a saved round short

  // Against the waiter only
  waiterReady(state), waiterPause(state), waiterMove(state, round),

  // Screen
  status(state), done(state), title, soundFor(before, after, move), sayFor(before, after, move),
  mount(root, { state, onMove, tell, say, ask }),   // -> { update(state), spot(move), tools, finish() -> ms, destroy() }
};
```

- A round is saved as its level, seed and list of moves, and replayed to restore it. The jigsaw keeps only the last move of each piece.
- `shell/round.js` knows how to play, undo and check any round. `screens/play.js` is the frame around every board.
- A separate random generator for each thing chance decides, all made from the seed.
- Making a board takes at most 300 ms on a mid-range phone. If a maker can't promise that, it runs in a worker, or its boards are prepared ahead of time.

### 7.4 Saved data
- The address `ivascaflavius.github.io` is shared with the other games, so everything has its own prefix: `tableForOne.` for storage, `table-for-one-` for caches and the photo database.
- Saved data carries a version and is checked when read. A round that can't be read is dropped and says so. Stars and records are kept.
- Storage can fail or be full. The game then still plays, and says once that it can't save.

### 7.5 Layout, input and accessibility
- From 320 × 568 up to ultrawide screens, with no page scrolling during a round. On its side, the board is on one side and the controls on the other.
- Controls are at least 44 px. Where a board can't manage that, there's a preview before the move counts.
- Everything works by touch, mouse and keyboard, and jigsaw pieces can be placed without dragging.
- Colour is never the only difference. Boards describe themselves to screen readers, and changes are announced.
- The jigsaw depends on sight. It says so, and Today's table offers another puzzle instead on request.
- Back takes one step: close the dialog, pause the round, return to the menu.
- A round pauses when the page is hidden, and only then.

### 7.6 Sound
- Made in the browser, with no files to download. It starts after the first tap and stops when the page is hidden.
- **Effects:** porcelain, coins, steam, a wooden drawer, cards on felt.
- **Music:** a slow café waltz on piano and accordion, very quiet. The gramophone adds a second set. It plays everywhere, except while a round is paused. Settings opened from there have it, so that its volume can be heard.
- Separate volumes for effects and music, and a mute button on the pause menu. Nothing is told by sound alone.

### 7.7 Performance

| What | Target on a mid-range phone |
|---|---|
| First load, without pictures | Under 300 KB compressed |
| Pictures on the menu | Under 600 KB |
| Response to a tap | Visible within 100 ms |
| Opening a game | Under half a second |
| Dragging a piece of a 48-piece jigsaw | 60 frames a second |

A game's code loads when it's chosen. Nothing is drawn while the page is hidden or still.

### 7.8 Installing, updating, publishing
- An Install button where the browser allows it, and short steps on iPhone. Offered after a finished round, not on the first visit.
- A new version downloads in the background, and an Update button on the menu switches to it. It never interrupts a round.
- Pushing to `main` runs the tests and publishes to `https://ivascaflavius.github.io/table-for-one/` if they pass. In the repository, Settings > Pages > Source must be "GitHub Actions".

### 7.9 Privacy
Nothing is sent anywhere. Settings, results and photos stay on the device. About says so in one line.

## 8. Tests

For every game:
- its rules, every way to finish, and each number of stars, with a result that just earns it and one that just misses
- illegal moves change nothing, and undo restores the exact state
- the same seed always gives the same board, checked against stored examples
- a saved round comes back identical
- the how-to-play demo is made of legal moves

For the boards, over at least 500 seeds for each level:
- Steam Pipes: the known answer solves it
- Don't Spill: the solver finishes it from the starting patch without a guess
- Sliding Blocks: every drawer has the stated fewest moves, and none appears twice
- Jigsaw: neighbouring pieces share the same curve

For the waiter, a few hundred simulated games: Strong beats Medium, Medium beats Mild, and Strong can be beaten.

For the rest: every phrase exists in both languages, pictures carry no hidden data, every file is in `sw.js`, and links are checked safely. What only shows in a browser is checked by hand before a release, in Chrome and in Safari or another WebKit browser: every screen from 320 × 568 to 2560 × 1080, both languages and themes, playing by touch, mouse and keys, Back, and offline.

## 9. Ideas for later

- **Three courses:** a starter, a main and a dessert, three short rounds in a row
- Vanishing Tic-Tac-Toe and Pop Out Four in a Row, from Dozen Duels
- More puzzles: peg solitaire, lights out, nonograms
- More albums of paintings
