import unittest

from support import CLASSIC, exact_distances, presets, rushhour
from rushhour import heuristics


class HeuristicTests(unittest.TestCase):
    def test_blockers_counts_a_multi_cell_blocker_once(self):
        board = rushhour.Board.from_wire({"rows": 4, "cols": 8, "vehicles": [
            {"id": "X", "row": 1, "col": 1, "axis": "H", "length": 3},
            {"id": "A", "row": 1, "col": 4, "axis": "H", "length": 3},
        ]})
        self.assertEqual(heuristics.blockers(board, board.initial), 2)

    def test_blocking_chain_counts_a_vehicle_that_traps_a_blocker(self):
        # A blocks the exit lane and is too long to escape upward; C sits below it, so C must move too.
        board = rushhour.Board.from_wire({"rows": 5, "cols": 6, "vehicles": [
            {"id": "X", "row": 1, "col": 0, "axis": "H", "length": 2},
            {"id": "A", "row": 1, "col": 3, "axis": "V", "length": 3},
            {"id": "C", "row": 4, "col": 3, "axis": "H", "length": 2},
        ]})
        self.assertEqual(heuristics.blockers(board, board.initial), 2)
        self.assertEqual(heuristics.blocking_chain(board, board.initial), 3)
        self.assertEqual(rushhour.solve(board, "bfs")["g"], 3)

    def test_blocking_chain_counts_a_shared_obstacle_once(self):
        board = rushhour.Board.from_wire({"rows": 5, "cols": 7, "vehicles": [
            {"id": "X", "row": 1, "col": 0, "axis": "H", "length": 2},
            {"id": "A", "row": 1, "col": 3, "axis": "V", "length": 3},
            {"id": "B", "row": 1, "col": 4, "axis": "V", "length": 3},
            {"id": "C", "row": 4, "col": 3, "axis": "H", "length": 2},
        ]})
        self.assertEqual(heuristics.blocking_chain(board, board.initial), 4)
        self.assertEqual(rushhour.solve(board, "bfs")["g"], 4)

    def test_both_heuristics_are_admissible_and_consistent_on_every_preset(self):
        boards = [CLASSIC] + [preset["board"] for preset in presets()]
        for index, wire in enumerate(boards):
            board = rushhour.Board.from_wire(wire)
            distances = exact_distances(board)
            for name, estimate in heuristics.HEURISTICS.items():
                with self.subTest(board=index, heuristic=name):
                    for state, distance in distances.items():
                        h = estimate(board, state)
                        if distance is not None:
                            self.assertLessEqual(h, distance)
                        self.assertEqual(h == 0, board.at_goal(state))
                        for successor, _, _ in board.successors(state):
                            self.assertLessEqual(h, 1 + estimate(board, successor))

    def test_blocking_chain_dominates_blockers(self):
        board = rushhour.Board.from_wire(presets()[-1]["board"])
        states = exact_distances(board)
        self.assertTrue(all(heuristics.blocking_chain(board, s) >= heuristics.blockers(board, s) for s in states))
        self.assertTrue(any(heuristics.blocking_chain(board, s) > heuristics.blockers(board, s) for s in states))

    def test_unknown_heuristic_is_rejected(self):
        with self.assertRaises(ValueError):
            heuristics.get("manhattan")


if __name__ == "__main__":
    unittest.main()
