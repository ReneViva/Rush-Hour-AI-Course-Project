import unittest

from support import FIXTURES, rushhour


class BoardTests(unittest.TestCase):
    def test_shared_validation_fixtures(self):
        for fixture in FIXTURES["boards"]:
            with self.subTest(fixture["name"]):
                if fixture["valid"]:
                    board = rushhour.Board.from_wire(fixture["board"])
                    self.assertEqual(board.to_wire(board.initial), fixture["board"])
                    self.assertEqual(board.at_goal(board.initial), fixture["solved"])
                else:
                    with self.assertRaises(ValueError):
                        rushhour.Board.from_wire(fixture["board"])

    def test_shared_move_fixtures(self):
        for fixture in FIXTURES["moves"]:
            with self.subTest(fixture["name"]):
                board = rushhour.Board.from_wire(fixture["board"])
                moves = [{"id": board.vehicles[index].id, "delta": delta}
                         for _, index, delta in board.successors(board.initial)]
                self.assertEqual(fixture["move"] in moves, fixture["legal"])

    def test_blockers_are_distinct_vehicles_in_id_order(self):
        board = rushhour.Board.from_wire({"rows": 4, "cols": 8, "vehicles": [
            {"id": "X", "row": 1, "col": 1, "axis": "H", "length": 3},
            {"id": "B", "row": 0, "col": 7, "axis": "V", "length": 2},
            {"id": "A", "row": 1, "col": 4, "axis": "H", "length": 3},
        ]})
        self.assertEqual(board.blockers(board.initial), ["A", "B"])


if __name__ == "__main__":
    unittest.main()
