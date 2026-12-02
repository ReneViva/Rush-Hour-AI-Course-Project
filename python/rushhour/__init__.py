"""Rush Hour Lab solver package.

Modules:
  board       rules, state encoding and legal moves
  heuristics  admissible move estimates (blockers, blocking_chain)
  search      BFS, A*, Weighted A* and Greedy best-first in one incremental engine
  trace       bounded search-tree sample for the interface diagram
  generator   preset and random puzzle generation
  bridge      JSON functions called from the browser worker
"""

from .board import Board, Vehicle, position_mask
from .bridge import advance, random_board, reset, solve_board, start
from .generator import difficulty_for, random_preset, rank_component
from .heuristics import HEURISTICS
from .search import ALGORITHMS, STATE_LIMIT, TERMINAL, TIME_LIMIT_SECONDS, SearchEngine, solve
from .trace import PATH_LIMIT, SAMPLE_LIMIT

__all__ = [
    "ALGORITHMS", "HEURISTICS", "PATH_LIMIT", "SAMPLE_LIMIT", "STATE_LIMIT", "TERMINAL",
    "TIME_LIMIT_SECONDS", "Board", "SearchEngine", "Vehicle", "advance", "difficulty_for",
    "position_mask", "random_board", "random_preset", "rank_component", "reset", "solve",
    "solve_board", "start",
]
