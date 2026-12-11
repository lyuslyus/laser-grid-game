const size = 9;
const grid = document.getElementById("grid");
const scoreElement = document.getElementById("score");
const bestElement = document.getElementById("best");
const message = document.getElementById("message");
const messageTitle = document.getElementById("message-title");
const messageText = document.getElementById("message-text");
const startButton = document.getElementById("start-button");

let cells = [];
let player = { row: 4, col: 4 };
let warningCells = new Set();
let laserCells = new Set();
let running = false;
let startedAt = 0;
let cycleTimeout = null;
let laserTimeout = null;
let moveTimeout = null;
let best = Number(localStorage.getItem("laser-grid-best") || 0);

bestElement.textContent = best;

function createGrid() {
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.setAttribute("aria-label", `Case ${row + 1}, ${col + 1}`);
      grid.appendChild(cell);
      cells.push(cell);
    }
  }
  renderPlayer();
}

function cellIndex(row, col) {
  return row * size + col;
}

function renderPlayer() {
  for (const cell of cells) {
    const marker = cell.querySelector(".player");
    if (marker) marker.remove();
  }

  const marker = document.createElement("div");
  marker.className = "player";
  cells[cellIndex(player.row, player.col)].appendChild(marker);
}

function clearLasers() {
  warningCells.forEach(index => cells[index].classList.remove("warning"));
  laserCells.forEach(index => cells[index].classList.remove("laser"));
  warningCells.clear();
  laserCells.clear();
}

function setLasers() {
  clearLasers();

  const laserCount = Math.min(5, 2 + Math.floor((Date.now() - startedAt) / 15000));
  for (let i = 0; i < laserCount; i++) {
    if (Math.random() < 0.5) {
      const row = Math.floor(Math.random() * size);
      for (let col = 0; col < size; col++) {
        warningCells.add(cellIndex(row, col));
      }
    } else {
      const col = Math.floor(Math.random() * size);
      for (let row = 0; row < size; row++) {
        warningCells.add(cellIndex(row, col));
      }
    }
  }

  warningCells.forEach(index => cells[index].classList.add("warning"));

  laserTimeout = setTimeout(() => {
    warningCells.forEach(index => {
      cells[index].classList.remove("warning");
      cells[index].classList.add("laser");
      laserCells.add(index);
    });

    checkCollision();

    laserTimeout = setTimeout(() => {
      clearLasers();
      if (running) cycleTimeout = setTimeout(setLasers, 650);
    }, 650);
  }, 800);
}

function checkCollision() {
  if (laserCells.has(cellIndex(player.row, player.col))) {
    endGame();
  }
}

function movePlayer(rowDelta, colDelta) {
  if (!running) return;
  player.row = Math.max(0, Math.min(size - 1, player.row + rowDelta));
  player.col = Math.max(0, Math.min(size - 1, player.col + colDelta));
  renderPlayer();

  if (laserCells.has(cellIndex(player.row, player.col))) {
    endGame();
  }
}

function updateScore() {
  if (!running) return;
  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
  scoreElement.textContent = elapsed;
  requestAnimationFrame(updateScore);
}

function startGame() {
  clearTimeout(cycleTimeout);
  clearTimeout(laserTimeout);
  clearLasers();

  player = { row: 4, col: 4 };
  renderPlayer();
  running = true;
  startedAt = Date.now();
  scoreElement.textContent = "0";
  message.classList.add("hidden");

  updateScore();
  cycleTimeout = setTimeout(setLasers, 500);
}

function endGame() {
  if (!running) return;
  running = false;
  clearTimeout(cycleTimeout);
  clearTimeout(laserTimeout);
  clearLasers();

  const elapsed = (Date.now() - startedAt) / 1000;
  const score = elapsed.toFixed(1);
  scoreElement.textContent = score;

  if (elapsed > best) {
    best = Number(score);
    localStorage.setItem("laser-grid-best", best);
    bestElement.textContent = best;
  }

  messageTitle.textContent = "Touché !";
  messageText.textContent = `Tu as survécu ${score} secondes.`;
  startButton.textContent = "Recommencer";
  message.classList.remove("hidden");
}

const keyMap = {
  ArrowLeft: [0, -1],
  KeyA: [0, -1],
  ArrowRight: [0, 1],
  KeyD: [0, 1],
  ArrowUp: [-1, 0],
  KeyW: [-1, 0],
  ArrowDown: [1, 0],
  KeyS: [1, 0]
};

window.addEventListener("keydown", event => {
  if (keyMap[event.code]) {
    event.preventDefault();
    if (running) movePlayer(...keyMap[event.code]);
  }
});

document.querySelectorAll("[data-key]").forEach(button => {
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    const [rowDelta, colDelta] = keyMap[button.dataset.key];
    movePlayer(rowDelta, colDelta);
  });
});

startButton.addEventListener("click", startGame);
createGrid();
