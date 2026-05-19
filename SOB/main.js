import { stations, lines } from './data.js';

// DOM Elements
const elements = {
    rulesBtnMenu: document.querySelector('#rulesbtnm'),
    rulesDivMenu: document.querySelector('#rulesdivm'),
    rulesDivGame: document.querySelector('#rulesdivg'),
    startBtn: document.querySelector('#startbtn'),
    menuDiv: document.querySelector('#menudiv'),
    gameDiv: document.querySelector('#gamediv'),
    gameplayDiv: document.querySelector('#gameplaydiv'),
    gameCanvas: document.querySelector('#mapcanvas'),
    grid: document.querySelector('#mapgrid'),
    cardCount: document.querySelector('#cardcount'),
    cardImg: document.querySelector('#cardimg'),
    cardBack: document.querySelector('#cardback'),
    playerName: document.querySelector('#playername'),
    nameField: document.querySelector('#namefield'),
    timer: document.querySelector('#timer'),
    roundText: document.querySelector('#roundtext'),
    railwayProgress: document.querySelector('#railwayprogress'),
    railwayScore: document.querySelector('#railwayscore'),
    errorMessage: document.querySelector('#errormessage'),
    rightPanel: document.querySelector('#rightpanel'),
    leftPanel: document.querySelector('#leftpanel'),
    liveScoreTable: document.querySelector('#livescoretable'),
    highScoresTableM: document.querySelector('#highscoresm'),
    tryAgainBtn: document.querySelector('#tryagainbtn'),
    backHomeBtn: document.querySelector('#backbtn'),
    skipRoundBtn: document.querySelector('#skiproundbtn')
};

const ctx = elements.gameCanvas.getContext('2d');

// Game State
let gameState = {
    gameOver: false,
    currentCard: null,
    cardCount: 0,
    cards: [],
    cardIndex: 0,
    lineIDs: [0, 1, 2, 3],
    currentLine: null,
    currentLineID: null,
    crossedCells: [],
    roundCount: 0,
    endpoint1: null,
    endpoint2: null,
    allowedToDraw: false,
    segments: [],
    railwayCounter: 0,
    scores: [],
    finalScore: 0,
    highScores: [],
    junctions: [],
    time: 0,
    selectedStation: null
};

const RAILWAY_STATION_SCALE = [0, 1, 2, 4, 6, 8, 11, 14, 17, 21, 25];

// Helper Functions
const formatTime = (seconds) => {
    const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
    const secs = String(seconds % 60).padStart(2, '0');
    return `${mins}:${secs}`;
};

const getStationById = (id) => stations.find(s => s.id === parseInt(id));
const getStationAt = (x, y) => stations.find(s => s.x === x && s.y === y);

const createTableCell = (content, { isBold = false, className = '', style = {} } = {}) => {
    const cell = document.createElement('td');
    cell.innerText = content;
    if (isBold) cell.style.fontWeight = 'bold';
    if (className) cell.classList.add(className);
    Object.assign(cell.style, style);
    return cell;
};

const createTableRow = (cells) => {
    const row = document.createElement('tr');
    cells.forEach(cell => row.appendChild(cell));
    return row;
};

// Initializers
function initJunctions() {
    gameState.junctions = stations.map(s => ({ id: s.id, count: 0 }));
}

function resetGameState() {
    gameState = {
        ...gameState,
        gameOver: false,
        currentCard: null,
        cardCount: 0,
        cardIndex: 0,
        crossedCells: [],
        roundCount: 0,
        lineIDs: [0, 1, 2, 3],
        endpoint1: null,
        endpoint2: null,
        allowedToDraw: false,
        segments: [],
        railwayCounter: 0,
        scores: [],
        finalScore: 0,
        highScores: [],
        time: 0,
        selectedStation: null
    };
    initJunctions();
    elements.railwayProgress.value = 0;
    elements.railwayScore.innerText = '0 Points';
    elements.cardImg.src = `media/drawcard.png`;
    ctx.clearRect(0, 0, elements.gameCanvas.width, elements.gameCanvas.height);
}

