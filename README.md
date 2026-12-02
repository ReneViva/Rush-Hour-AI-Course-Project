# Rush Hour AI Course Project

Rush Hour Lab is a browser game and search visualizer built for CS246/346 Artificial Intelligence at the American University of Armenia. Play a preset, build your own traffic jam, and watch four search algorithms solve the same board: breadth-first search (BFS), A\*, Weighted A\* and Greedy best-first search. A benchmark screen runs all four on the 32-puzzle library and summarizes effort, memory, time and solution length.

[Play Rush Hour Lab](https://reneviva.github.io/Rush-Hour-AI-Course-Project/)

## Run locally

You need Node.js 22.18 or later, npm, and Python 3.10 or later for the native tests and benchmark.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the address printed by Vite. The board is playable while Python loads in the background.

## Build and share

```powershell
npm.cmd run build
npm.cmd run preview
```

Upload the contents of `dist/` to any static host that serves JavaScript modules and WebAssembly, keeping the files in their relative locations. Serve the files over HTTP(S): opening the HTML file directly from disk blocks the module and worker loading. The build works at the root of a host or in a subdirectory. It contains the Python runtime, the solver, fonts and puzzle data, and needs no API key, server or external request.

## The algorithms

A slide of any legal distance is **one move**. Pieces stay in their own lane and cannot pass through other pieces. The goal is reached when the right end of the red car X reaches the exit.

| Algorithm | Chooses next | Solution guarantee |
|---|---|---|
| BFS | The shallowest position (fewest moves from the start) | Shortest |
| A\* | The lowest f = g + h | Shortest, because h never overestimates |
| Weighted A\* | The lowest f = g + w·h (w = 1.5, 2, 3 or 5) | At most w × the shortest |
| Greedy best-first | The lowest h, ignoring g | None |

Here g is the number of moves made so far and h estimates the moves left. Two heuristics are available for the informed searches:

- **Blocking cars:** 1 for X's final slide plus 1 for each distinct vehicle between X and the exit, and 0 at the goal.
- **Blocking chain:** blocking cars, plus the fewest other vehicles that must move so every blocker can get out of X's way. Each blocker uses its cheaper escape (up or down), and a vehicle that blocks several escapes is counted once.

Both heuristics count distinct vehicles that must each move at least once, so neither can overestimate. The tests confirm this against exact distances on every reachable position of every preset (82,579 positions); both heuristics are also consistent there.

Implementation choices:

- BFS tests for the goal when a position is generated, as in the textbook version.
- The informed searches test for the goal when a position is selected.
- A\* reopens a position when it finds a cheaper route to it.
- Weighted A\* and Greedy do not reopen positions, which keeps them fast. Weighted A\* still keeps its w-bound because both heuristics are consistent.
- Ties are broken by the smaller h (by the smaller g for Greedy), then by discovery order, so every run is deterministic.

## What the comparison measures

- An **expansion** is a position whose legal moves were generated. It is the main measure of search effort and does not depend on the device.
- The **frontier** holds discovered positions waiting to be explored. The **peak frontier** measures memory.
- **Search time** counts solver work only. It excludes pauses, animation and runtime startup.
- **Solution length** is compared with the shortest solution, which BFS and A\* always find when they finish within the limits. **Extra moves** and **Shortest found** show what Weighted A\* and Greedy give up for speed.
- A time or position limit (8 seconds of solver time or 100,000 discovered positions per search) means the search stopped without deciding whether a solution exists.

**Search** shows the positions each algorithm considers, step by step, as boards or as search trees. **Replay** shows the actual solution moves. After a comparison finishes, the results table explains the differences in plain language.

## Benchmark and reproducibility

The 32 library puzzles (8 per difficulty tier) come from `tools/generate_presets.py` with a fixed seed. Their shortest solution lengths are certified by BFS. Tiers are set by shortest solution length: Beginner (fewer than 5 moves), Intermediate (5–9), Advanced (10–19) and Expert (20 or more).

```powershell
npm.cmd run benchmark
```

This solves every puzzle with BFS, A\*, Weighted A\* (w = 1.5, 2, 3, 5) and Greedy, using both heuristics. Each configuration runs once to warm up, then the median of three timed runs is reported. The results go to [`docs/results/`](docs/results/):

| File | Contents |
|---|---|
| `benchmark.csv` | One row per puzzle and configuration |
| `summary.md` | Per-tier tables with mean, minimum and maximum, success rate and optimal rate |
| `expanded_by_tier.svg` | Mean expanded positions by tier |
| `weight_tradeoff.svg` | Speed against solution quality as w grows |

The script stops with an error if BFS or A\* is ever non-optimal, or if Weighted A\* breaks its w-bound.

Random puzzles start from the position farthest from the exit in a random layout. A seed always produces the same board.

## Project structure

```
python/rushhour/    Solver package, run natively and in the browser through Pyodide
  board.py          Rules, state encoding and legal moves
  heuristics.py     Blocking cars and blocking chain
  search.py         BFS, A*, Weighted A* and Greedy in one incremental engine
  trace.py          Bounded search-tree sample for the diagram
  generator.py      Preset and random puzzle generation
  bridge.py         JSON functions called from the browser worker
src/
  app/              App shell, play and edit screens
  components/       Board, editor, replay, search comparison, search tree, benchmark
  hooks/            Solver worker controller, editor, playback and tree camera
  solver/           Web worker, message types, algorithm names and guarantees
  lib/              Puzzle rules for play, tree layout, benchmark statistics
  styles/           CSS
tests/              Node, Python and Playwright tests
tools/              Asset preparation, preset generator, benchmark, build server
```

## Verify

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run test:browser
python -B tools/generate_presets.py --check
```

Browser checks use the installed Chrome or Edge on Windows. On other systems, point `RUSH_BROWSER_PATH` at a Chromium executable, or install Playwright Chromium under the project cache:

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path (Get-Location) '.cache/browsers'
npx.cmd playwright install chromium
npm.cmd run test:browser
```
