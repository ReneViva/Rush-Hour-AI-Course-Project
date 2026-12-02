"""Shared fixtures and helpers for the solver tests."""

import json
import sys
from collections import deque
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "python"))

import rushhour  # noqa: E402

FIXTURES = json.loads((ROOT / "tests" / "fixtures" / "boards.json").read_text(encoding="utf-8"))
CLASSIC = FIXTURES["boards"][0]["board"]
WEIGHTS = (1.5, 2.0, 3.0, 5.0)


@lru_cache(maxsize=None)
def presets():
    return json.loads((ROOT / "src" / "data" / "presets.json").read_text(encoding="utf-8"))


def board_anchors(board):
    return [vehicle["col"] if vehicle["axis"] == "H" else vehicle["row"] for vehicle in board["vehicles"]]


def replay(board, moves):
    """Apply wire moves one by one, failing on any illegal move; return the final state."""
    state = board.initial
    for move in moves:
        choices = [successor for successor, index, delta in board.successors(state)
                   if board.vehicles[index].id == move["id"] and delta == move["delta"]]
        if len(choices) != 1:
            raise AssertionError(f"Illegal move {move} on {board.to_wire(state)}")
        state = choices[0]
    return state


def exact_distances(board):
    """Every position reachable from the start, mapped to its true moves-to-goal (None if stuck)."""
    reachable, queue, goals = {board.initial}, deque([board.initial]), []
    while queue:
        state = queue.popleft()
        if board.at_goal(state):
            goals.append(state)
        for successor, _, _ in board.successors(state):
            if successor not in reachable:
                reachable.add(successor)
                queue.append(successor)
    distance = dict.fromkeys(goals, 0)
    queue = deque(goals)
    while queue:  # Moves are reversible, so a reverse BFS from the goals is exact.
        state = queue.popleft()
        for successor, _, _ in board.successors(state):
            if successor not in distance:
                distance[successor] = distance[state] + 1
                queue.append(successor)
    return {state: distance.get(state) for state in reachable}
