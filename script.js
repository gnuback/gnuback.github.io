/**
 * This code is part of a web-based Dual N-Back cognitive training game.
 *
 * Copyright The gNuBack Project, see AUTHORS.md for details.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

// --- Game Config & State ---
// Letters for which corresponding WAV files (e.g., c.wav) must exist
const LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z'];
const TOTAL_TURNS = 20;
const TURN_DURATION = 2500; // ms
const FLASH_DURATION = 1000; // ms

// Persistent State (Loaded from localStorage)
let gameState = {
    nLevel: 2,
    xp: 0,
    lastPlayed: 0,
    streak: 0,
    highScoreN: 2
};

// Session State
let turnsLeft = TOTAL_TURNS;
let isPlaying = false;
let isTrainerMode = false;
let history = [];
let currentTurnIndex = 0;
let gameInterval = null;
let turnTimeout = null;
let evalTimeout = null;
let currentAudio = null; // Store to manage current Audio object

// User Input State for current turn
let posMatchClaimed = false;
let audioMatchClaimed = false;

// Statistics for adaptive logic (Separated for Position and Audio)
let stats = {
    posHits: 0,
    posMisses: 0,
    posFalseAlarms: 0,
    posTargets: 0,

    audHits: 0,
    audMisses: 0,
    audFalseAlarms: 0,
    audTargets: 0
};

// DOM Elements
const gridEl = document.getElementById('grid');
const startOverlay = document.getElementById('start-overlay');
const startBtn = document.getElementById('start-btn');
const testAudioBtn = document.getElementById('test-audio-btn');
const nSlider = document.getElementById('n-slider');
const nDisplay = document.getElementById('n-display');
const nVal = document.getElementById('n-val');
const xpDisplay = document.getElementById('xp-display');
const streakDisplay = document.getElementById('streak-display');
const turnsText = document.getElementById('turns-text');
const progressBar = document.getElementById('progress-bar');
const posBtn = document.getElementById('pos-match-btn');
const audioBtn = document.getElementById('audio-match-btn');
const feedbackEl = document.getElementById('feedback-icon');
const toastEl = document.getElementById('toast');
const decayMsg = document.getElementById('decay-msg');
const posAccEl = document.getElementById('pos-acc-display');
const audAccEl = document.getElementById('aud-acc-display');
const levelUpEffectEl = document.getElementById('level-up-effect');
const trainerListEl = document.getElementById('trainer-list');
const trainerPanelEl = document.getElementById('trainer-panel');
const trainerToggleEl = document.getElementById('trainer-toggle');
const appContainerEl = document.querySelector('.app-container');

// Init Grid
for (let i = 0; i < 9; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    const sphere = document.createElement('div');
    sphere.className = 'sphere';
    cell.appendChild(sphere);
    gridEl.appendChild(cell);
}
const cells = document.querySelectorAll('.cell');

// --- Persistence & Gamification ---

function loadGameData() {
    const saved = localStorage.getItem('dualNBackData');
    if (saved) {
        gameState = JSON.parse(saved);
    }

    // Check Skill Decay (More than 24 hours)
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    const timeDiff = now - gameState.lastPlayed;

    // If strictly more than 24 hours since last play
    if (gameState.lastPlayed > 0 && timeDiff > oneDay) {
        if (gameState.nLevel > 1) {
            gameState.nLevel--;
            showToast("Skill Decay", "It's been over 24h. Level lowered to warm up.");
            decayMsg.classList.remove('hidden');
        } else {
            showToast("Welcome Back", "Ready to train?");
        }

        // Reset streak if missed more than 48 hours
        if (timeDiff > (oneDay * 2)) {
            gameState.streak = 0;
        }
    }

    updateUI();
}

function saveGameData() {
    gameState.lastPlayed = Date.now();
    localStorage.setItem('dualNBackData', JSON.stringify(gameState));
}

function updateUI() {
    nSlider.value = gameState.nLevel;
    nDisplay.innerText = `N=${gameState.nLevel}`;
    nVal.innerText = gameState.nLevel;
    xpDisplay.innerText = gameState.xp;
    streakDisplay.innerText = `${gameState.streak} Day${gameState.streak !== 1 ? 's' : ''}`;
}

function showToast(title, msg) {
    document.querySelector('#toast .font-bold').innerText = title;
    document.getElementById('toast-msg').innerText = msg;
    toastEl.classList.add('show');
    setTimeout(() => toastEl.classList.remove('show'), 4000);
}

function updateAccuracyDisplays() {
    // Accuracy = (Hits - False Alarms) / Targets
    // Penalize guesses so that guesses lower accuracy.

    const posTargets = stats.posTargets;
    const audTargets = stats.audTargets;

    let posAcc = 0;
    if (posTargets > 0) {
        // Calculate raw percentage
        posAcc = ((stats.posHits - stats.posFalseAlarms) / posTargets) * 100;
    } else if (stats.posFalseAlarms > 0) {
        // No targets yet, but false alarms made
        posAcc = 0;
    } else {
        posAcc = 100; // Start at 100 or 0? Usually 0 until first event. Let's say 0.
        if (stats.posHits === 0 && stats.posMisses === 0 && stats.posFalseAlarms === 0) posAcc = 0;
    }

    let audAcc = 0;
    if (audTargets > 0) {
        audAcc = ((stats.audHits - stats.audFalseAlarms) / audTargets) * 100;
    } else if (stats.audFalseAlarms > 0) {
        audAcc = 0;
    } else {
        if (stats.audHits === 0 && stats.audMisses === 0 && stats.audFalseAlarms === 0) audAcc = 0;
    }

    // Clamp to 0 for display
    posAcc = Math.max(0, posAcc);
    audAcc = Math.max(0, audAcc);

    posAccEl.innerText = `${Math.round(posAcc)}%`;
    audAccEl.innerText = `${Math.round(audAcc)}%`;
}

// --- Audio System (WAV Files) ---

function playAudio(letter) {
    // Stop previous audio to prevent overlap
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
    }

    const filePath = `resources/audio/${letter}.wav`;

    currentAudio = new Audio(filePath);
    currentAudio.volume = 1.0;

    // Play the audio
    currentAudio.play().catch(error => {
        // Log and show toast if audio playback fails (often due to autoplay restrictions)
        console.error(`Audio playback failed for ${filePath}:`, error);
        showToast("Audio Alert", `Could not play ${letter}.wav. Ensure files are loaded and tap screen to unlock audio.`);
    });
}

testAudioBtn.addEventListener('click', () => {
    playAudio('c'); // Test with letter 'c'
    showToast("Audio Test", "Attempting to play 'C.wav'");
});

// --- Game Logic ---

nSlider.addEventListener('input', (e) => {
    gameState.nLevel = parseInt(e.target.value);
    updateUI();
});

function startGame() {
    // Trigger audio unlock on first interaction
    playAudio('C');
    currentAudio.pause();

    // Check Trainer Mode
    isTrainerMode = trainerToggleEl.checked;
    if (isTrainerMode) {
        trainerPanelEl.classList.add('active');
        appContainerEl.classList.add('trainer-active');
    } else {
        trainerPanelEl.classList.remove('active');
        appContainerEl.classList.remove('trainer-active');
    }

    // Reset Session
    turnsLeft = TOTAL_TURNS;
    history = [];
    currentTurnIndex = 0;
    isPlaying = true;

    // Reset Stats
    stats = {
        posHits: 0, posMisses: 0, posFalseAlarms: 0, posTargets: 0,
        audHits: 0, audMisses: 0, audFalseAlarms: 0, audTargets: 0
    };

    // Clear Trainer List
    if (trainerListEl) trainerListEl.innerHTML = '';

    updateUI();
    updateProgress();
    updateAccuracyDisplays();

    startOverlay.classList.add('hidden');
    decayMsg.classList.add('hidden');

    // Start Loop
    setTimeout(nextTurn, 1000);
}

function updateProgress() {
    const played = TOTAL_TURNS - turnsLeft;
    turnsText.innerText = `${played}/${TOTAL_TURNS}`;
    const pct = (played / TOTAL_TURNS) * 100;
    progressBar.style.width = `${pct}%`;
}

function stopGame(reason = "complete") {
    isPlaying = false;
    clearTimeout(turnTimeout);
    clearTimeout(evalTimeout);

    // Stop current audio
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
    }

    cells.forEach(c => c.classList.remove('active'));

    if (reason === "complete") {
        processEndOfGame();
    } else {
        showOverlay("Game Stopped", "Session Cancelled");
    }
}

function processEndOfGame() {
    if (isTrainerMode) {
        showOverlay("Practice Complete", "Trainer mode session finished.");
        return;
    }

    const posTargetsAttempted = stats.posTargets;
    const audTargetsAttempted = stats.audTargets;

    // Success Rate = (Hits - False Alarms) / Targets
    let posSuccessRate = posTargetsAttempted > 0 ? (stats.posHits - stats.posFalseAlarms) / posTargetsAttempted : 0;
    let audSuccessRate = audTargetsAttempted > 0 ? (stats.audHits - stats.audFalseAlarms) / audTargetsAttempted : 0;

    // Clamp
    posSuccessRate = Math.max(0, posSuccessRate);
    audSuccessRate = Math.max(0, audSuccessRate);

    let message = "Session Complete";
    let subMsg = "Good training.";
    let shouldLevelUp = false;

    // Level Up Condition: Must hit >= 80% of targets for BOTH Pos and Audio (adjusted for penalties)
    if (posSuccessRate >= 0.8 && audSuccessRate >= 0.8 && posTargetsAttempted > 0 && audTargetsAttempted > 0) {
            shouldLevelUp = true;
    }

    // Level Down Condition: If either rate is very poor (e.g., below 40%)
    let shouldLevelDown = false;
    if (gameState.nLevel > 1) {
        if ((posTargetsAttempted > 0 && posSuccessRate < 0.4) || (audTargetsAttempted > 0 && audSuccessRate < 0.4)) {
            shouldLevelDown = true;
        }
    }


    if (shouldLevelUp) {
        gameState.nLevel++;
        message = "LEVEL UP!";
        subMsg = `Excellent! Promoting to N=${gameState.nLevel}`;
        gameState.xp += 500; // Bonus
        playLevelUpEffect();
    } else if (shouldLevelDown) {
        gameState.nLevel--;
        message = "Adjusting Difficulty";
        subMsg = `Let's solidify the basics at N=${gameState.nLevel}`;
    }

    // Update Streak
    const now = new Date();
    const last = new Date(gameState.lastPlayed);
    if (now.getDate() !== last.getDate() || now.getMonth() !== last.getMonth()) {
        gameState.streak++;
    }
    if (gameState.streak === 0) gameState.streak = 1;

    saveGameData();
    showOverlay(message, subMsg);
}

function showOverlay(title, msg) {
    setTimeout(() => {
        startOverlay.classList.remove('hidden');
        document.querySelector('#start-overlay h2').innerText = title;
        document.querySelector('#start-overlay p').innerText = msg;
        startBtn.innerText = "NEXT SESSION";
        updateUI();
    }, 500);
}

function playLevelUpEffect() {
    if (!levelUpEffectEl) return;

    levelUpEffectEl.classList.add('show');
    setTimeout(() => {
        levelUpEffectEl.classList.remove('show');
    }, 1500); // Matches animation duration
}

function updateTrainerList() {
    if (!trainerListEl || !isTrainerMode) return;

    // Append new item
    const lastItem = history[history.length - 1];
    const index = history.length - 1;

    const el = document.createElement('div');
    el.className = 'trainer-item flex justify-between p-2 border-b border-gray-800 text-xs font-mono transition-all duration-300';
    el.id = `trainer-item-${index}`;

    el.innerHTML = `
        <span class="text-gray-500 w-8">#${index + 1}</span>
        <span class="text-cyan-300 w-16">Pos: ${lastItem.position + 1}</span>
        <span class="text-pink-400 w-16">Let: ${lastItem.letter.toUpperCase()}</span>
    `;

    trainerListEl.appendChild(el);

    // Scroll to bottom
    trainerListEl.scrollTop = trainerListEl.scrollHeight;

    // Update Highlight
    // Remove old highlights
    const oldHighlights = trainerListEl.querySelectorAll('.n-back-highlight');
    oldHighlights.forEach(h => {
        h.classList.remove('n-back-highlight', 'bg-gray-800', 'border-l-4', 'border-l-yellow-400');
        h.style.boxShadow = '';
    });

    // Add new highlight
    const targetIndex = index - gameState.nLevel;
    if (targetIndex >= 0) {
        const targetEl = document.getElementById(`trainer-item-${targetIndex}`);
        if (targetEl) {
            targetEl.classList.add('n-back-highlight', 'bg-gray-800', 'border-l-4', 'border-l-yellow-400');
            targetEl.style.boxShadow = 'inset 0 0 15px rgba(255, 238, 0, 0.2)';
        }
    }
}

function nextTurn() {
    if (turnsLeft <= 0) {
        stopGame();
        return;
    }

    updateProgress();
    updateAccuracyDisplays();

    // Reset Input State
    posMatchClaimed = false;
    audioMatchClaimed = false;
    posBtn.classList.remove('triggered');
    audioBtn.classList.remove('triggered');

    // Generate Stimuli
    let pos, letter;

    // Force matches occasionally (35% chance per modality)
    const n = gameState.nLevel;
    const canMatch = history.length >= n;

    const forcePos = canMatch && Math.random() < 0.35;
    const forceAudio = canMatch && Math.random() < 0.35;

    if (forcePos) {
        pos = history[history.length - n].position;
        stats.posTargets++;
    } else {
        pos = Math.floor(Math.random() * 9);
    }

    if (forceAudio) {
        letter = history[history.length - n].letter;
        stats.audTargets++;
    } else {
        letter = LETTERS[Math.floor(Math.random() * LETTERS.length)];
    }

    history.push({ position: pos, letter: letter });

    // Update Trainer List
    updateTrainerList();

    // Execute
    activateCell(pos);
    playAudio(letter);

    // Timers
    // 1. Flash Duration (Visual off)
    setTimeout(() => {
        cells[pos].classList.remove('active');
    }, FLASH_DURATION);

    // 2. Evaluate User Response right before next turn (for MISSES only)
    evalTimeout = setTimeout(() => {
        evaluateTurn();
    }, TURN_DURATION - 100);

    // 3. Next Turn
    turnTimeout = setTimeout(() => {
        turnsLeft--;
        currentTurnIndex++;
        nextTurn();
    }, TURN_DURATION);
}

function activateCell(index) {
    cells.forEach(c => c.classList.remove('active'));
    cells[index].classList.add('active');
}

function evaluateTurn() {
    // This function ONLY handles MISSES, as hits and false alarms are handled immediately on button press.
    const idx = history.length - 1;
    const n = gameState.nLevel;
    if (idx < n) return;

    const current = history[idx];
    const target = history[idx - n];

    const isPosMatch = current.position === target.position;
    const isAudioMatch = current.letter === target.letter;

    // --- Position Logic (Handle Miss) ---
    if (isPosMatch && !posMatchClaimed) {
        stats.posMisses++; // Missed target
    }

    // --- Audio Logic (Handle Miss) ---
    if (isAudioMatch && !audioMatchClaimed) {
        stats.audMisses++; // Missed target
    }

    // Update accuracy to reflect misses
    updateAccuracyDisplays();
}

function showFeedback(text, className) {
    feedbackEl.innerText = text;
    feedbackEl.className = `feedback-overlay ${className} show-feedback`;
    setTimeout(() => {
        feedbackEl.classList.remove('show-feedback');
    }, 600);
}

// --- Inputs (Immediate Feedback Logic) ---

function triggerPosMatch() {
    if (!isPlaying || posMatchClaimed) return;

    posMatchClaimed = true;
    posBtn.classList.add('triggered');

    const n = gameState.nLevel;
    const idx = history.length - 1;

    // Only check if we are past N turns
    if (idx >= n) {
        const current = history[idx];
        const target = history[idx - n];
        const isPosMatch = current.position === target.position;

        if (isPosMatch) {
            // IMMEDIATE HIT
            stats.posHits++;
            if (!isTrainerMode) {
                gameState.xp += 50;
                if(gameState.xp < 0) gameState.xp = 0;
            }
            xpDisplay.innerText = gameState.xp;
            showFeedback("Pos ✓", 'feedback-correct');
        } else {
            // IMMEDIATE FALSE ALARM
            stats.posFalseAlarms++;
            if (!isTrainerMode) {
                gameState.xp -= 20;
                if(gameState.xp < 0) gameState.xp = 0;
            }
            xpDisplay.innerText = gameState.xp;
            showFeedback("Pos ✗", 'feedback-wrong');
        }
        updateAccuracyDisplays();
    }
}

function triggerAudioMatch() {
    if (!isPlaying || audioMatchClaimed) return;

    audioMatchClaimed = true;
    audioBtn.classList.add('triggered');

    const n = gameState.nLevel;
    const idx = history.length - 1;

    // Only check if we are past N turns
    if (idx >= n) {
        const current = history[idx];
        const target = history[idx - n];
        const isAudioMatch = current.letter === target.letter;

        if (isAudioMatch) {
            // IMMEDIATE HIT
            stats.audHits++;
            if (!isTrainerMode) {
                gameState.xp += 50;
                if(gameState.xp < 0) gameState.xp = 0;
            }
            xpDisplay.innerText = gameState.xp;
            showFeedback("Snd ✓", 'feedback-correct');
        } else {
            // IMMEDIATE FALSE ALARM
            stats.audFalseAlarms++;
            if (!isTrainerMode) {
                gameState.xp -= 20;
                if(gameState.xp < 0) gameState.xp = 0;
            }
            xpDisplay.innerText = gameState.xp;
            showFeedback("Snd ✗", 'feedback-wrong');
        }
        updateAccuracyDisplays();
    }
}

startBtn.addEventListener('click', startGame);
posBtn.addEventListener('mousedown', triggerPosMatch);
posBtn.addEventListener('touchstart', (e) => { e.preventDefault(); triggerPosMatch(); });
audioBtn.addEventListener('mousedown', triggerAudioMatch);
audioBtn.addEventListener('touchstart', (e) => { e.preventDefault(); triggerAudioMatch(); });

document.addEventListener('keydown', (e) => {
    if (!isPlaying) return;
    if (e.key.toLowerCase() === 'a') triggerPosMatch();
    if (e.key.toLowerCase() === 'l') triggerAudioMatch();
});

// Load data on startup
window.addEventListener('load', loadGameData);
