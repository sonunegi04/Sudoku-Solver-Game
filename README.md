# Premium Python Web Sudoku Solver & Generator (HTML/CSS/JS)

An interactive, responsive single-page web Sudoku application served by a local Python server. It features glassmorphic aesthetics, puzzle generation across 4 difficulty tiers, duplicate conflict highlighting, undo/redo stacks, instant solving, and a step-by-step backtracking visualizer.

The server operates on standard Python libraries (`http.server`) with **zero third-party dependencies**, requiring no complex pip configurations or virtual environments.

---

## Features

- **Puzzle Generator**: Creates valid unique Sudoku grids with four difficulty levels: *Easy*, *Medium*, *Hard*, and *Expert* (integrated with a Python backend solver to guarantee unique solvability).
- **Interactive Board**: Highlight row, column, and 3x3 box crosshairs, check duplicates in real-time, and spotlight cells with the same selected digit.
- **Asynchronous Backtracking Visualizer**: Displays trials and backtracks frame-by-frame (emerald green for test placements, orange for backtracks) with speed controls (1ms - 500ms), play/pause, and single-step advancing.
- **Instant Solver**: Instantly computes and fills the board in milliseconds.
- **Helper Tools**: Undo, Redo, Eraser, Pencil Notes (for candidates), and game Timer.
- **Responsive Premium Glassmorphism UI**: Beautiful dark theme with subtle grid divisions, glow effects, and fluid resizing supporting desktop, tablet, and mobile browsers.

---

## Getting Started

### Prerequisites

All you need is **Python 3** installed on your system.

### Running the Application

1. Open your terminal or command prompt.
2. Navigate to the project directory:
   ```bash
   cd C:\Users\vivek\.gemini\antigravity\scratch\sudoku-solver
   ```
3. Start the local server:
   ```bash
   python server.py
   ```
4. The script will automatically open `http://127.0.0.1:5000` (or another open port) in your default web browser. If it doesn't open automatically, simply copy the URL from the terminal output and paste it into your browser.

---

## Keyboard Controls (When Grid is Focused)

Click on the grid board to focus it, and use these keyboard shortcuts:

| Action | Key Bind |
|---|---|
| **Navigate Grid** | Arrow keys (`Up`, `Down`, `Left`, `Right`) |
| **Input Number** | Number keys `1` - `9` |
| **Erase Number** | `Backspace`, `Delete`, or `0` |
| **Deselect focus** | `Escape` |
| **Toggle Pencil Notes** | Key `N` |
| **Undo Last Action** | `Ctrl + Z` |
| **Redo Action** | `Ctrl + Y` |

---

## Data Structures & Algorithms (DSA) Overview

This project showcases several fundamental concepts in computer science, specifically grid manipulation, constraint-based graph search, and state rollback:

### 1. Data Structures Used

*   **2D Array (Matrix)**: The board state is represented as a \(9 \times 9\) matrix. Lookups, updates, and cell access are performed in \(O(1)\) constant time complexity.
*   **Hash Set (`Set`)**: Used for real-time validation and conflict detection. Standard array searches for duplicates take \(O(N)\) time, but tracking duplicates via Hash Sets ensures \(O(1)\) average time complexity for validation checks.
*   **Stack (LIFO)**: The undo and redo features utilize standard Last-In-First-Out stacks. When an action is taken, a state copy is pushed to the stack. `Undo` pops from the undo stack and pushes to the redo stack, executing in \(O(1)\) time.

### 2. Backtracking Algorithm (Depth-First Search)

The core solver uses a recursive **Backtracking (DFS)** search on the grid's state space:
1.  **Selection (Base Case)**: Find an unassigned cell \((row, col)\). If all cells are filled, the board is successfully solved.
2.  **Constraint Check**: Iterate numbers 1 through 9. For each candidate, check standard Sudoku rules:
    *   Row uniqueness: No matching values in \(grid[row][0 \dots 8]\)
    *   Column uniqueness: No matching values in \(grid[0 \dots 8][col]\)
    *   Block uniqueness: No matching values in the corresponding \(3 \times 3\) box
3.  **Recursive Step (DFS)**: If a number is valid, assign it to the cell. Recursively call the solver for the next cell.
4.  **Backtrack (State Rollback)**: If the recursive call returns false (meaning the branch leads to a dead end), clear the cell value (\(0\)) and attempt the next candidate number.

### 3. Complexity Analysis

*   **Time Complexity**: 
    *   *Theoretical Worst Case*: \(O(9^{81})\) which is the search space limit of the \(9 \times 9\) board.
    *   *Practical Case*: Significantly faster due to **pruning**. Checking cell constraints early cuts off entire branches of the recursion tree, resolving most grids in milliseconds.
*   **Space Complexity**: 
    *   \(O(N)\) where \(N \le 81\) representing the maximum height of the recursive call stack (one frame per empty cell).

