// State Management
let grid = Array(9).fill(null).map(() => Array(9).fill(0));
let givens = Array(9).fill(null).map(() => Array(9).fill(false));
let notes = Array(9).fill(null).map(() => Array(9).fill(null).map(() => new Set()));

let selectedCell = null; // {r, c}
let notesMode = false;
let autoCheck = true;

// History stacks
let undoStack = [];
let redoStack = [];

// Solving state
let isSolving = false;
let isPaused = false;
let solveSpeedMs = 50;
let stepRequested = false;
let visualSolveCellStates = {}; // (r, c) -> 'try' | 'backtrack' | null

// Timer state
let timerInterval = null;
let secondsElapsed = 0;
let timerActive = false;

// DOM Elements
const boardElement = document.getElementById('sudoku-board');
const difficultySelect = document.getElementById('select-difficulty');
const btnGenerate = document.getElementById('btn-generate');
const btnSolveInstant = document.getElementById('btn-solve-instant');
const btnSolveVisual = document.getElementById('btn-solve-visual');
const btnSolveStep = document.getElementById('btn-solve-step');
const sliderSpeed = document.getElementById('slider-speed');
const speedLabel = document.getElementById('speed-label');
const btnUndo = document.getElementById('btn-undo');
const btnRedo = document.getElementById('btn-redo');
const btnClearUser = document.getElementById('btn-clear-user');
const btnClearAll = document.getElementById('btn-clear-all');
const checkConflicts = document.getElementById('check-conflicts');
const btnNotes = document.getElementById('btn-notes');
const btnErase = document.getElementById('btn-erase');
const timerDisplay = document.getElementById('timer-display');
const statusBadge = document.getElementById('status-badge');
const keypadNumbers = document.querySelectorAll('.keypad-btn.number');

// Initialize the board structure
function initBoard() {
    boardElement.innerHTML = '';
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = r;
            cell.dataset.col = c;
            
            // Text value holder
            const valueSpan = document.createElement('span');
            valueSpan.className = 'cell-val-span';
            cell.appendChild(valueSpan);

            // Pencil notes grid holder
            const notesGrid = document.createElement('div');
            notesGrid.className = 'cell-notes';
            for (let n = 1; n <= 9; n++) {
                const noteSpan = document.createElement('span');
                noteSpan.className = 'note-num';
                noteSpan.dataset.note = n;
                notesGrid.appendChild(noteSpan);
            }
            cell.appendChild(notesGrid);

            // Click listener
            cell.addEventListener('click', () => selectCell(r, c));
            boardElement.appendChild(cell);
        }
    }
}

// Navigation & Selection
function selectCell(r, c) {
    if (isSolving) return;
    selectedCell = { r, c };
    renderHighlights();
}

function deselect() {
    selectedCell = null;
    renderHighlights();
}

// Render values & classes onto the board DOM
function renderBoard() {
    const conflicts = autoCheck ? getConflicts() : new Set();
    const selectedVal = selectedCell ? grid[selectedCell.r][selectedCell.c] : null;

    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            const cellIndex = r * 9 + c;
            const cell = boardElement.children[cellIndex];
            const valSpan = cell.querySelector('.cell-val-span');
            const notesGrid = cell.querySelector('.cell-notes');
            
            const val = grid[r][c];
            
            // Value display
            if (val !== 0) {
                valSpan.textContent = val;
                notesGrid.style.display = 'none';
            } else {
                valSpan.textContent = '';
                notesGrid.style.display = 'grid';
                
                // Pencil notes rendering
                const cellNotes = notes[r][c];
                for (let n = 1; n <= 9; n++) {
                    const noteSpan = notesGrid.children[n - 1];
                    if (cellNotes.has(n)) {
                        noteSpan.textContent = n;
                    } else {
                        noteSpan.textContent = '';
                    }
                }
            }

            // Reset class list
            cell.className = 'cell';
            if (givens[r][c]) {
                cell.classList.add('given');
            }

            // Conflicts / Errors
            const key = `${r},${c}`;
            if (conflicts.has(key)) {
                cell.classList.add('conflict');
            }

            // Visual Solver active states
            if (isSolving) {
                const state = visualSolveCellStates[key];
                if (state === 'try') {
                    cell.classList.add('try');
                } else if (state === 'backtrack') {
                    cell.classList.add('backtrack');
                }
            }
        }
    }
    renderHighlights();
}

