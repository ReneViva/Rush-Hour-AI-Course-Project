"""Write tests/fixtures/analysis.json: Python's figures for positions the TypeScript analysis must match.

For each preset it records the start and a few other reachable positions (spread
evenly through the reachable set, plus every position where the blocking chain
exceeds blocking cars, up to a cap), with the legal move count, both heuristics
and the exact distance. Run: python -B tools/generate_analysis_fixture.py
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "python"))
sys.path.insert(0, str(ROOT / "tests" / "python"))
from rushhour import Board, heuristics  # noqa: E402
from support import exact_distances, presets  # noqa: E402

SPREAD, CHAIN_CASES = 4, 3


def entry(board, state, distance):
    return {"board": board.to_wire(state), "legalMoves": sum(1 for _ in board.successors(state)),
            "blockingCars": heuristics.blockers(board, state),
            "blockingChain": heuristics.blocking_chain(board, state),
            "trueDistance": distance, "atGoal": board.at_goal(state)}


def main():
    cases = []
    for preset in presets():
        board = Board.from_wire(preset["board"])
        distances = exact_distances(board)
        states = sorted(distances)
        picked = [board.initial] + states[::max(1, len(states) // SPREAD)][:SPREAD]
        picked += [s for s in states if heuristics.blocking_chain(board, s) > heuristics.blockers(board, s)][:CHAIN_CASES]
        for state in dict.fromkeys(picked):
            cases.append({"preset": preset["id"], **entry(board, state, distances[state])})
    path = ROOT / "tests" / "fixtures" / "analysis.json"
    path.write_text(json.dumps({"cases": cases}, indent=1) + "\n", encoding="utf-8")
    print(f"Wrote {len(cases)} positions to {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
