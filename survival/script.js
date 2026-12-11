const rows = 9;
const columns = 9;
const island = document.getElementById("island");
const log = document.getElementById("log");
const endScreen = document.getElementById("end-screen");
const endTitle = document.getElementById("end-title");
const endText = document.getElementById("end-text");

const ui = {
  day: document.getElementById("day"),
  phase: document.getElementById("phase"),
  health: document.getElementById("health"),
  hunger: document.getElementById("hunger"),
  wood: document.getElementById("wood"),
  stone: document.getElementById("stone"),
  berries: document.getElementById("berries"),
  progress: document.getElementById("objective-progress"),
  shelter: document.getElementById("shelter"),
  fire: document.getElementById("fire"),
  eat: document.getElementById("eat")
};

const resourceSpots = [
  { row: 1, col: 1, type: "wood", amount: 2 },
  { row: 1, col: 4, type: "stone", amount: 1 },
  { row: 1, col: 7, type: "wood", amount: 2 },
  { row: 2, col: 2, type: "berries", amount: 2 },
  { row: 2, col: 3, type: "wood", amount: 2 },
  { row: 2, col: 8, type: "stone", amount: 1 },
  { row: 3, col: 1, type: "stone", amount: 1 },
  { row: 3, col: 4, type: "berries", amount: 2 },
  { row: 3, col: 7, type: "wood", amount: 2 },
  { row: 4, col: 1, type: "wood", amount: 2 },
  { row: 4, col: 7, type: "stone", amount: 1 },
  { row: 5, col: 2, type: "berries", amount: 2 },
  { row: 5, col: 3, type: "wood", amount: 2 },
  { row: 5, col: 8, type: "wood", amount: 2 },
  { row: 6, col: 1, type: "stone", amount: 1 },
  { row: 6, col: 5, type: "berries", amount: 2 },
  { row: 6, col: 7, type: "wood", amount: 2 },
  { row: 7, col: 2, type: "wood", amount: 2 },
  { row: 7, col: 6, type: "stone", amount: 1 },
  { row: 7, col: 8, type: "berries", amount: 2 }
];

const inventory = { wood: 0, stone: 0, berries: 0 };
const cells = [];
const terrain = Array.from({ length: rows }, () =>
  Array.from({ length: columns }, () => ({ water: false, bridge: false, resource: null }))
);

let player = { row: 4, col: 4 };
let health = 100;
let hunger = 100;
let day = 1;
let turn = 0;
let nightsSurvived = 0;
let hasShelter = false;
let hasFire = false;
let running = true;

function makeIsland() {
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      if (col === 5 && row !== 4) terrain[row][col].water = true;
    }
  }
  terrain[4][5].bridge = true;

  for (const spot of resourceSpots) {
    terrain[spot.row][spot.col].resource = { type: spot.type, amount: spot.amount };
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "tile";
      tile.setAttribute("role", "gridcell");
      tile.setAttribute("aria-label", `Case ${row + 1}, ${col + 1}`);
      tile.addEventListener("click", () => moveToward(row, col));
      island.appendChild(tile);
      cells.push(tile);
    }
  }
  render();
}

function index(row, col) {
  return row * columns + col;
}

function tileDescription(tile) {
  if (tile.bridge) return "🪵";
  if (tile.water) return "🌊";
  if (!tile.resource) return "";
  return {
    wood: "🌲",
    stone: "🪨",
    berries: "🫐"
  }[tile.resource.type];
}

function render() {
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const tileData = terrain[row][col];
      const tile = cells[index(row, col)];
      tile.classList.toggle("water", tileData.water);
      tile.classList.toggle("bridge", tileData.bridge);
      tile.classList.toggle("harvested", !tileData.water && !tileData.resource);
      tile.replaceChildren();

      const contents = tileDescription(tileData);
      if (contents) tile.append(document.createTextNode(contents));

      if (row === 4 && col === 4) {
        const building = document.createElement("span");
        building.textContent = hasShelter && hasFire ? "⛺🔥" : hasShelter ? "⛺" : hasFire ? "🔥" : "";
        building.setAttribute("aria-hidden", "true");
        tile.append(building);
      }

      if (row === player.row && col === player.col) {
        const avatar = document.createElement("span");
        avatar.className = "avatar";
        avatar.textContent = "🧑";
        avatar.setAttribute("aria-hidden", "true");
        tile.append(avatar);
        tile.setAttribute("aria-label", `Joueur, case ${row + 1}, ${col + 1}`);
      } else {
        tile.setAttribute("aria-label", `Case ${row + 1}, ${col + 1}${contents ? `, ${contents}` : ""}`);
      }
    }
  }
}

function setLog(message) {
  log.textContent = message;
}

function updateUI() {
  ui.day.textContent = day;
  ui.phase.textContent = turn % 10 >= 8 ? "Nuit" : "Jour";
  ui.health.textContent = health;
  ui.hunger.textContent = hunger;
  ui.wood.textContent = inventory.wood;
  ui.stone.textContent = inventory.stone;
  ui.berries.textContent = inventory.berries;
  ui.progress.textContent = `Nuits survécues : ${nightsSurvived}/3`;
  ui.shelter.disabled = !running || hasShelter || inventory.wood < 6 || inventory.stone < 2;
  ui.fire.disabled = !running || hasFire || inventory.wood < 2 || inventory.stone < 2;
  ui.eat.disabled = !running || inventory.berries < 1 || hunger >= 100;
}