// Handle dynamic background shading highlights
function renderHighlights() {
    const selectedVal = selectedCell ? grid[selectedCell.r][selectedCell.c] : 0;
    
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            const cellIndex = r * 9 + c;
            const cell = boardElement.children[cellIndex];
            
            // Clean up highlight classes
            cell.classList.remove('active', 'crosshair', 'same-val');

            if (selectedCell && !isSolving) {
                const sr = selectedCell.r;
                const sc = selectedCell.c;
                
                if (sr === r && sc === c) {
                    cell.classList.add('active');
                } else if (selectedVal !== 0 && grid[r][c] === selectedVal) {
                    cell.classList.add('same-val');
                } else if (sr === r || sc === c || (Math.floor(sr / 3) === Math.floor(r / 3) && Math.floor(sc / 3) === Math.floor(c / 3))) {
                    cell.classList.add('crosshair');
                }
            }
        }
    }
}

// Keyboard input binding
function handleKeyDown(e) {
    if (isSolving) return;

    if (!selectedCell) return;
    const { r, c } = selectedCell;

    if (e.key === 'Escape') {
        deselect();
        return;
    }

    // Directional navigation
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        let nr = r;
        let nc = c;
        if (e.key === 'ArrowUp') nr = (r - 1 + 9) % 9;
        if (e.key === 'ArrowDown') nr = (r + 1) % 9;
        if (e.key === 'ArrowLeft') nc = (c - 1 + 9) % 9;
        if (e.key === 'ArrowRight') nc = (c + 1) % 9;
        selectCell(nr, nc);
        return;
    }

    // Digits input 1-9
    if (e.key >= '1' && e.key <= '9') {
        inputNumber(parseInt(e.key));
        return;
    }

    // Erase keys
    if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        eraseCell();
        return;
    }

    // Notes toggle shortcut 'N'
    if (e.key.toLowerCase() === 'n') {
        toggleNotesMode();
        return;
    }

    // Undo / Redo shortcuts (Ctrl+Z, Ctrl+Y)
    if (e.key.toLowerCase() === 'z' && e.ctrlKey) {
        undo();
        return;
    }
    if (e.key.toLowerCase() === 'y' && e.ctrlKey) {
        redo();
        return;
    }
}

// History stack save
function saveSnapshot() {
    const gridCopy = grid.map(row => [...row]);
    const notesCopy = notes.map(row => row.map(s => new Set(s)));
    undoStack.push({ grid: gridCopy, notes: notesCopy });
    redoStack = []; // clear redo
    if (undoStack.length > 50) undoStack.shift();
}

function undo() {
    if (isSolving || undoStack.length === 0) return;
    const gridCurrent = grid.map(row => [...row]);
    const notesCurrent = notes.map(row => row.map(s => new Set(s)));
    redoStack.push({ grid: gridCurrent, notes: notesCurrent });

    const prev = undoStack.pop();
    grid = prev.grid;
    notes = prev.notes;
    renderBoard();
    updateStatus('Undo applied', 'muted');
}

function redo() {
    if (isSolving || redoStack.length === 0) return;
    const gridCurrent = grid.map(row => [...row]);
    const notesCurrent = notes.map(row => row.map(s => new Set(s)));
    undoStack.push({ grid: gridCurrent, notes: notesCurrent });

    const next = redoStack.pop();
    grid = next.grid;
    notes = next.notes;
    renderBoard();
    updateStatus('Redo applied', 'muted');
}

