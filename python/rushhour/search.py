"""Incremental BFS, A*, Weighted A* and Greedy best-first search.

All four share one engine. A ``Strategy`` decides how the frontier is ordered
and whether a position that was already expanded may be reopened when a
cheaper route to it appears. The engine advances one expansion per call, so
the interface can animate several searches side by side.

Guarantees with an admissible heuristic h and unit move costs:
  * BFS and A* return an optimal (fewest-moves) solution.
  * Weighted A* with weight w returns a solution of at most w x optimal moves.
  * Greedy best-first returns a solution if one exists within the limits, with no bound on its length.
"""

import heapq
from collections import deque
from dataclasses import dataclass
from time import perf_counter

from . import heuristics, trace

STATE_LIMIT = 100_000
TIME_LIMIT_SECONDS = 8.0
TERMINAL = frozenset({"solved", "unsolvable", "limited"})
DEFAULT_WEIGHT = 2.0
MIN_WEIGHT, MAX_WEIGHT = 1.0, 10.0


@dataclass(frozen=True, slots=True)
class Strategy:
    id: str
    informed: bool
    reopen: bool

    def priority(self, cost, estimate, weight):
        """Sort key for the frontier; ties prefer smaller h, then first discovered."""
        if self.id == "astar":
            return cost + estimate, estimate
        if self.id == "wastar":
            return cost + weight * estimate, estimate
        return estimate, cost  # greedy: h only, shorter routes first on ties


STRATEGIES = {
    "bfs": Strategy("bfs", informed=False, reopen=False),
    "astar": Strategy("astar", informed=True, reopen=True),
    "wastar": Strategy("wastar", informed=True, reopen=False),
    "greedy": Strategy("greedy", informed=True, reopen=False),
}
ALGORITHMS = tuple(STRATEGIES)


@dataclass(frozen=True, slots=True)
class Node:
    id: int
    cost: int
    heuristic: int | None
    parent: bytes | None = None
    vehicle: int = 0
    delta: int = 0


