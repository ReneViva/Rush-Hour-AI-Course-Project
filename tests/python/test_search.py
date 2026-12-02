import math
import unittest

from support import CLASSIC, WEIGHTS, board_anchors, presets, replay, rushhour
from rushhour.generator import difficulty_for


class SearchTests(unittest.TestCase):
    def test_clear_corridor_is_one_move_even_for_multiple_cells(self):
        board = rushhour.Board.from_wire({"rows": 5, "cols": 9, "vehicles": [
            {"id": "X", "row": 4, "col": 1, "axis": "H", "length": 4},
        ]})
        for algorithm in rushhour.ALGORITHMS:
            with self.subTest(algorithm):
                result = rushhour.solve(board, algorithm)
                self.assertEqual(result["status"], "solved")
                self.assertEqual(result["moves"], [{"id": "X", "delta": 4}])

    def test_resource_limit_is_not_proof_of_no_solution(self):
        classic = rushhour.Board.from_wire(CLASSIC)
        jammed = rushhour.Board.from_wire({"rows": 4, "cols": 4, "vehicles": [
            {"id": "X", "row": 1, "col": 0, "axis": "H", "length": 2},
            {"id": "A", "row": 1, "col": 2, "axis": "H", "length": 2},
        ]})
        for algorithm in rushhour.ALGORITHMS:
            with self.subTest(algorithm):
                limited = rushhour.solve(classic, algorithm, state_limit=1)
                self.assertEqual(limited["status"], "limited")
                self.assertIsNone(limited["moves"])
                limited_by_time = rushhour.solve(classic, algorithm, time_limit=0)
                self.assertEqual(limited_by_time["status"], "limited")
                self.assertEqual(limited_by_time["expanded"], 0)
                impossible = rushhour.solve(jammed, algorithm)
                self.assertEqual(impossible["status"], "unsolvable")
                self.assertEqual(impossible["expanded"], 1)
                self.assertEqual(impossible["frontier"], 0)

    def test_presets_are_certified_and_every_algorithm_keeps_its_guarantee(self):
        library = presets()
        self.assertEqual(len({preset["id"] for preset in library}), 32)
        for preset in library:
            board = rushhour.Board.from_wire(preset["board"])
            optimal = preset["optimalMoves"]
            self.assertEqual((board.rows, board.cols), (6, 6))
            self.assertEqual(difficulty_for(optimal), preset["difficulty"])
            runs = [("bfs", None, None), ("greedy", "blockers", None), ("greedy", "blocking_chain", None)]
            runs += [("astar", heuristic, None) for heuristic in rushhour.HEURISTICS]
            runs += [("wastar", heuristic, weight) for heuristic in rushhour.HEURISTICS for weight in WEIGHTS]
            for algorithm, heuristic, weight in runs:
                with self.subTest(preset=preset["id"], algorithm=algorithm, heuristic=heuristic, weight=weight):
                    result = rushhour.solve(board, algorithm, heuristic or "blockers", weight or 2.0)
                    self.assertEqual(result["status"], "solved")
                    moves = len(result["moves"])
                    self.assertEqual(result["g"], moves)
                    final = replay(board, result["moves"])
                    self.assertTrue(board.at_goal(final))
                    self.assertEqual(result["board"], board.to_wire(final))
                    if algorithm in ("bfs", "astar"):
                        self.assertEqual(moves, optimal)
                    elif algorithm == "wastar":
                        self.assertLessEqual(moves, math.floor(weight * optimal))
                    self.assertGreaterEqual(moves, optimal)

    def test_weighted_astar_trades_optimality_for_fewer_expansions(self):
        totals = {}
        for algorithm, weight in (("astar", 2.0), ("wastar", 2.0), ("wastar", 5.0), ("greedy", 2.0)):
            expanded = extra = 0
            for preset in presets():
                result = rushhour.solve(rushhour.Board.from_wire(preset["board"]), algorithm, weight=weight)
                expanded += result["expanded"]
                extra += len(result["moves"]) - preset["optimalMoves"]
            totals[(algorithm, weight)] = (expanded, extra)
        self.assertEqual(totals[("astar", 2.0)][1], 0)
        self.assertLess(totals[("wastar", 2.0)][0], totals[("astar", 2.0)][0])
        self.assertLess(totals[("wastar", 5.0)][0], totals[("wastar", 2.0)][0])
        self.assertGreater(totals[("wastar", 5.0)][1], 0)
        self.assertLess(totals[("greedy", 2.0)][0], totals[("wastar", 5.0)][0])

    def test_stronger_heuristic_expands_fewer_states_for_astar(self):
        def total(heuristic):
            return sum(rushhour.solve(rushhour.Board.from_wire(preset["board"]), "astar", heuristic)["expanded"]
                       for preset in presets())
        self.assertLess(total("blocking_chain"), total("blockers"))

    def test_bfs_tests_the_goal_when_generated(self):
        board = rushhour.Board.from_wire(CLASSIC)
        result = rushhour.solve(board, "bfs")
        self.assertEqual(result["status"], "solved")
        self.assertEqual(result["tree"]["activePath"][-1]["status"], "goal")
        # The goal is found while expanding a depth-1 position, never by selecting it.
        self.assertLess(result["expanded"], 1 + len(list(board.successors(board.initial))) + 1)

    def test_scores_match_each_strategy(self):
        board = rushhour.Board.from_wire(CLASSIC)
        frames = {name: rushhour.SearchEngine(board, name, weight=3).frame() for name in rushhour.ALGORITHMS}
        self.assertEqual((frames["bfs"]["h"], frames["bfs"]["f"]), (None, None))
        self.assertEqual((frames["astar"]["h"], frames["astar"]["f"]), (2, 2))
        self.assertEqual(frames["wastar"]["f"], 6)
        self.assertEqual(frames["wastar"]["weight"], 3)
        self.assertEqual(frames["greedy"]["f"], 2)
        root = frames["wastar"]["tree"]["nodes"][0]
        self.assertEqual((root["h"], root["f"], root["anchors"]), (2, 6, board_anchors(CLASSIC)))

    def test_invalid_options_are_rejected(self):
        board = rushhour.Board.from_wire(CLASSIC)
        for kwargs in ({"algorithm": "dfs"}, {"algorithm": "wastar", "weight": 0.5},
                       {"algorithm": "wastar", "weight": True}, {"algorithm": "astar", "heuristic": "nope"}):
            with self.subTest(kwargs), self.assertRaises(ValueError):
                rushhour.SearchEngine(board, **kwargs)

    def test_tree_caps_keep_goal_ancestry_after_releasing_search_memory(self):
        expert = next(item for item in presets() if item["difficulty"] == "Expert")
        board = rushhour.Board.from_wire(expert["board"])
        for algorithm in rushhour.ALGORITHMS:
            with self.subTest(algorithm):
                engine = rushhour.SearchEngine(board, algorithm).run()
                frame = engine.frame()
                self.assertEqual(frame["status"], "solved")
                self.assertFalse(engine.nodes)
                tree = frame["tree"]
                path = tree["activePath"]
                self.assertEqual(len(tree["nodes"]), rushhour.SAMPLE_LIMIT)
                self.assertGreater(tree["discovered"], len(tree["nodes"]))
                self.assertEqual(len(path), min(rushhour.PATH_LIMIT, frame["g"] + 1))
                self.assertEqual(tree["omittedAncestors"], frame["g"] + 1 - len(path))
                self.assertEqual(path[-1]["id"], tree["activeId"])
                self.assertEqual(path[-1]["status"], "goal")
                self.assertEqual(path[-1]["anchors"], board_anchors(frame["board"]))
                self.assertEqual([node["move"] for node in path if node["move"]],
                                 frame["moves"][-len([node for node in path if node["move"]]):])
                for node in path:
                    self.assertEqual(node["anchors"], list(replay(board, frame["moves"][:node["depth"]])))
                for parent, child in zip(path, path[1:]):
                    self.assertEqual(child["parentId"], parent["id"])
                    self.assertEqual(child["depth"], parent["depth"] + 1)

    def test_astar_keeps_discovery_id_when_it_finds_a_better_parent(self):
        preset = next(item for item in presets() if item["id"] == "intermediate-01")
        board = rushhour.Board.from_wire(preset["board"])
        engine = rushhour.SearchEngine(board, "astar")

        def sample_state(nodes, node):
            moves = []
            while node["parentId"] is not None:
                moves.append(node["move"])
                node = nodes[node["parentId"]]
            return replay(board, reversed(moves))

        previous = {}
        for _ in range(40):
            sampled = {node["id"]: node for node in engine.frame()["tree"]["nodes"]}
            for identifier, node in sampled.items():
                original = previous.get(identifier)
                if original and original["parentId"] != node["parentId"]:
                    self.assertLess(node["depth"], original["depth"])
                    self.assertEqual(original["anchors"], list(sample_state(previous, original)))
                    self.assertEqual(node["anchors"], list(sample_state(sampled, node)))
                    self.assertEqual(original["anchors"], node["anchors"])
                    return
            previous = sampled
            engine.advance_one()
        self.fail("Expected A* to find a shorter route to a previously discovered state.")


if __name__ == "__main__":
    unittest.main()