// Place / toggle inputs
function inputNumber(val) {
    if (!selectedCell || givens[selectedCell.r][selectedCell.c]) return;
    const { r, c } = selectedCell;

    saveSnapshot();

    if (notesMode) {
        if (notes[r][c].has(val)) {
            notes[r][c].delete(val);
        } else {
            notes[r][c].add(val);
        }
        grid[r][c] = 0; // Clear value if editing notes
    } else {
        if (grid[r][c] === val) {
            grid[r][c] = 0; // Double click toggle-off
        } else {
            grid[r][c] = val;
            notes[r][c].clear(); // clear pencil markings
        }
    }
    renderBoard();
}

function eraseCell() {
    if (!selectedCell || givens[selectedCell.r][selectedCell.c]) return;
    const { r, c } = selectedCell;
    saveSnapshot();
    grid[r][c] = 0;
    notes[r][c].clear();
    renderBoard();
}

// UI State Updates
function updateStatus(text, badgeClass = '') {
    statusBadge.textContent = text;
    statusBadge.className = 'info-badge';
    
    if (badgeClass === 'success') statusBadge.classList.add('success');
    else if (badgeClass === 'danger') {
        statusBadge.classList.add('info-badge');
        statusBadge.style.color = 'var(--danger)';
        statusBadge.style.backgroundColor = 'rgba(231, 76, 60, 0.1)';
        statusBadge.style.borderColor = 'rgba(231, 76, 60, 0.2)';
    } else if (badgeClass === 'warning') {
        statusBadge.classList.add('info-badge');
        statusBadge.style.color = '#e67e22';
        statusBadge.style.backgroundColor = 'rgba(230, 126, 34, 0.1)';
        statusBadge.style.borderColor = 'rgba(230, 126, 34, 0.2)';
    }
}

function toggleNotesMode() {
    notesMode = !notesMode;
    if (notesMode) {
        btnNotes.classList.add('active');
        btnNotes.textContent = '✏️ Notes: ON';
        updateStatus('Pencil Notes Active');
    } else {
        btnNotes.classList.remove('active');
        btnNotes.textContent = '✏️ Notes: OFF';
        updateStatus('Pencil Notes Inactive');
    }
}

// Timer Logic
function startTimer() {
    stopTimer();
    secondsElapsed = 0;
    timerActive = true;
    timerInterval = setInterval(() => {
        if (timerActive) {
            secondsElapsed++;
            const mins = String(Math.floor(secondsElapsed / 60)).padStart(2, '0');
            const secs = String(secondsElapsed % 60).padStart(2, '0');
            timerDisplay.textContent = `${mins}:${secs}`;
        }
    }, 1000);
}

function stopTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerActive = false;
}

function pauseTimer() {
    timerActive = false;
}

function resumeTimer() {
    timerActive = true;
}

// Checkboard constraints
function isValid(r, c, val) {
    for (let i = 0; i < 9; i++) {
        if (i !== c && grid[r][i] === val) return false;
        if (i !== r && grid[i][c] === val) return false;
    }
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            const curr_r = br + i;
            const curr_c = bc + j;
            if ((curr_r !== r || curr_c !== c) && grid[curr_r][curr_c] === val) return false;
        }
    }
    return true;
}

function getConflicts() {
    const conflicts = new Set();
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            const val = grid[r][c];
            if (val !== 0) {
                grid[r][c] = 0;
                if (!isValid(r, c, val)) {
                    conflicts.add(`${r},${c}`);
                }
                grid[r][c] = val;
            }
        }
    }
    return conflicts;
}

// API Server Requests
async function generateNewGame() {
    abortVisualSolve();
    const difficulty = difficultySelect.value;
    updateStatus(`Generating ${difficulty} puzzle...`, 'warning');
    
    try {
        const response = await fetch(`/api/generate?difficulty=${difficulty}`);
        const data = await response.json();
        
        if (data.status === 'success') {
            // Load puzzle
            for (let r = 0; r < 9; r++) {
                for (let c = 0; c < 9; c++) {
                    grid[r][c] = data.puzzle[r][c];
                    givens[r][c] = data.puzzle[r][c] !== 0;
                    notes[r][c].clear();
                }
            }
            deselect();
            undoStack = [];
            redoStack = [];
            visualSolveCellStates = {};
            renderBoard();
            updateStatus('Puzzle Generated!', 'success');
            startTimer();
        } else {
            updateStatus('Generation Failed', 'danger');
        }
    } catch (e) {
        console.error(e);
        updateStatus('Server Offline / Error', 'danger');
    }
}