class SearchEngine:
    """One deterministic, incremental search over a single board."""

    def __init__(self, board, algorithm, heuristic="blockers", weight=DEFAULT_WEIGHT,
                 state_limit=STATE_LIMIT, time_limit=TIME_LIMIT_SECONDS):
        if algorithm not in STRATEGIES:
            raise ValueError(f"Unknown algorithm {algorithm!r}. Choose one of: {', '.join(ALGORITHMS)}.")
        if isinstance(weight, bool) or not isinstance(weight, (int, float)) or not MIN_WEIGHT <= weight <= MAX_WEIGHT:
            raise ValueError(f"Weight must be a number from {MIN_WEIGHT:g} to {MAX_WEIGHT:g}.")
        self.board = board
        self.strategy = STRATEGIES[algorithm]
        self.algorithm = algorithm
        self.heuristic_name = heuristic if self.strategy.informed else None
        self.estimate = heuristics.get(heuristic) if self.strategy.informed else None
        self.weight = float(weight) if algorithm == "wastar" else None
        self.state_limit = state_limit
        self.time_limit = time_limit

        self.status = "ready"
        self.current = board.initial
        self.current_cost = 0
        self.expanded = 0
        self.peak = 1
        self.elapsed = 0.0
        self.moves = None
        self.final_frontier = 0
        self.final_tree = None
        self.queue = deque()
        self.heap = []
        self.open_cost = {}
        self.sequence = 0

        root = Node(0, 0, self._estimate(board.initial))
        self.nodes = {board.initial: root}
        self.trace_states = [board.initial]
        self.trace_expanded = set()
        self._push(board.initial, root)
        if board.at_goal(board.initial):
            self._pop()
            self._finish("solved", [])

    # Frontier ---------------------------------------------------------------

    @property
    def uses_heap(self):
        return self.strategy.informed

    def _estimate(self, state):
        return self.estimate(self.board, state) if self.estimate else None

    def score(self, node):
        """The value the frontier is ordered by (f for A*-style searches, h for Greedy)."""
        if not self.strategy.informed:
            return None
        return self.strategy.priority(node.cost, node.heuristic, self.weight)[0]

    def _frontier_size(self):
        return len(self.open_cost) if self.uses_heap else len(self.queue)

    def _push(self, state, node):
        if not self.uses_heap:
            self.queue.append(state)
            return
        self.sequence += 1
        self.open_cost[state] = node.cost
        key = self.strategy.priority(node.cost, node.heuristic, self.weight)
        heapq.heappush(self.heap, (*key, self.sequence, state, node.cost))

    def _pop(self):
        if not self.uses_heap:
            return self.queue.popleft()
        while self.heap:
            *_, state, cost = heapq.heappop(self.heap)
            if self.open_cost.get(state) == cost:
                del self.open_cost[state]
                return state
        raise RuntimeError("The frontier lost its next state.")

    def _compact_heap(self):
        """Drop entries made stale by cost decreases, keeping tie order."""
        if len(self.heap) > max(64, 2 * len(self.open_cost)):
            self.heap = [entry for entry in self.heap if self.open_cost.get(entry[-2]) == entry[-1]]
            heapq.heapify(self.heap)

    # Results ----------------------------------------------------------------

    def move_of(self, node):
        return {"id": self.board.vehicles[node.vehicle].id, "delta": node.delta}

    def _reconstruct_moves(self, state):
        moves = []
        node = self.nodes[state]
        while node.parent is not None:
            moves.append(self.move_of(node))
            node = self.nodes[node.parent]
        return list(reversed(moves))

    def _finish(self, status, moves=None):
        self.final_frontier = self._frontier_size()
        self.peak = max(self.peak, self.final_frontier)
        self.status = status
        self.moves = moves
        self.discovered = len(self.nodes)
        self.final_tree = trace.build_tree(self)
        # Release search memory; the frame keeps only what the interface needs.
        self.nodes.clear()
        self.queue.clear()
        self.heap.clear()
        self.open_cost.clear()
        self.trace_states.clear()
        self.trace_expanded.clear()

    # Expansion --------------------------------------------------------------

    def _discover(self, state, successor, vehicle, delta, cost):
        """Record a successor. Returns False when the state limit stops the search."""
        known = self.nodes.get(successor)
        if known is not None:
            if not self.uses_heap or known.cost <= cost:
                return True
            if successor not in self.open_cost and not self.strategy.reopen:
                return True  # Already expanded; Weighted A* and Greedy do not reopen.
            identifier, estimate = known.id, known.heuristic
            self.trace_expanded.discard(identifier)
        else:
            identifier = len(self.nodes)
            if identifier >= self.state_limit:
                self._finish("limited")
                return False
            if identifier < trace.SAMPLE_LIMIT:
                self.trace_states.append(successor)
            estimate = self._estimate(successor)
        node = Node(identifier, cost, estimate, state, vehicle, delta)
        self.nodes[successor] = node
        self._push(successor, node)
        return True

    def _step(self):
        if self.elapsed >= self.time_limit:
            self._finish("limited")
            return

        state = self._pop()
        self.current = state
        self.current_cost = self.nodes[state].cost
        if self.board.at_goal(state):  # Informed searches test the goal when it is selected.
            self._finish("solved", self._reconstruct_moves(state))
            return

        self.status = "running"
        self.expanded += 1
        if self.nodes[state].id < trace.SAMPLE_LIMIT:
            self.trace_expanded.add(self.nodes[state].id)
        cost = self.current_cost + 1
        for successor, vehicle, delta in self.board.successors(state):
            if not self._discover(state, successor, vehicle, delta, cost):
                return
            if not self.uses_heap and self.board.at_goal(successor):
                # BFS tests the goal when a position is generated: every position
                # at this depth is already known to be no closer, so this is optimal.
                self.current, self.current_cost = successor, cost
                self._finish("solved", self._reconstruct_moves(successor))
                return

        if not self._frontier_size():
            self._finish("unsolvable")
            return
        self.peak = max(self.peak, self._frontier_size())
        if self.uses_heap:
            self._compact_heap()

    def advance_one(self):
        if self.status not in TERMINAL:
            started = perf_counter()
            self._step()
            self.elapsed += perf_counter() - started

    def run(self):
        while self.status not in TERMINAL:
            self.advance_one()
        return self

    # Reporting --------------------------------------------------------------

    def summary(self):
        """Metrics without the board or tree, for benchmarks."""
        terminal = self.status in TERMINAL
        return {
            "status": self.status,
            "solutionMoves": len(self.moves) if self.moves is not None else None,
            "expanded": self.expanded,
            "discovered": self.discovered if terminal else len(self.nodes),
            "peakFrontier": self.peak,
            "runtimeMs": self.elapsed * 1000,
        }

    def frame(self):
        board, state = self.board, self.current
        estimate = None
        if self.strategy.informed:
            estimate = self.estimate(board, state)
        score = None
        if estimate is not None:
            score = self.strategy.priority(self.current_cost, estimate, self.weight)[0]
        terminal = self.status in TERMINAL
        return {
            **self.summary(),
            "algorithm": self.algorithm,
            "heuristic": self.heuristic_name,
            "weight": self.weight,
            "board": board.to_wire(state),
            "frontier": self.final_frontier if terminal else self._frontier_size(),
            "g": self.current_cost,
            "h": estimate,
            "f": score,
            "blockers": board.blockers(state) if self.strategy.informed else [],
            "moves": self.moves,
            "tree": self.final_tree if self.final_tree is not None else trace.build_tree(self),
        }


def solve(board, algorithm, heuristic="blockers", weight=DEFAULT_WEIGHT,
          state_limit=STATE_LIMIT, time_limit=TIME_LIMIT_SECONDS):
    """Run one search to completion and return its final frame."""
    return SearchEngine(board, algorithm, heuristic, weight, state_limit, time_limit).run().frame()