// Renders invisible grid 
function renderGrid() {
    elements.grid.innerHTML = '';
    for (let y = 0; y < 10; y++) {
        const row = document.createElement('tr');
        for (let x = 0; x < 10; x++) {
            const cell = document.createElement('td');
            cell.id = `cell-${x}-${y}`;
            cell.classList.add('grid-cell');
            cell.dataset.x = x;
            cell.dataset.y = y;
            
            const station = getStationAt(x, y);
            if (station) {
                cell.dataset.station = 'true';
                cell.dataset.train = station.train;
                cell.dataset.type = station.type;
                cell.dataset.id = station.id;
            } else {
                cell.dataset.station = 'false';
            }
            row.appendChild(cell);
        }
        elements.grid.appendChild(row);
    }
}

// Renders High Scores table on menu screen
function renderHScoresTable() {
    elements.highScoresTableM.innerHTML = '';
    const scores = [];
    
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.startsWith('gcentral:SOB:')) {
            scores.push(JSON.parse(localStorage.getItem(key)));
        }
    }

    if (scores.length === 0) return;

    scores.sort((a, b) => b.highscore - a.highscore);
    gameState.highScores = scores;

    const header = createTableRow([
        createTableCell("Rank", { isBold: true }),
        createTableCell("Player Name", { isBold: true }),
        createTableCell("Time", { isBold: true }),
        createTableCell("Highest Score", { isBold: true })
    ]);
    elements.highScoresTableM.appendChild(header);

    scores.forEach((s, i) => {
        const row = createTableRow([
            createTableCell(i + 1),
            createTableCell(s.name),
            createTableCell(formatTime(s.time)),
            createTableCell(s.highscore)
        ]);
        elements.highScoresTableM.appendChild(row);
    });
}

// Renders live scoring table on game screen
function renderScoreTable() {
    elements.liveScoreTable.innerHTML = '';
    gameState.scores.forEach((score, index) => {
        const row = createTableRow([
            createTableCell(`Round ${index + 1}`, { className: 'tableround' }),
            createTableCell(score, { className: 'tablescore' })
        ]);
        elements.liveScoreTable.appendChild(row);
    });
}

// Initialize
initJunctions();
renderGrid();
renderHScoresTable();

// Event Listeners
elements.rulesBtnMenu.addEventListener('click', () => {
    elements.rulesDivMenu.classList.toggle('hidden');
});

elements.startBtn.addEventListener('click', () => {
    elements.menuDiv.classList.add('hidden');
    elements.gameDiv.classList.remove('hidden');
    elements.gameplayDiv.classList.remove('hidden');
    elements.rulesDivGame.classList.remove('hidden');
    elements.gameplayDiv.classList.add('flexrow');
    elements.gameDiv.classList.add('flexcol');
    
    setInterval(() => {
        if (!gameState.gameOver) {
            gameState.time++;
            elements.timer.innerText = formatTime(gameState.time);
        }
    }, 1000);
    startGame();
});

elements.backHomeBtn.addEventListener('click', () => {
    location.reload();
});

elements.tryAgainBtn.addEventListener('click', () => {
    resetGameState();
    renderScoreTable();
    startGame();
});

elements.cardBack.addEventListener('click', () => {
    if (!gameState.gameOver) drawCard();
});

elements.skipRoundBtn.addEventListener('click', () => {
    if (gameState.gameOver) return;
    
    calculateScoreForRound();
    if (gameState.roundCount === 4) {
        calculateFinalScore();
    } else {
        newRound();
        elements.cardImg.src = `media/drawcard.png`;
        elements.cardCount.innerText = `0/8`;
    }
});

// Game Logic
function startGame() {
    elements.playerName.innerText = elements.nameField.value || "Player 1";
    newRound();
}

function newRound() {
    gameState.roundCount++;
    gameState.segments.push([]);
    gameState.cardCount = 0;
    gameState.cards = ['a', 'b', 'c', 'd', 'j', 'a', 'b', 'c', 'd', 'j'];

    gameState.selectedStation = null;
    document.querySelector('.selected-station')?.classList.remove('selected-station');

    const lineIndex = Math.floor(Math.random() * gameState.lineIDs.length);
    gameState.currentLineID = gameState.lineIDs[lineIndex];
    gameState.lineIDs.splice(lineIndex, 1);
    gameState.currentLine = lines.find(l => l.id === gameState.currentLineID);

    elements.rightPanel.style.backgroundColor = gameState.currentLine.color;
    elements.leftPanel.style.backgroundColor = gameState.currentLine.color;
    
    gameState.endpoint1 = stations.find(s => s.id === gameState.currentLine.start);
    gameState.junctions.find(s => s.id === gameState.endpoint1.id).count += 1;
    gameState.endpoint2 = null;
    elements.roundText.innerText = `Round ${gameState.roundCount}: ${gameState.currentLine.name}`;

    gameState.selectedStation = gameState.endpoint1;
    const selectedCell = document.querySelector(`#cell-${gameState.selectedStation.x}-${gameState.selectedStation.y}`);
    if (selectedCell) selectedCell.classList.add('selected-station');
}

