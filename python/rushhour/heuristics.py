"""Admissible estimates of the number of moves left to reach the goal.

Both heuristics count distinct vehicles that must each move at least once,
so neither can overestimate the true number of moves (one slide is one move).
``tests/python/test_heuristics.py`` checks this against exact distances.
"""

from functools import lru_cache
from itertools import product


def blockers(board, anchors):
    """1 for X's final slide plus 1 per distinct vehicle between X and the exit; 0 at the goal."""
    if board.at_goal(anchors):
        return 0
    return 1 + len(board.blocker_indices(anchors))


@lru_cache(maxsize=None)
def _column_span(cols, column, first_row, last_row):
    return sum(1 << (row * cols + column) for row in range(first_row, last_row + 1))


def _escape_obstacles(board, anchors, index):
    """For blocker ``index``, the vehicles in the way of each escape from X's row.

    A vertical blocker can leave X's row only by ending fully above or fully
    below it. On the way it must pass every cell between its current position
    and that final position, so any vehicle now in those cells must move first.
    Returns one frozenset of vehicle indices per direction that fits on the board.
    """
    vehicle = board.vehicles[index]
    if vehicle.axis != "V":
        return []  # A horizontal vehicle in X's row can never clear the lane.
    row = board.target.lane
    top, length = anchors[index], vehicle.length
    spans = []
    if row - length >= 0 and top > row - length:
        spans.append(_column_span(board.cols, vehicle.lane, row - length, top - 1))
    if row + length < board.rows:
        spans.append(_column_span(board.cols, vehicle.lane, top + length, row + length))
    options = []
    for span in spans:
        options.append(frozenset(other for other, (mask, anchor) in enumerate(zip(board.masks, anchors))
                                 if other != index and mask[anchor] & span))
    return options


def blocking_chain(board, anchors):
    """``blockers`` plus the fewest other vehicles that must move to let every blocker escape.

    X, each blocker and each extra vehicle are distinct and each needs at least
    one move, so the sum stays admissible. Each blocker picks its cheaper
    escape direction; the combination with the smallest union of extra
    vehicles is used, so shared obstacles are counted once.
    """
    if board.at_goal(anchors):
        return 0
    blocking = board.blocker_indices(anchors)
    counted = set(blocking)
    counted.add(board.target_index)
    choices = []
    for index in blocking:
        options = [obstacles - counted for obstacles in _escape_obstacles(board, anchors, index)]
        if options:
            choices.append(options)
    extra = min((len(frozenset().union(*combination)) for combination in product(*choices)), default=0)
    return 1 + len(blocking) + extra


HEURISTICS = {"blockers": blockers, "blocking_chain": blocking_chain}


def get(name):
    try:
        return HEURISTICS[name]
    except KeyError:
        raise ValueError(f"Unknown heuristic {name!r}. Choose one of: {', '.join(HEURISTICS)}.") from None
