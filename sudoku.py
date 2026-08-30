import random
import copy

class SudokuBoard:
    def __init__(self, grid=None):
        # 9x9 board values (0 represents empty cell)
        if grid is None:
            self.grid = [[0 for _ in range(9)] for _ in range(9)]
        else:
            self.grid = copy.deepcopy(grid)
        
        # Boolean grid to mark which cells are part of the original puzzle (clues)
        self.givens = [[False for _ in range(9)] for _ in range(9)]
        self.update_givens()

        # Set of notes/candidates for each cell: (row, col) -> set of ints
        self.notes = {(r, c): set() for r in range(9) for c in range(9)}

    def update_givens(self):
        for r in range(9):
            for c in range(9):
                if self.grid[r][c] != 0:
                    self.givens[r][c] = True
                else:
                    self.givens[r][c] = False

    def is_given(self, r, c):
        return self.givens[r][c]

    def clear(self):
        """Resets the board completely."""
        self.grid = [[0 for _ in range(9)] for _ in range(9)]
        self.givens = [[False for _ in range(9)] for _ in range(9)]
        self.notes = {(r, c): set() for r in range(9) for c in range(9)}

    def clear_user_cells(self):
        """Clears only user-entered cells (non-givens)."""
        for r in range(9):
            for c in range(9):
                if not self.givens[r][c]:
                    self.grid[r][c] = 0
                    self.notes[(r, c)].clear()

    def get_value(self, r, c):
        return self.grid[r][c]

    def set_value(self, r, c, val):
        if not self.givens[r][c]:
            self.grid[r][c] = val
            # Clear notes when a value is set
            self.notes[(r, c)].clear()

    def toggle_note(self, r, c, val):
        if not self.givens[r][c] and self.grid[r][c] == 0:
            if val in self.notes[(r, c)]:
                self.notes[(r, c)].remove(val)
            else:
                self.notes[(r, c)].add(val)

    def get_notes(self, r, c):
        return self.notes[(r, c)]

    def is_valid(self, r, c, val):
        """Checks if placing val at (r, c) is valid under standard Sudoku rules."""
        # Row check
        for col in range(9):
            if col != c and self.grid[r][col] == val:
                return False

        # Column check
        for row in range(9):
            if row != r and self.grid[row][c] == val:
                return False

        # Box check (3x3 grid)
        box_r, box_c = (r // 3) * 3, (c // 3) * 3
        for i in range(3):
            for j in range(3):
                curr_r, curr_c = box_r + i, box_c + j
                if (curr_r != r or curr_c != c) and self.grid[curr_r][curr_c] == val:
                    return False

        return True

    def find_empty(self):
        """Finds an empty cell in the grid. Returns (r, c) or None."""
        for r in range(9):
            for c in range(9):
                if self.grid[r][c] == 0:
                    return r, c
        return None

    def get_conflicts(self):
        """Finds all cells that have conflicting numbers with their rows/cols/boxes."""
        conflicts = set()
        for r in range(9):
            for c in range(9):
                val = self.grid[r][c]
                if val != 0:
                    # Temporarily clear cell to check if it's valid
                    self.grid[r][c] = 0
                    if not self.is_valid(r, c, val):
                        conflicts.add((r, c))
                    self.grid[r][c] = val
        return conflicts

    def solve_instant(self):
        """Solves the Sudoku puzzle instantly using backtracking. Updates grid in-place."""
        def backtrack():
            empty = self.find_empty()
            if not empty:
                return True
            r, c = empty

            for val in range(1, 10):
                if self.is_valid(r, c, val):
                    self.grid[r][c] = val
                    if backtrack():
                        return True
                    self.grid[r][c] = 0
            return False

        return backtrack()

    def solve_visual_generator(self):
        """
        A recursive generator that yields (r, c, val, state) at each step.
        States:
          - 'try': trying a number
          - 'backtrack': resetting cell to empty
          - 'success': completed board
        """
        def helper():
            empty = self.find_empty()
            if not empty:
                yield (0, 0, 0, 'success')
                return

            r, c = empty
            for val in range(1, 10):
                if self.is_valid(r, c, val):
                    self.grid[r][c] = val
                    yield (r, c, val, 'try')

                    sub_gen = helper()
                    success = False
                    for step in sub_gen:
                        yield step
                        if step[3] == 'success':
                            success = True
                    
                    if success:
                        return
                    
                    self.grid[r][c] = 0
                    yield (r, c, 0, 'backtrack')
            
            return # trigger backtracking

        return helper()


def count_solutions(grid, limit=2):
    """Counts the number of solutions for a grid, capped at limit."""
    count = 0
    
    def solve_helper():
        nonlocal count
        if count >= limit:
            return
        
        # Find first empty cell
        empty = None
        for r in range(9):
            for c in range(9):
                if grid[r][c] == 0:
                    empty = (r, c)
                    break
            if empty:
                break
                
        if not empty:
            count += 1
            return

        r, c = empty
        for val in range(1, 10):
            # Check validity in-line for speed
            # Row check
            row_ok = True
            for col in range(9):
                if grid[r][col] == val:
                    row_ok = False
                    break
            if not row_ok:
                continue

            # Col check
            col_ok = True
            for row in range(9):
                if grid[row][c] == val:
                    col_ok = False
                    break
            if not col_ok:
                continue

            # Box check
            box_ok = True
            box_r, box_c = (r // 3) * 3, (c // 3) * 3
            for i in range(3):
                for j in range(3):
                    if grid[box_r + i][box_c + j] == val:
                        box_ok = False
                        break
                if not box_ok:
                    break
            if not box_ok:
                continue

            grid[r][c] = val
            solve_helper()
            grid[r][c] = 0

    solve_helper()
    return count


def generate_puzzle(difficulty="Medium"):
    """
    Generates a new valid Sudoku puzzle.
    Returns: (puzzle_grid, solved_grid)
    Difficulty levels dictate clue counts:
      - Easy: 38 - 42 clues
      - Medium: 32 - 37 clues
      - Hard: 26 - 31 clues
      - Expert: 17 - 25 clues
    """
    # 1. Generate a random solved board
    solved = [[0 for _ in range(9)] for _ in range(9)]
    
    def fill_board():
        for r in range(9):
            for c in range(9):
                if solved[r][c] == 0:
                    nums = list(range(1, 10))
                    random.shuffle(nums)
                    for val in nums:
                        # inline validation
                        valid = True
                        for col in range(9):
                            if solved[r][col] == val:
                                valid = False; break
                        if not valid: continue
                        for row in range(9):
                            if solved[row][c] == val:
                                valid = False; break
                        if not valid: continue
                        br, bc = (r // 3) * 3, (c // 3) * 3
                        for i in range(3):
                            for j in range(3):
                                if solved[br+i][bc+j] == val:
                                    valid = False; break
                            if not valid: break
                        if not valid: continue
                        
                        solved[r][c] = val
                        if fill_board():
                            return True
                        solved[r][c] = 0
                    return False
        return True

    fill_board()
    
    # Copy solved board to puzzle board
    puzzle = copy.deepcopy(solved)
    
    # Target clues range
    if difficulty == "Easy":
        target = random.randint(38, 42)
    elif difficulty == "Hard":
        target = random.randint(26, 31)
    elif difficulty == "Expert":
        target = random.randint(17, 25)
    else: # Medium
        target = random.randint(32, 37)

    cells = [(r, c) for r in range(9) for c in range(9)]
    random.shuffle(cells)
    
    clues_count = 81
    
    # Remove cells while maintaining unique solution
    for r, c in cells:
        if clues_count <= target:
            break
            
        val = puzzle[r][c]
        puzzle[r][c] = 0
        clues_count -= 1
        
        # Test uniqueness
        grid_copy = copy.deepcopy(puzzle)
        if count_solutions(grid_copy, limit=2) != 1:
            # If not unique, restore cell value
            puzzle[r][c] = val
            clues_count += 1

    return puzzle, solved