function finish(won, message) {
  if (!running) return;
  running = false;
  endTitle.textContent = won ? "Tu as survécu !" : "La partie est terminée";
  endText.textContent = message;
  endScreen.classList.remove("hidden");
  updateUI();
}

function spendTurn() {
  if (!running) return;

  turn++;
  hunger = Math.max(0, hunger - 3);
  if (hunger === 0) {
    health = Math.max(0, health - 6);
    setLog("Tu meurs de faim ! Trouve des baies et mange-les.");
  }

  const phase = turn % 10;
  if (phase === 8) {
    const protection = (hasShelter ? 7 : 0) + (hasFire ? 7 : 0);
    const damage = 14 - protection;
    if (damage > 0) {
      health = Math.max(0, health - damage);
      setLog(`La nuit tombe. Sans abri et feu, tu perds ${damage} points de vie.`);
    } else {
      setLog("La nuit tombe, mais ton abri et ton feu te gardent en sécurité.");
    }
  } else if (phase === 0) {
    day++;
    if (hasShelter && hasFire) {
      nightsSurvived++;
      if (nightsSurvived >= 3) {
        updateUI();
        finish(true, "Tu as construit un abri, allumé un feu et traversé trois nuits sur l’île !");
        return;
      }
      setLog(`Le soleil se lève sur le jour ${day}. Tu as survécu à ${nightsSurvived} nuit(s) avec ton abri.`);
    } else {
      setLog(`Le soleil se lève sur le jour ${day}. Construis un abri et un feu pour survivre aux nuits.`);
    }
  }

  if (health <= 0) {
    updateUI();
    finish(false, "Ta vie est tombée à zéro. Ramasse des baies pour garder ta faim au-dessus de zéro.");
    return;
  }
  updateUI();
}

function movePlayer(rowDelta, colDelta) {
  if (!running) return;
  const row = player.row + rowDelta;
  const col = player.col + colDelta;

  if (row < 0 || row >= rows || col < 0 || col >= columns) return;
  if (terrain[row][col].water && !terrain[row][col].bridge) {
    setLog("La rivière bloque le passage. Traverse par le pont au milieu de l’île.");
    return;
  }

  player = { row, col };
  const tile = terrain[row][col];
  if (tile.resource) {
    const { type, amount } = tile.resource;
    inventory[type] += amount;
    tile.resource = null;
    const names = { wood: "bois", stone: "pierre", berries: "baies" };
    setLog(`Tu ramasses ${amount} ${names[type]} !`);
  } else if (tile.bridge) {
    setLog("Tu traverses la rivière par le pont.");
  } else {
    setLog("Tu explores l’île.");
  }

  render();
  spendTurn();
}

function moveToward(row, col) {
  if (!running) return;
  const rowDelta = row - player.row;
  const colDelta = col - player.col;
  if (Math.abs(rowDelta) + Math.abs(colDelta) !== 1) return;
  movePlayer(rowDelta, colDelta);
}

function buildShelter() {
  if (ui.shelter.disabled) return;
  inventory.wood -= 6;
  inventory.stone -= 2;
  hasShelter = true;
  render();
  setLog("Ton abri est construit près du camp. Il te protégera des nuits.");
  spendTurn();
}

function lightFire() {
  if (ui.fire.disabled) return;
  inventory.wood -= 2;
  inventory.stone -= 2;
  hasFire = true;
  render();
  setLog("Le feu de camp est allumé. Il te réchauffera pendant la nuit.");
  spendTurn();
}

function eatBerries() {
  if (ui.eat.disabled) return;
  inventory.berries--;
  hunger = Math.min(100, hunger + 30);
  setLog("Tu manges des baies. Tu reprends des forces.");
  spendTurn();
}

function restart() {
  inventory.wood = 0;
  inventory.stone = 0;
  inventory.berries = 0;
  player = { row: 4, col: 4 };
  health = 100;
  hunger = 100;
  day = 1;
  turn = 0;
  nightsSurvived = 0;
  hasShelter = false;
  hasFire = false;
  running = true;
  for (const spot of resourceSpots) {
    terrain[spot.row][spot.col].resource = { type: spot.type, amount: spot.amount };
  }
  endScreen.classList.add("hidden");
  setLog("Tu as échoué sur une île. Explore pour trouver des ressources.");
  render();
  updateUI();
}

const movements = {
  ArrowUp: [-1, 0],
  KeyW: [-1, 0],
  KeyZ: [-1, 0],
  ArrowDown: [1, 0],
  KeyS: [1, 0],
  ArrowLeft: [0, -1],
  KeyA: [0, -1],
  KeyQ: [0, -1],
  ArrowRight: [0, 1],
  KeyD: [0, 1]
};

window.addEventListener("keydown", event => {
  const movement = movements[event.code];
  if (!movement) return;
  event.preventDefault();
  movePlayer(...movement);
});

document.querySelectorAll("[data-move]").forEach(button => {
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    const moves = {
      up: [-1, 0],
      down: [1, 0],
      left: [0, -1],
      right: [0, 1]
    };
    movePlayer(...moves[button.dataset.move]);
  });
});

ui.shelter.addEventListener("click", buildShelter);
ui.fire.addEventListener("click", lightFire);
ui.eat.addEventListener("click", eatBerries);
document.getElementById("restart").addEventListener("click", restart);
document.getElementById("play-again").addEventListener("click", restart);

makeIsland();
updateUI();
