(() => {
      'use strict';

      const $ = (id) => document.getElementById(id);
      const cells = [...document.querySelectorAll('.cell')];

      const STORAGE_KEY = 'sun-xo-club-v2';
      const LOGO_STORAGE_KEY = 'sun-xo-club-logo';

      const winLines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
      ];

      const positions = [
        'Top left', 'Top center', 'Top right',
        'Middle left', 'Center', 'Middle right',
        'Bottom left', 'Bottom center', 'Bottom right'
      ];

      const tips = [
        'Own the center early. It gives you the most ways to build a line.',
        'Corners are strong: they help create double-threat forks.',
        'Watch your opponent closely. Blocking is just as important as attacking.',
        'Use keys 1–9 on your keyboard for fast tactical moves.'
      ];

      const state = {
        mode: 'cpu',
        difficulty: 'medium',
        board: Array(9).fill(''),
        moves: [],
        current: 'X',
        gameOver: false,
        completedResult: null,
        winningLine: [],
        round: 1,
        scores: {
          cpu: { X: 0, O: 0, draw: 0 },
          pvp: { X: 0, O: 0, draw: 0 }
        },
        soundOn: false,
        botTimer: null,
        toastTimer: null,
        audioContext: null
      };

      /* ---- Logo Loading & Persistence ---- */
      function initLogo() {
        const img = $('brandLogo');
        const fallback = $('brandFallback');
        const trigger = $('logoTrigger');
        const fileInput = $('logoFileInput');

        function showFallback() {
          img.style.display = 'none';
          fallback.style.display = 'grid';
        }

        function showImage(src) {
          fallback.style.display = 'none';
          img.style.display = 'block';
          img.src = src;
        }

        img.addEventListener('error', showFallback);

        // Load persisted custom logo if available, else default ./logo.jpg
        try {
          const savedLogo = localStorage.getItem(LOGO_STORAGE_KEY);
          if (savedLogo) {
            showImage(savedLogo);
          }
        } catch (_) {
          // Ignore storage restrictions
        }

        trigger.addEventListener('click', () => fileInput.click());

        fileInput.addEventListener('change', (event) => {
          const file = event.target.files && event.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              showImage(reader.result);
              try {
                localStorage.setItem(LOGO_STORAGE_KEY, reader.result);
              } catch (_) {
                // Storage quota exceeded or disabled; still display for current session
              }
              showToast('Custom logo loaded!');
            }
          };
          reader.readAsDataURL(file);
        });
      }

      /* ---- Score Persistence ---- */
      function safeLoad() {
        try {
          const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
          if (!saved || typeof saved !== 'object') return;
          for (const mode of ['cpu', 'pvp']) {
            const values = saved.scores && saved.scores[mode];
            if (values) {
              for (const key of ['X', 'O', 'draw']) {
                const value = Number(values[key]);
                if (Number.isSafeInteger(value) && value >= 0) {
                  state.scores[mode][key] = value;
                }
              }
            }
          }
        } catch (_) {
          // Continue without persistence
        }
      }

      function saveScores() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ scores: state.scores }));
        } catch (_) {
          // Ignore storage errors
        }
      }

      /* ---- Game Logic ---- */
      function getResult(board) {
        for (const line of winLines) {
          const [a, b, c] = line;
          if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return { winner: board[a], line };
          }
        }
        return board.every(Boolean) ? { winner: 'draw', line: [] } : null;
      }

      function render() {
        cells.forEach((cell, index) => {
          const value = state.board[index];
          const existingMark = cell.querySelector('.mark');
          const desiredSymbol = value === 'X' ? '×' : (value === 'O' ? '○' : '');

          if (desiredSymbol) {
            if (!existingMark || existingMark.textContent !== desiredSymbol) {
              cell.replaceChildren();
              const mark = document.createElement('span');
              mark.className = 'mark';
              mark.textContent = desiredSymbol;
              cell.append(mark);
            }
          } else {
            cell.replaceChildren();
          }

          cell.classList.toggle('x', value === 'X');
          cell.classList.toggle('o', value === 'O');
          cell.classList.toggle('winner', state.winningLine.includes(index));
          cell.disabled = state.gameOver || Boolean(value) || (state.mode === 'cpu' && state.current === 'O');
          cell.setAttribute(
            'aria-label',
            `${positions[index]}, ${value || 'empty'}${state.winningLine.includes(index) ? ', winning square' : ''}`
          );
        });

        const dot = $('turnDot');
        dot.classList.remove('o', 'done');
        if (state.gameOver) {
          dot.textContent = '✓';
          dot.classList.add('done');
        } else {
          dot.textContent = state.current === 'X' ? '×' : '○';
          if (state.current === 'O') dot.classList.add('o');
        }

        let statusText;
        if (state.gameOver) statusText = 'Round complete';
        else if (state.mode === 'cpu' && state.current === 'O') statusText = 'Computer is thinking…';
        else if (state.mode === 'pvp') statusText = `Player ${state.current === 'X' ? '1' : '2'}’s turn`;
        else statusText = 'Your turn';

        $('turnText').textContent = statusText;
        $('boardHint').textContent = state.mode === 'cpu'
          ? 'You are X · Computer is O'
          : 'Player 1 is X · Player 2 is O';
        $('roundLabel').textContent = `ROUND ${String(state.round).padStart(2, '0')}`;

        const scores = state.scores[state.mode];
        $('xScore').textContent = scores.X;
        $('oScore').textContent = scores.O;
        $('drawScore').textContent = scores.draw;
        $('xLabel').textContent = state.mode === 'cpu' ? 'You · X' : 'Player 1 · X';
        $('oLabel').textContent = state.mode === 'cpu' ? 'Computer · O' : 'Player 2 · O';

        $('undoButton').disabled = state.moves.length === 0;
        $('cpuMode').classList.toggle('active', state.mode === 'cpu');
        $('pvpMode').classList.toggle('active', state.mode === 'pvp');
        $('cpuMode').setAttribute('aria-pressed', String(state.mode === 'cpu'));
        $('pvpMode').setAttribute('aria-pressed', String(state.mode === 'pvp'));
        $('difficultyLine').hidden = state.mode !== 'cpu';

        $('soundButton').setAttribute('aria-pressed', String(state.soundOn));
        $('soundLabel').textContent = state.soundOn ? 'Sound on' : 'Sound off';
        $('soundButton').firstChild.textContent = state.soundOn ? '♫ ' : '♪ ';
      }

      function clearBotTimer() {
        if (state.botTimer !== null) {
          clearTimeout(state.botTimer);
          state.botTimer = null;
        }
      }

      function startRound(increment = false) {
        clearBotTimer();
        if (increment) state.round += 1;
        state.board = Array(9).fill('');
        state.moves = [];
        state.current = 'X';
        state.gameOver = false;
        state.completedResult = null;
        state.winningLine = [];
        $('tipText').textContent = tips[(state.round - 1) % tips.length];
        render();
      }

      function showToast(message) {
        const toast = $('toast');
        toast.textContent = message;
        toast.classList.add('visible');
        clearTimeout(state.toastTimer);
        state.toastTimer = setTimeout(() => toast.classList.remove('visible'), 2200);
      }

      /* ---- Web Audio Tactical Tones ---- */
      function playTone(frequency, duration = 0.07, type = 'triangle') {
        if (!state.soundOn) return;
        try {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          if (!AudioContextClass) return;
          state.audioContext ||= new AudioContextClass();
          if (state.audioContext.state === 'suspended') state.audioContext.resume();

          const osc = state.audioContext.createOscillator();
          const gain = state.audioContext.createGain();
          osc.type = type;
          osc.frequency.value = frequency;

          const now = state.audioContext.currentTime;
          gain.gain.setValueAtTime(0.05, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

          osc.connect(gain);
          gain.connect(state.audioContext.destination);
          osc.start(now);
          osc.stop(now + duration);
        } catch (_) {
          // Audio optional
        }
      }

      function finishRound(result) {
        state.gameOver = true;
        state.completedResult = result.winner;
        state.winningLine = result.line;

        if (result.winner === 'draw') {
          state.scores[state.mode].draw += 1;
          showToast('Draw! Well played by both sides.');
          playTone(280, 0.14, 'sine');
        } else {
          state.scores[state.mode][result.winner] += 1;
          const winnerName = state.mode === 'cpu'
            ? (result.winner === 'X' ? 'You' : 'Computer')
            : `Player ${result.winner === 'X' ? '1' : '2'}`;
          showToast(`${winnerName} wins the round!`);
          playTone(520, 0.1, 'triangle');
          window.setTimeout(() => playTone(680, 0.14, 'triangle'), 95);
        }

        saveScores();
        render();
      }

      function makeMove(index, player = state.current) {
        if (!Number.isInteger(index) || index < 0 || index > 8) return;
        if (state.gameOver || state.board[index] || player !== state.current) return;
        if (state.mode === 'cpu' && player === 'O') return;

        state.board[index] = player;
        state.moves.push({ index, player });
        playTone(player === 'X' ? 460 : 370, 0.06);

        const result = getResult(state.board);
        if (result) {
          finishRound(result);
          return;
        }

        state.current = player === 'X' ? 'O' : 'X';
        render();

        if (state.mode === 'cpu' && state.current === 'O') {
          clearBotTimer();
          state.botTimer = window.setTimeout(computerMove, 380);
        }
      }

      /* ---- AI Engine ---- */
      function availableMoves(board) {
        const moves = [];
        board.forEach((val, i) => { if (!val) moves.push(i); });
        return moves;
      }

      function minimax(board, player, depth = 0) {
        const result = getResult(board);
        if (result) {
          if (result.winner === 'O') return { score: 10 - depth, index: -1 };
          if (result.winner === 'X') return { score: depth - 10, index: -1 };
          return { score: 0, index: -1 };
        }

        const maximizing = player === 'O';
        let best = { score: maximizing ? -Infinity : Infinity, index: -1 };

        for (const index of availableMoves(board)) {
          board[index] = player;
          const outcome = minimax(board, player === 'O' ? 'X' : 'O', depth + 1);
          board[index] = '';

          if (maximizing ? outcome.score > best.score : outcome.score < best.score) {
            best = { score: outcome.score, index };
          }
        }
        return best;
      }

      function findImmediateMove(board, player) {
        for (const index of availableMoves(board)) {
          board[index] = player;
          const wins = getResult(board)?.winner === player;
          board[index] = '';
          if (wins) return index;
        }
        return -1;
      }

      function chooseComputerMove() {
        const moves = availableMoves(state.board);
        if (!moves.length) return -1;

        if (state.difficulty === 'easy') {
          return moves[Math.floor(Math.random() * moves.length)];
        }

        if (state.difficulty === 'medium') {
          const winningMove = findImmediateMove(state.board, 'O');
          if (winningMove !== -1) return winningMove;
          const blockingMove = findImmediateMove(state.board, 'X');
          if (blockingMove !== -1) return blockingMove;
          if (Math.random() < 0.25) {
            return moves[Math.floor(Math.random() * moves.length)];
          }
          const preferred = [4, 0, 2, 6, 8, 1, 3, 5, 7].filter((i) => !state.board[i]);
          return preferred[0];
        }

        return minimax(state.board.slice(), 'O').index;
      }

      function computerMove() {
        state.botTimer = null;
        if (state.gameOver || state.mode !== 'cpu' || state.current !== 'O') return;

        const index = chooseComputerMove();
        if (index < 0) return;

        state.board[index] = 'O';
        state.moves.push({ index, player: 'O' });
        playTone(360, 0.06);

        const result = getResult(state.board);
        if (result) {
          finishRound(result);
          return;
        }

        state.current = 'X';
        render();
      }

      function undoMove() {
        if (!state.moves.length) return;
        clearBotTimer();

        if (state.gameOver && state.completedResult) {
          if (state.completedResult === 'draw') {
            state.scores[state.mode].draw = Math.max(0, state.scores[state.mode].draw - 1);
          } else {
            state.scores[state.mode][state.completedResult] = Math.max(
              0,
              state.scores[state.mode][state.completedResult] - 1
            );
          }
          saveScores();
        }

        state.completedResult = null;
        const count = state.mode === 'cpu' && state.moves.length >= 2 ? 2 : 1;
        for (let i = 0; i < count; i += 1) {
          state.moves.pop();
        }

        state.board = Array(9).fill('');
        state.moves.forEach(({ index, player }) => {
          state.board[index] = player;
        });

        state.current = state.moves.length % 2 === 0 ? 'X' : 'O';
        state.gameOver = false;
        state.winningLine = [];
        render();

        if (state.mode === 'cpu' && state.current === 'O') {
          state.botTimer = window.setTimeout(computerMove, 300);
        }

        showToast(state.mode === 'cpu' ? 'Last turn undone' : 'Last move undone');
      }

      function setMode(mode) {
        if (state.mode === mode) return;
        state.mode = mode;
        state.round = 1;
        startRound(false);
        showToast(mode === 'cpu' ? 'vs Computer mode' : '2 Players mode');
      }

      function toggleSound() {
        state.soundOn = !state.soundOn;
        render();
        if (state.soundOn) playTone(560, 0.08);
      }

      /* ---- Event Listeners ---- */
      cells.forEach((cell, index) => cell.addEventListener('click', () => makeMove(index)));
      $('cpuMode').addEventListener('click', () => setMode('cpu'));
      $('pvpMode').addEventListener('click', () => setMode('pvp'));

      $('difficulty').addEventListener('change', (event) => {
        state.difficulty = event.target.value;
        startRound(false);
        const label = event.target.options[event.target.selectedIndex].text;
        showToast(`Computer level: ${label}`);
      });

      $('newRoundButton').addEventListener('click', () => {
        startRound(true);
        showToast('Fresh board. Your move!');
      });

      $('resetScoresButton').addEventListener('click', () => {
        state.scores = {
          cpu: { X: 0, O: 0, draw: 0 },
          pvp: { X: 0, O: 0, draw: 0 }
        };
        state.round = 1;
        saveScores();
        startRound(false);
        showToast('All scores reset');
      });

      $('undoButton').addEventListener('click', undoMove);
      $('soundButton').addEventListener('click', toggleSound);

      $('helpButton').addEventListener('click', () => $('helpDialog').showModal());
      $('closeHelpButton').addEventListener('click', () => $('helpDialog').close());
      $('helpDialog').addEventListener('click', (event) => {
        if (event.target === $('helpDialog')) $('helpDialog').close();
      });

      document.addEventListener('keydown', (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.target instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)) return;
        if ($('helpDialog').open && event.key !== 'Escape') return;

        if (/^[1-9]$/.test(event.key)) {
          event.preventDefault();
          makeMove(Number(event.key) - 1);
          return;
        }

        const key = event.key.toLowerCase();
        if (key === 'n') {
          startRound(true);
          showToast('Fresh board. Your move!');
        } else if (key === 'u') {
          undoMove();
        } else if (key === 'm') {
          toggleSound();
        }
      });

      initLogo();
      safeLoad();
      render();
    })();