async function solveInstantly() {
    abortVisualSolve();
    if (getConflicts().size > 0) {
        alert('Cannot solve! Resolve duplicate conflicts on the board first.');
        return;
    }

    saveSnapshot();
    updateStatus('Solving...', 'warning');

    try {
        const response = await fetch('/api/solve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ grid })
        });
        const data = await response.json();

        if (data.status === 'success') {
            for (let r = 0; r < 9; r++) {
                for (let c = 0; c < 9; c++) {
                    grid[r][c] = data.solution[r][c];
                }
            }
            deselect();
            renderBoard();
            updateStatus('Solved!', 'success');
            stopTimer();
        } else {
            updateStatus(data.message || 'No solution exists!', 'danger');
        }
    } catch (e) {
        console.error(e);
        updateStatus('Server Connection Failed', 'danger');
    }
}

// Javascript Visual Solver Logic (Allows play, pause, stepping)
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function findEmptyCell() {
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            if (grid[r][c] === 0) return [r, c];
        }
    }
    return null;
}

async function solveBacktrackAsync() {
    const empty = findEmptyCell();
    if (!empty) return true;
    const [r, c] = empty;
    const key = `${r},${c}`;

    for (let val = 1; val <= 9; val++) {
        if (!isSolving) return false;

        // Visual Solve Event loop pause
        while (isSolving && isPaused && !stepRequested) {
            await sleep(30);
        }
        if (!isSolving) return false;

        if (isValid(r, c, val)) {
            grid[r][c] = val;
            visualSolveCellStates[key] = 'try';
            renderBoard();

            if (stepRequested) {
                stepRequested = false;
            } else {
                await sleep(solveSpeedMs);
            }

            if (await solveBacktrackAsync()) {
                return true;
            }

            grid[r][c] = 0;
            visualSolveCellStates[key] = 'backtrack';
            renderBoard();

            if (stepRequested) {
                stepRequested = false;
            } else {
                await sleep(solveSpeedMs);
            }
        }
    }
    visualSolveCellStates[key] = null;
    return false;
}

async function toggleVisualSolve() {
    if (isSolving) {
        // Handle Pause/Play transitions
        if (isPaused) {
            isPaused = false;
            btnSolveVisual.textContent = '⏸️ Pause Solve';
            btnSolveVisual.className = 'btn success';
            btnSolveVisual.style.backgroundColor = '#e67e22'; // Orange pause bg
            btnSolveVisual.style.borderColor = '#e67e22';
            updateStatus('Solver running...', 'success');
        } else {
            isPaused = true;
            btnSolveVisual.textContent = '▶️ Resume Solve';
            btnSolveVisual.className = 'btn success';
            updateStatus('Solver paused', 'warning');
        }
    } else {
        // Start Solve
        if (getConflicts().size > 0) {
            alert('Cannot solve! Resolve duplicate conflicts on the board first.');
            return;
        }

        saveSnapshot();
        isSolving = true;
        isPaused = false;
        deselect();
        pauseTimer();
        visualSolveCellStates = {};
        
        btnSolveVisual.textContent = '⏸️ Pause Solve';
        btnSolveVisual.style.backgroundColor = '#e67e22';
        btnSolveVisual.style.borderColor = '#e67e22';
        btnSolveInstant.disabled = true;
        btnSolveStep.disabled = true;
        
        updateStatus('Visual backtrack running...', 'success');
        
        const solved = await solveBacktrackAsync();
        
        isSolving = false;
        isPaused = false;
        visualSolveCellStates = {};
        btnSolveInstant.disabled = false;
        btnSolveStep.disabled = false;
        btnSolveVisual.textContent = '▶️ Visual Solve';
        btnSolveVisual.className = 'btn success';
        btnSolveVisual.removeAttribute('style'); // reset layout styles

        if (solved) {
            renderBoard();
            updateStatus('Solved!', 'success');
            stopTimer();
        } else {
            renderBoard();
            updateStatus('No solution exists!', 'danger');
        }
    }
}