function drawCard() {
    if (gameState.cardCount >= 8) {
        calculateScoreForRound();
        if (gameState.roundCount === 4) {
            calculateFinalScore();
            return;
        }
        newRound();
    }
    
    gameState.allowedToDraw = true;
    gameState.cardIndex = Math.floor(Math.random() * gameState.cards.length);
    const cardType = gameState.cards[gameState.cardIndex];
    
    gameState.cardCount++;
    elements.cardImg.src = `media/card${cardType}.png`;
    elements.cardCount.innerText = `${gameState.cardCount}/8`;
    gameState.currentCard = cardType;
    gameState.cards.splice(gameState.cardIndex, 1);
}

elements.grid.addEventListener('click', (e) => {
    if (gameState.gameOver) return;
    
    const cell = e.target;
    elements.errorMessage.innerHTML = '';

    if (cell.dataset.station === 'false') {
        gameState.selectedStation = null;
        document.querySelector('.selected-station')?.classList.remove('selected-station');
        return;
    }

    if (gameState.currentCard === null || !gameState.allowedToDraw) {
        elements.errorMessage.innerHTML = "Please draw a new card first!";
        return;
    }

    const clickedStation = getStationById(cell.dataset.id);

    if (gameState.endpoint1.id === clickedStation.id || (gameState.endpoint2 && gameState.endpoint2.id === clickedStation.id)) {
        document.querySelector('.selected-station')?.classList.remove('selected-station');
        gameState.selectedStation = clickedStation;
        cell.classList.add('selected-station');
        return;
    }

    if ((gameState.currentCard === clickedStation.type.toLowerCase() || gameState.currentCard === 'j' || clickedStation.type === '?') && 
        validMove(gameState.selectedStation, clickedStation)) {

        const s1 = gameState.selectedStation;
        const s2 = clickedStation;

        ctx.strokeStyle = gameState.currentLine.color;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(s1.x * 78 + 39, s1.y * 78 + 39);
        ctx.lineTo(s2.x * 78 + 39, s2.y * 78 + 39);
        ctx.stroke();

        updateCrossedCells(s1, s2);
        gameState.junctions.find(s => s.id === s2.id).count += 1;
        gameState.segments[gameState.roundCount - 1].push({ lineID: gameState.currentLineID, from: s1, to: s2 });

        if (s2.train) {
            gameState.railwayCounter++;
            const score = RAILWAY_STATION_SCALE[Math.min(gameState.railwayCounter, RAILWAY_STATION_SCALE.length - 1)];
            elements.railwayProgress.value = score;
            elements.railwayScore.innerText = `${score} Points`;
        }

        if (s1 === gameState.endpoint1 && gameState.endpoint2 === null || gameState.endpoint2 === s1) {
            gameState.endpoint2 = s2;
        } else {
            gameState.endpoint1 = s2;
        }

        gameState.selectedStation = null;
        document.querySelector('.selected-station')?.classList.remove('selected-station');
        gameState.allowedToDraw = false;

        if (gameState.cardCount === 8) {
            calculateScoreForRound();
            if (gameState.roundCount === 4) {
                calculateFinalScore();
            } else {
                newRound();
                elements.cardImg.src = `media/drawcard.png`;
                elements.cardCount.innerText = `0/8`;
            }
        }
    }
});

function validMove(s1, s2) {
    const roundSegments = gameState.segments[gameState.roundCount - 1];
    if (roundSegments.find(s => s.from.id === s2.id || s.to.id === s2.id)) {
        elements.errorMessage.innerHTML = "You have already connected to this station in this round!";
        return false;
    }

    const alreadyConnected = gameState.segments.some(round => 
        round.some(seg => (seg.from.id === s1.id && seg.to.id === s2.id) || (seg.from.id === s2.id && seg.to.id === s1.id))
    );
    
    if (alreadyConnected) {
        elements.errorMessage.innerHTML = "These two stations are already connected!";
        return false;
    }

    const dx = Math.abs(s1.x - s2.x);
    const dy = Math.abs(s1.y - s2.y);

    return (dx === dy || dx === 0 || dy === 0) && (dx > 0 || dy > 0) && canBeDrawn(s1, s2);
}

