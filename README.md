# XO CLUB — Tic Tac Toe by Sun

A responsive, dark-themed Tic Tac Toe game built with **HTML, CSS, and vanilla JavaScript**.

## Features

- **Two game modes:** Play against the computer or play locally with two players.
- **Three computer difficulty levels:** Easy, Medium, and Unbeatable.
- **Minimax AI:** The Unbeatable level uses the Minimax algorithm to choose optimal moves.
- **Scoreboard:** Tracks wins and draws separately for each game mode.
- **Persistent scores:** Saves scoreboard data in browser `localStorage`.
- **Undo:** Undo the most recent move (or the player's turn against the computer).
- **Sound effects:** Optional synthesized game sounds using the Web Audio API.
- **Keyboard shortcuts:** Use keys 1–9 to play, N for a new round, U to undo, and M to toggle sound.
- **Responsive layout:** Designed for desktop and mobile screens.
- **Custom logo:** Click the logo in the header to load a different image for the current browser session and save it locally when storage is available.

## Play the game

### Run locally

No build tools or package installation are required.

1. Download or clone this repository.
2. Keep `index.html`, `style.css`, `script.js`, and `logo.jpg` in the same folder.
3. Open `index.html` in a modern web browser.

The Google Fonts stylesheet is loaded from Google Fonts; the game itself does not require a JavaScript framework or external game library.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `1`–`9` | Play the corresponding board cell |
| `N` | Start a new round |
| `U` | Undo the last move |
| `M` | Toggle sound |

## Project structure

```text
XO-Club-Tic-Tac-Toe/
├── index.html
├── style.css
├── script.js
├── logo.jpg
├── screenshots/
│   └── game-preview.png
├── README.md
└── LICENSE
```

Add your own gameplay screenshots to the `screenshots/` folder. For example:

```markdown
![XO CLUB gameplay](screenshots/game-preview.png)
```

## Technologies

- HTML5
- CSS3 (Grid, Flexbox, responsive media queries, animations)
- Vanilla JavaScript (DOM APIs, event handling, localStorage)
- Minimax algorithm for the Unbeatable computer level
- Web Audio API for optional sound effects

## Notes

- Scores are stored in the browser's local storage on the current device/browser. They are not synchronized between devices.
- The custom logo selected through the page is stored locally in that browser; the repository's default `logo.jpg` remains unchanged.
- The Unbeatable level is designed to play optimally using Minimax.

## Author

**Sun**  
- Portfolio: https://sunwasifprotfolio.netlify.app/
- GitHub: https://github.com/SunWasif

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).


## Screenshots

### VS Computer Mode
![XO Club - VS Computer](screenshots/vsComputer.png)

### 2 Players Mode
![XO Club - 2 Players](screenshots/2player.png)