async function stepSolve() {
    if (getConflicts().size > 0) {
        alert('Cannot solve! Resolve duplicate conflicts on the board first.');
        return;
    }

    if (!isSolving) {
        saveSnapshot();
        isSolving = true;
        isPaused = true;
        deselect();
        pauseTimer();
        visualSolveCellStates = {};
        btnSolveInstant.disabled = true;
        btnSolveVisual.textContent = '▶️ Resume Solve';
        
        // Launch solving thread in paused state
        solveBacktrackAsync().then((solved) => {
            isSolving = false;
            isPaused = false;
            visualSolveCellStates = {};
            btnSolveInstant.disabled = false;
            btnSolveVisual.textContent = '▶️ Visual Solve';
            btnSolveVisual.className = 'btn success';
            if (solved) {
                renderBoard();
                updateStatus('Solved!', 'success');
                stopTimer();
            } else if (!isSolving) {
                // Aborted by user
                updateStatus('Solve aborted');
            } else {
                renderBoard();
                updateStatus('No solution exists!', 'danger');
            }
        });
    }

    stepRequested = true;
}

function abortVisualSolve() {
    if (isSolving) {
        isSolving = false;
        isPaused = false;
        stepRequested = false;
        visualSolveCellStates = {};
        btnSolveInstant.disabled = false;
        btnSolveStep.disabled = false;
        btnSolveVisual.textContent = '▶️ Visual Solve';
        btnSolveVisual.className = 'btn success';
        btnSolveVisual.removeAttribute('style');
    }
}

// User Action controls
function clearUserCells() {
    abortVisualSolve();
    saveSnapshot();
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            if (!givens[r][c]) {
                grid[r][c] = 0;
                notes[r][c].clear();
            }
        }
    }
    deselect();
    renderBoard();
    updateStatus('User inputs cleared', 'warning');
}

function clearEntireBoard() {
    abortVisualSolve();
    saveSnapshot();
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            grid[r][c] = 0;
            givens[r][c] = false;
            notes[r][c].clear();
        }
    }
    deselect();
    stopTimer();
    timerDisplay.textContent = '00:00';
    renderBoard();
    updateStatus('Board cleared (Manual Input mode)', 'warning');
}

// Event Bindings
function bindUIEvents() {
    // Canvas click boundary deselect
    document.addEventListener('click', (e) => {
        if (!boardElement.contains(e.target) && !e.target.classList.contains('keypad-btn') && e.target.id !== 'btn-notes' && e.target.id !== 'btn-erase') {
            deselect();
        }
    });

    boardElement.addEventListener('keydown', handleKeyDown);
    
    // Game options
    btnGenerate.addEventListener('click', generateNewGame);
    
    // Solver Engine
    btnSolveInstant.addEventListener('click', solveInstantly);
    btnSolveVisual.addEventListener('click', toggleVisualSolve);
    btnSolveStep.addEventListener('click', stepSolve);
    
    sliderSpeed.addEventListener('input', (e) => {
        solveSpeedMs = parseInt(e.target.value);
        speedLabel.textContent = `${solveSpeedMs}ms`;
    });

    // History controls
    btnUndo.addEventListener('click', undo);
    btnRedo.addEventListener('click', redo);
    
    // Extra Clear actions
    btnClearUser.addEventListener('click', clearUserCells);
    btnClearAll.addEventListener('click', clearEntireBoard);
    
    // Auto conflict verification
    checkConflicts.addEventListener('change', (e) => {
        autoCheck = e.target.checked;
        renderBoard();
    });

    // Bottom Keypad listeners
    keypadNumbers.forEach(btn => {
        btn.addEventListener('click', () => {
            const val = parseInt(btn.dataset.value);
            inputNumber(val);
        });
    });
    btnNotes.addEventListener('click', toggleNotesMode);
    btnErase.addEventListener('click', eraseCell);
}

// Launch application
window.addEventListener('DOMContentLoaded', () => {
    initBoard();
    bindUIEvents();
    generateNewGame();
});