function canBeDrawn(s1, s2) {
    const dx = Math.sign(s2.x - s1.x);
    const dy = Math.sign(s2.y - s1.y);

    let x = s1.x + dx;
    let y = s1.y + dy;

    while (x !== s2.x || y !== s2.y) {
        if (getStationAt(x, y) || gameState.crossedCells.includes(`cell-${x}-${y}`)) {
            elements.errorMessage.innerHTML = "You cannot draw through another station or previously crossed cell!";
            return false;
        }
        x += dx;
        y += dy;
    }
    return true;
}

function calculateScoreForRound() {
    const lineSegments = gameState.segments[gameState.roundCount - 1];
    if (lineSegments.length === 0) {
        gameState.scores.push(0);
        renderScoreTable();
        return;
    }

    const districts = new Set();
    const uniqueStations = new Set();
    let PD = 0;

    lineSegments.forEach(seg => {
        districts.add(seg.from.district);
        districts.add(seg.to.district);
        uniqueStations.add(seg.from.id);
        uniqueStations.add(seg.to.id);
        if (seg.from.district !== seg.to.district) PD++;
    });

    const PK = districts.size;
    
    // PM = Number of stations it touches in the district where it has the most stations
    const stationCountsPerDistrict = {};
    uniqueStations.forEach(stationId => {
        const station = getStationById(stationId);
        const district = station.district;
        stationCountsPerDistrict[district] = (stationCountsPerDistrict[district] || 0) + 1;
    });

    const maxPM = Math.max(...Object.values(stationCountsPerDistrict));

    gameState.scores.push((PK * maxPM) + PD);
    renderScoreTable();
}

function calculateFinalScore() {
    gameState.gameOver = true;

    const railwayScoreValue = RAILWAY_STATION_SCALE[Math.min(gameState.railwayCounter, RAILWAY_STATION_SCALE.length - 1)];
    const roundScoresTotal = gameState.scores.reduce((a, b) => a + b, 0);

    const counts = { 2: 0, 3: 0, 4: 0 };
    gameState.junctions.forEach(j => {
        if (counts[j.count] !== undefined) counts[j.count]++;
    });

    const juncTotal = (2 * counts[2]) + (5 * counts[3]) + (9 * counts[4]);
    gameState.finalScore = railwayScoreValue + roundScoresTotal + juncTotal;

    const summaryRows = [
        { title: 'Railway Score', value: railwayScoreValue },
        { title: 'Junctions Score', value: juncTotal },
        { title: 'Total', value: gameState.finalScore },
        { title: 'Time', value: formatTime(gameState.time) }
    ];

    summaryRows.forEach(row => {
        elements.liveScoreTable.appendChild(createTableRow([
            createTableCell(row.title, { isBold: true, className: 'tableround' }),
            createTableCell(row.value, { isBold: true, className: 'tablescore' })
        ]));
    });

    storeData();
    return gameState.finalScore;
}

function updateCrossedCells(s1, s2) {
    const dx = Math.sign(s2.x - s1.x);
    const dy = Math.sign(s2.y - s1.y);

    let x = s1.x;
    let y = s1.y;
    while (x !== s2.x || y !== s2.y) {
        const cellId = `cell-${x}-${y}`;
        if (!gameState.crossedCells.includes(cellId)) {
            gameState.crossedCells.push(cellId);
        }
        x += dx;
        y += dy;
    }
}

function storeData() {
    const name = elements.nameField.value;
    if (!name) return;

    const key = `gcentral:SOB:${name}`;
    const existing = localStorage.getItem(key);

    if (existing && JSON.parse(existing).highscore > gameState.finalScore) return;

    localStorage.setItem(key, JSON.stringify({
        name: elements.playerName.innerText,
        highscore: gameState.finalScore,
        time: gameState.time
    }));
}


/*
* Notes:
A railway station and a normal station had the 'train' property swapped in the data in comparison to the image provided, so I switched them back in the data (IDs 9 and 15).
The table displaying high scores will not be displayed unless at least one player finishes the game once.
If a player does not enter his/her name before starting, Player 1 is displayed and the results will NOT be saved (as no name was given).
If a player enters the same name twice and finished twice, only the highest scoring game will be saved in local storage.
*/