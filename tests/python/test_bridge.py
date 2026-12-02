import json
import unittest

from support import CLASSIC, FIXTURES, board_anchors, replay, rushhour
from rushhour import heuristics

PAIR = json.dumps({"algorithms": ["bfs", "astar"]})


class BridgeTests(unittest.TestCase):
    def tearDown(self):
        rushhour.reset()

    def test_default_session_runs_all_four_algorithms(self):
        frames = json.loads(rushhour.start(json.dumps(CLASSIC)))
        self.assertEqual(list(frames), list(rushhour.ALGORITHMS))
        self.assertEqual(frames["wastar"]["weight"], 2.0)
        self.assertEqual(frames["astar"]["heuristic"], "blockers")
        self.assertIsNone(frames["bfs"]["heuristic"])

    def test_options_choose_weight_and_heuristic(self):
        options = json.dumps({"algorithms": ["wastar"], "weight": 3, "heuristic": "blocking_chain"})
        frame = json.loads(rushhour.start(json.dumps(CLASSIC), options))["wastar"]
        self.assertEqual((frame["weight"], frame["heuristic"]), (3.0, "blocking_chain"))

    def test_start_step_finish_and_reset(self):
        initial = json.loads(rushhour.start(json.dumps(CLASSIC), PAIR))
        self.assertEqual(set(initial), {"bfs", "astar"})
        self.assertEqual(initial["astar"]["blockers"], ["A"])
        self.assertEqual((initial["astar"]["g"], initial["astar"]["h"], initial["astar"]["f"]), (0, 2, 2))
        for frame in initial.values():
            self.assertEqual(frame["status"], "ready")
            self.assertEqual(frame["expanded"], 0)
            self.assertEqual(frame["frontier"], 1)

        pair = json.loads(rushhour.advance(1))
        for frame in pair.values():
            self.assertEqual(frame["status"], "running")
            self.assertEqual(frame["expanded"], 1)
            self.assertEqual(frame["board"], CLASSIC)

        finished = json.loads(rushhour.advance(1000))
        for frame in finished.values():
            self.assertEqual(frame["status"], "solved")
            self.assertEqual(len(frame["moves"]), 2)
            self.assertGreaterEqual(frame["peakFrontier"], frame["frontier"])
        self.assertEqual(json.loads(rushhour.advance(5)), finished)

        rushhour.reset()
        with self.assertRaises(ValueError):
            rushhour.advance(1)

    def test_already_solved_root(self):
        board = next(item["board"] for item in FIXTURES["boards"] if item.get("solved"))
        frames = json.loads(rushhour.start(json.dumps(board)))
        for name, frame in frames.items():
            with self.subTest(name):
                self.assertEqual(frame["status"], "solved")
                self.assertEqual(frame["moves"], [])
                self.assertEqual(frame["expanded"], 0)
        self.assertEqual(frames["astar"]["h"], 0)

    def test_solve_board_returns_metrics_only(self):
        result = json.loads(rushhour.solve_board(json.dumps(CLASSIC)))
        self.assertEqual(list(result), list(rushhour.ALGORITHMS))
        for metrics in result.values():
            self.assertEqual(set(metrics), {"status", "solutionMoves", "expanded", "discovered",
                                            "peakFrontier", "runtimeMs"})
            self.assertEqual((metrics["status"], metrics["solutionMoves"]), ("solved", 2))
            self.assertGreaterEqual(metrics["discovered"], metrics["expanded"])

    def test_bad_bridge_input(self):
        for call in (lambda: rushhour.start("invalid JSON"),
                     lambda: rushhour.start(json.dumps(CLASSIC), "[]"),
                     lambda: rushhour.start(json.dumps(CLASSIC), json.dumps({"algorithms": []})),
                     lambda: rushhour.start(json.dumps(CLASSIC), json.dumps({"algorithms": ["bfs", "bfs"]})),
                     lambda: rushhour.start(json.dumps(CLASSIC), json.dumps({"weight": 20})),
                     lambda: rushhour.advance(0),
                     lambda: rushhour.random_board(1.5)):
            with self.assertRaises(ValueError):
                call()

    def test_tree_reports_actual_discoveries_and_active_node(self):
        ready = json.loads(rushhour.start(json.dumps(CLASSIC), PAIR))
        stepped = json.loads(rushhour.advance(1))
        board = rushhour.Board.from_wire(CLASSIC)
        expected_moves = [{"id": board.vehicles[index].id, "delta": delta}
                          for _, index, delta in board.successors(board.initial)]

        for algorithm in ("bfs", "astar"):
            with self.subTest(algorithm):
                informed = algorithm == "astar"
                root = {"id": 0, "parentId": None, "move": None, "depth": 0,
                        "h": 2 if informed else None, "f": 2 if informed else None, "status": "active",
                        "anchors": board_anchors(CLASSIC)}
                self.assertEqual(ready[algorithm]["tree"], {"nodes": [root], "activeId": 0, "activePath": [root],
                                                            "omittedAncestors": 0, "discovered": 1})

                tree = stepped[algorithm]["tree"]
                self.assertEqual(tree["activePath"], [root])
                self.assertEqual(tree["discovered"], len(expected_moves) + 1)
                self.assertEqual([node["move"] for node in tree["nodes"][1:]], expected_moves)
                for index, node in enumerate(tree["nodes"][1:], 1):
                    self.assertEqual((node["id"], node["parentId"], node["depth"], node["status"]),
                                     (index, 0, 1, "frontier"))
                    state = replay(board, [node["move"]])
                    h = heuristics.blockers(board, state) if informed else None
                    self.assertEqual((node["h"], node["f"]), (h, 1 + h if informed else None))
                    self.assertEqual(node["anchors"], list(state))

        next_frames = json.loads(rushhour.advance(1))
        for frame in next_frames.values():
            tree = frame["tree"]
            self.assertNotEqual(tree["activeId"], 0)
            self.assertEqual(tree["nodes"][0]["status"], "expanded")
            self.assertIn(tree["activePath"][-1]["status"], ("active", "goal"))
            self.assertEqual(tree["activePath"][-1]["anchors"], board_anchors(frame["board"]))


if __name__ == "__main__":
    unittest.main()
