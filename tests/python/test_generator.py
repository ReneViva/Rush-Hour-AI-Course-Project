import json
import unittest
from collections import Counter

from support import exact_distances, presets, rushhour


class GeneratorTests(unittest.TestCase):
    def test_seeded_random_board_is_reproducible_and_certified(self):
        first = json.loads(rushhour.random_board(246346))
        self.assertIsNotNone(first)
        self.assertEqual(first, json.loads(rushhour.random_board(246346)))
        self.assertNotEqual(first["board"], json.loads(rushhour.random_board(12))["board"])
        self.assertEqual(first["seed"], 246346)
        board = rushhour.Board.from_wire(first["board"])
        result = rushhour.solve(board, "bfs")
        self.assertEqual(len(result["moves"]), first["optimalMoves"])
        self.assertEqual(rushhour.difficulty_for(first["optimalMoves"]), first["difficulty"])

    def test_random_boards_start_at_the_hardest_position_of_their_layout(self):
        tiers = Counter()
        for seed in range(12):
            preset = rushhour.random_preset(seed)
            board = rushhour.Board.from_wire(preset["board"])
            distances = exact_distances(board)
            self.assertEqual(distances[board.initial], preset["optimalMoves"])
            self.assertEqual(max(d for d in distances.values() if d is not None), preset["optimalMoves"])
            tiers[preset["difficulty"]] += 1
        self.assertLess(tiers["Beginner"], 3)

    def test_rank_component_finds_the_farthest_position(self):
        board = rushhour.Board.from_wire(presets()[5]["board"])
        distances = exact_distances(board)
        state, moves = rushhour.rank_component(board)
        self.assertEqual(moves, max(d for d in distances.values() if d is not None))
        self.assertEqual(distances[state], moves)
        self.assertIsNone(rushhour.rank_component(board, limit=3))


if __name__ == "__main__":
    unittest.main()
