// Game State
const state = {
    currentPlayer: 1, // 1 or 2
    positions: { 1: 1, 2: 1 }, // Both start at 1
    isRolling: false,
    gameOver: false,
};

// Configuration
const BOARD_SIZE = 100;
const ROWS = 10;
const COLS = 10;

// Mapping snakes (from head to tail) and ladders (from bottom to top)
const snakes = {
    16: 6,
    47: 26,
    49: 11,
    56: 53,
    62: 19,
    64: 60,
    87: 24,
    93: 73,
    95: 75,
    98: 78
};

const ladders = {
    1: 38,
    4: 14,
    9: 31,
    21: 42,
    28: 84,
    36: 44,
    51: 67,
    71: 91,
    80: 100
};

// DOM Elements
const elements = {
    board: document.getElementById('game-board'),
    diceValue: document.getElementById('dice-value'),
    dice: document.getElementById('dice'),
    rollBtn: document.getElementById('roll-button'),
    resetBtn: document.getElementById('reset-button'),
    actionMsg: document.getElementById('action-message'),
    activePlayerBadge: document.getElementById('active-player-badge'),
    p1Pos: document.getElementById('p1-position'),
    p2Pos: document.getElementById('p2-position'),
    winModal: document.getElementById('win-modal'),
    winnerText: document.getElementById('winner-text'),
    playAgainBtn: document.getElementById('play-again-btn')
};

// Tokens
let token1, token2;
// Store cell elements by ID for easy position lookup
const cells = {};

function initGame() {
    createBoard();
    createTokens();
    drawConnections();
    bindEvents();
    updateUI();
}

function createBoard() {
    elements.board.innerHTML = '';

    // Add SVG overlay for lines
    const svgOverlay = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svgOverlay.classList.add("board-svg-overlay");
    svgOverlay.id = "connection-layer";
    elements.board.appendChild(svgOverlay);

    // Boustrophedon ordering (alternating directions)
    for (let row = ROWS - 1; row >= 0; row--) {
        // If row is even (index from bottom), right to left (10-1)
        // If row is odd, left to right (1-10)
        let isLeftToRight = (ROWS - 1 - row) % 2 === 0;

        for (let col = 0; col < COLS; col++) {
            let actualCol = isLeftToRight ? col : (COLS - 1 - col);
            let cellNum = (row * COLS) + actualCol + 1;

            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.id = `cell-${cellNum}`;
            cell.innerText = cellNum;

            elements.board.appendChild(cell);
            cells[cellNum] = cell;
        }
    }
}

function createTokens() {
    // Player 1
    token1 = document.createElement('div');
    token1.classList.add('token', 'token-p1');
    elements.board.appendChild(token1);

    // Player 2
    token2 = document.createElement('div');
    token2.classList.add('token', 'token-p2');
    elements.board.appendChild(token2);

    // Initial positioning
    setTimeout(() => {
        moveTokenToCell(token1, 1, -5, -5); // Offset slightly
        moveTokenToCell(token2, 1, 5, 5);
    }, 100);
}

function moveTokenToCell(token, cellNum, offsetX = 0, offsetY = 0) {
    const targetCell = cells[cellNum];
    if (!targetCell) return;

    // Calculate position relative to the board
    const boardRect = elements.board.getBoundingClientRect();
    const cellRect = targetCell.getBoundingClientRect();

    // Center token in cell
    const left = cellRect.left - boardRect.left + (cellRect.width / 2) - 15 + offsetX;
    const top = cellRect.top - boardRect.top + (cellRect.height / 2) - 15 + offsetY;

    token.style.left = `${left}px`;
    token.style.top = `${top}px`;
}

function drawConnections() {
    const svg = document.getElementById('connection-layer');
    if (!svg) return;

    // We need a short delay to ensure layout is done
    setTimeout(() => {
        // Draw Ladders
        Object.keys(ladders).forEach(start => {
            drawLine(svg, parseInt(start), ladders[start], 'ladder-line');
        });

        // Draw Snakes
        Object.keys(snakes).forEach(start => {
            drawLine(svg, parseInt(start), snakes[start], 'snake-line');
        });
    }, 200);
}

function drawLine(svg, startNum, endNum, className) {
    const startCell = cells[startNum];
    const endCell = cells[endNum];

    if (!startCell || !endCell) return;

    const boardRect = elements.board.getBoundingClientRect();
    const startRect = startCell.getBoundingClientRect();
    const endRect = endCell.getBoundingClientRect();

    const x1 = startRect.left - boardRect.left + startRect.width / 2;
    const y1 = startRect.top - boardRect.top + startRect.height / 2;
    const x2 = endRect.left - boardRect.left + endRect.width / 2;
    const y2 = endRect.top - boardRect.top + endRect.height / 2;

    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", x2);
    line.setAttribute("y2", y2);
    line.setAttribute("class", className);

    // Slight curve to make it look organic (using a path instead of line could be better, but standard line is clean)
    svg.appendChild(line);
}

