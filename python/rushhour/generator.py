"""Puzzle generation: random 6x6 layouts ranked by their hardest starting position.

A layout is built with X already at the exit. Every position reachable from it
forms a "component". A reverse BFS that starts from every goal position in the
component gives each position its exact distance to the exit; the farthest one
is the hardest puzzle that layout can offer. The same routine produces the
preset library (``tools/generate_presets.py``) and the in-app random puzzles.
"""

import random
from collections import deque

from .board import Board, position_mask

SIZE = 6
COMPONENT_LIMIT = 6_500
TARGET = ("H", 2, 2, 4, position_mask(SIZE, "H", 2, 2, 4))
PLACEMENTS = tuple(
    (axis, lane, length, anchor, position_mask(SIZE, axis, lane, length, anchor))
    for axis in ("H", "V")
    for lane in range(SIZE)
    if (axis, lane) != ("H", 2)
    for length in (2, 3)
    for anchor in range(SIZE + 1 - length)
)
RANDOM_ATTEMPTS = 40
RANDOM_MIN_MOVES = 5


def difficulty_for(optimal_moves):
    if optimal_moves < 5:
        return "Beginner"
    if optimal_moves < 10:
        return "Intermediate"
    if optimal_moves < 20:
        return "Advanced"
    return "Expert"


def make_layout(rng, count, parent=()):
    """Place up to ``count`` vehicles (X included) on free cells, keeping ``parent``'s vehicles."""
    layout = [TARGET, *parent[1:]]
    occupied = sum(entry[4] for entry in layout)
    while len(layout) < count:
        free = [entry for entry in PLACEMENTS if not entry[4] & occupied]
        if not free:
            break
        entry = rng.choice(free)
        layout.append(entry)
        occupied |= entry[4]
    return (TARGET, *sorted(layout[1:], key=lambda entry: (entry[0], entry[1], entry[3], entry[2])))


def mutate_layout(rng, layout):
    remainder = list(layout)
    removed = min(rng.choice((1, 1, 1, 2, 2, 3)), len(remainder) - 2)
    for _ in range(removed):
        remainder.pop(rng.randrange(1, len(remainder)))
    return make_layout(rng, len(layout) + rng.choice((-1, 0, 0, 0, 1)), remainder)


def layout_board(layout):
    vehicles = []
    for index, (axis, lane, length, anchor, _) in enumerate(layout):
        row, col = (lane, anchor) if axis == "H" else (anchor, lane)
        vehicles.append({"id": "X" if index == 0 else chr(64 + index),
                         "row": row, "col": col, "axis": axis, "length": length})
    return Board.from_wire({"rows": SIZE, "cols": SIZE, "vehicles": vehicles})


def rank_component(board, components=None, limit=COMPONENT_LIMIT):
    """Return ``(state, moves)`` for a position farthest from the exit in ``board``'s component.

    Returns None when the component has more than ``limit`` positions, or when
    ``components`` (a set of signatures already used) contains this component.
    """
    queue = deque([board.initial])
    reachable = {board.initial}
    goals = [board.initial] if board.at_goal(board.initial) else []
    while queue:
        for state, _, _ in board.successors(queue.popleft()):
            if state in reachable:
                continue
            if len(reachable) >= limit:
                return None
            reachable.add(state)
            queue.append(state)
            if board.at_goal(state):
                goals.append(state)
    if not goals:
        return None

    if components is not None:
        topology = tuple((piece.axis, piece.lane, piece.length) for piece in board.vehicles)
        signature = (topology, min(reachable))
        if signature in components:
            return None
        components.add(signature)

    queue = deque((state, 0) for state in goals)
    seen = set(goals)
    state, depth = goals[0], 0
    while queue:
        state, depth = queue.popleft()
        for successor, _, _ in board.successors(state):
            if successor not in seen:
                seen.add(successor)
                queue.append((successor, depth + 1))
    return state, depth


def random_preset(seed):
    """A reproducible random 6x6 puzzle: the hardest start among a few random layouts.

    Uses a fixed number of attempts (no clock), so a seed gives the same board
    on every device. Returns None if no layout reaches ``RANDOM_MIN_MOVES``.
    """
    rng = random.Random(seed)
    best = None
    for _ in range(RANDOM_ATTEMPTS):
        board = layout_board(make_layout(rng, rng.randint(7, 13)))
        ranked = rank_component(board)
        if ranked is None:
            continue
        state, moves = ranked
        if best is None or moves > best[2]:
            best = (board, state, moves)
        if moves >= RANDOM_MIN_MOVES and rng.random() < 0.5:
            break
    if best is None or best[2] < 1:
        return None
    board, state, moves = best
    return {"id": f"random-{seed}", "name": f"Random {seed}",
            "difficulty": difficulty_for(moves), "optimalMoves": moves,
            "board": board.to_wire(state), "seed": seed}
