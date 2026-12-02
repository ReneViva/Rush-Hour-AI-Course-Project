"""JSON functions the browser worker calls through Pyodide.

Every function takes and returns JSON strings, so the worker never handles
Python objects directly.
"""

import json

from . import heuristics
from .board import Board
from .generator import random_preset
from .search import ALGORITHMS, DEFAULT_WEIGHT, TERMINAL, SearchEngine

MAX_ROUNDS = 1000


def parse_options(options_json):
    """Validate ``{"algorithms": [...], "heuristic": str, "weight": number}``; all keys optional."""
    if options_json is None:
        options = {}
    else:
        if not isinstance(options_json, str):
            raise ValueError("Send the search options as a JSON string.")
        try:
            options = json.loads(options_json)
        except json.JSONDecodeError as error:
            raise ValueError("Search options JSON could not be read.") from error
        if not isinstance(options, dict):
            raise ValueError("Search options must be an object.")
    algorithms = options.get("algorithms", list(ALGORITHMS))
    if (not isinstance(algorithms, list) or not algorithms
            or any(name not in ALGORITHMS for name in algorithms) or len(set(algorithms)) != len(algorithms)):
        raise ValueError(f"Choose one or more distinct algorithms from: {', '.join(ALGORITHMS)}.")
    heuristic = options.get("heuristic", "blockers")
    heuristics.get(heuristic)
    weight = options.get("weight", DEFAULT_WEIGHT)
    return {"algorithms": algorithms, "heuristic": heuristic, "weight": weight}


def parse_board(board_json):
    if not isinstance(board_json, str):
        raise ValueError("Send the board as a JSON string.")
    try:
        data = json.loads(board_json)
    except json.JSONDecodeError as error:
        raise ValueError("Board JSON could not be read.") from error
    return Board.from_wire(data)


class SearchSession:
    """Several searches on the same board, advanced in lockstep: one expansion each per round."""

    def __init__(self, board, options):
        self.lanes = {name: SearchEngine(board, name, options["heuristic"], options["weight"])
                      for name in options["algorithms"]}

    def advance(self, rounds):
        for _ in range(rounds):
            if all(lane.status in TERMINAL for lane in self.lanes.values()):
                break
            for lane in self.lanes.values():
                lane.advance_one()
        return self.frames()

    def frames(self):
        return {name: lane.frame() for name, lane in self.lanes.items()}


_session = None


def start(board_json, options_json=None):
    global _session
    _session = SearchSession(parse_board(board_json), parse_options(options_json))
    return json.dumps(_session.frames())


def advance(rounds):
    if type(rounds) is not int or not 1 <= rounds <= MAX_ROUNDS:
        raise ValueError(f"Advance by 1 to {MAX_ROUNDS} search rounds.")
    if _session is None:
        raise ValueError("Start a search before advancing it.")
    return json.dumps(_session.advance(rounds))


def reset():
    global _session
    _session = None


def solve_board(board_json, options_json=None):
    """Run each requested search to completion and return only its metrics (for benchmarks)."""
    board, options = parse_board(board_json), parse_options(options_json)
    return json.dumps({name: SearchEngine(board, name, options["heuristic"], options["weight"]).run().summary()
                       for name in options["algorithms"]})


def random_board(seed):
    if type(seed) is not int:
        raise ValueError("Random seed must be an integer.")
    return json.dumps(random_preset(seed))