function bindEvents() {
    elements.rollBtn.addEventListener('click', handleTurn);
    elements.resetBtn.addEventListener('click', resetGame);
    elements.playAgainBtn.addEventListener('click', resetGame);

    // Redraw lines on resize
    window.addEventListener('resize', () => {
        const svg = document.getElementById('connection-layer');
        if (svg) {
            Array.from(svg.children).forEach(c => c.remove());
            drawConnections();

            // Reposition tokens on current spots
            moveTokenToCell(token1, state.positions[1], -5, -5);
            moveTokenToCell(token2, state.positions[2], 5, 5);
        }
    });
}

function updateUI() {
    // Current player badge
    elements.activePlayerBadge.innerText = `Player ${state.currentPlayer}`;
    elements.activePlayerBadge.className = `player-badge p${state.currentPlayer}-active`;

    // Stats positions
    elements.p1Pos.innerText = state.positions[1];
    elements.p2Pos.innerText = state.positions[2];

    // Roll button State
    elements.rollBtn.disabled = state.isRolling || state.gameOver;
}

function showMessage(msg) {
    elements.actionMsg.innerText = msg;
    elements.actionMsg.style.animation = 'none';
    elements.actionMsg.offsetHeight; // Trigger reflow
    elements.actionMsg.style.animation = 'pulseGlow 1s';
}

async function handleTurn() {
    if (state.isRolling || state.gameOver) return;
    state.isRolling = true;
    updateUI();

    const currentPlayerNumber = state.currentPlayer;

    // Roll Animation
    elements.dice.classList.add('rolling');

    // Random dice roll (1-6)
    const steps = Math.floor(Math.random() * 6) + 1;

    // Briefly randomize dice face text during animation
    let rollInterval = setInterval(() => {
        elements.diceValue.innerText = Math.floor(Math.random() * 6) + 1;
    }, 100);

    // Wait for roll animation to finish
    await new Promise(resolve => setTimeout(resolve, 600));

    clearInterval(rollInterval);
    elements.dice.classList.remove('rolling');
    elements.diceValue.innerText = steps;

    showMessage(`Player ${currentPlayerNumber} rolled a ${steps}!`);

    // Move logic
    let currentPos = state.positions[currentPlayerNumber];
    let newPos = currentPos + steps;

    // Bounce back if exceeding 100
    if (newPos > BOARD_SIZE) {
        showMessage(`Player ${currentPlayerNumber} rolled too high!`);
        newPos = currentPos; // stay in place
    }

    // Attempt moving step by step (visual polish) - simplifying for reliability here, moving straight to end
    await animateMove(currentPlayerNumber, newPos);

    // Check Snakes and Ladders
    let finalPos = newPos;
    if (ladders[newPos]) {
        await new Promise(resolve => setTimeout(resolve, 500)); // Paws to realize what happened
        showMessage(`Amazing! Player ${currentPlayerNumber} found a ladder! climb up!`);
        finalPos = ladders[newPos];
        await animateMove(currentPlayerNumber, finalPos);
    } else if (snakes[newPos]) {
        await new Promise(resolve => setTimeout(resolve, 500));
        showMessage(`Oh no! Player ${currentPlayerNumber} got bitten by a snake!`);
        finalPos = snakes[newPos];
        await animateMove(currentPlayerNumber, finalPos);
    }

    state.positions[currentPlayerNumber] = finalPos;

    if (finalPos === BOARD_SIZE) {
        handleWin(currentPlayerNumber);
    } else {
        // Next Turn
        state.currentPlayer = state.currentPlayer === 1 ? 2 : 1;
        state.isRolling = false;
        showMessage(`Player ${state.currentPlayer}'s Turn`);
        updateUI();
    }
}

async function animateMove(playerNum, targetPos) {
    const token = playerNum === 1 ? token1 : token2;
    const offset = playerNum === 1 ? [-5, -5] : [5, 5];

    state.positions[playerNum] = targetPos; // internally update
    moveTokenToCell(token, targetPos, offset[0], offset[1]);

    // Wait for CSS transition (0.5s)
    await new Promise(resolve => setTimeout(resolve, 550));
}

function handleWin(playerNum) {
    state.gameOver = true;
    updateUI();
    showMessage(`Game Over! Player ${playerNum} wins!`);

    elements.winnerText.innerText = `Player ${playerNum} Wins! 🏆`;
    elements.winModal.classList.remove('hidden');
}

function resetGame() {
    state.currentPlayer = 1;
    state.positions = { 1: 1, 2: 1 };
    state.isRolling = false;
    state.gameOver = false;

    elements.diceValue.innerText = "1";
    elements.winModal.classList.add('hidden');

    moveTokenToCell(token1, 1, -5, -5);
    moveTokenToCell(token2, 1, 5, 5);

    showMessage("Game reset! Ready to play.");
    updateUI();
}

// Start app
window.onload = initGame;
