# Benchmark summary

32 BFS-certified 6×6 presets (8 per tier). Runtime is the median of 3 runs after a warm-up, solver work only. Same boards, move model and limits for every configuration. "Shortest found" is the share of puzzles solved in the fewest possible moves.

## All puzzles

| Configuration | Solved | Shortest found | Extra moves (mean / max) | Expanded (mean / min / max) | Peak frontier (mean) | Search time ms (mean / max) |
|---|---|---|---|---|---|---|
| BFS | 32/32 | 100% | 0.00 / 0 | 793 / 1 / 2,989 | 250 | 8.3 / 31.2 |
| A*, blocking cars | 32/32 | 100% | 0.00 / 0 | 508 / 1 / 2,860 | 202 | 7.1 / 38.4 |
| Weighted A* (w = 1.5), blocking cars | 32/32 | 100% | 0.00 / 0 | 499 / 1 / 2,830 | 209 | 7.1 / 37.3 |
| Weighted A* (w = 2), blocking cars | 32/32 | 88% | 0.16 / 2 | 427 / 1 / 2,548 | 216 | 6.5 / 33.9 |
| Weighted A* (w = 3), blocking cars | 32/32 | 81% | 0.38 / 3 | 385 / 1 / 2,711 | 222 | 6.9 / 52.2 |
| Weighted A* (w = 5), blocking cars | 32/32 | 75% | 0.66 / 4 | 314 / 1 / 1,834 | 220 | 5.8 / 39.8 |
| Greedy, blocking cars | 32/32 | 75% | 0.66 / 4 | 210 / 1 / 1,260 | 245 | 3.9 / 26.1 |
| A*, blocking chain | 32/32 | 100% | 0.00 / 0 | 357 / 1 / 1,995 | 165 | 11.1 / 75.4 |
| Weighted A* (w = 1.5), blocking chain | 32/32 | 97% | 0.03 / 1 | 317 / 1 / 1,602 | 169 | 10.5 / 67.4 |
| Weighted A* (w = 2), blocking chain | 32/32 | 75% | 0.38 / 3 | 283 / 1 / 1,512 | 167 | 9.9 / 66.7 |
| Weighted A* (w = 3), blocking chain | 32/32 | 72% | 0.56 / 3 | 241 / 1 / 1,032 | 162 | 8.5 / 45.7 |
| Weighted A* (w = 5), blocking chain | 32/32 | 72% | 0.62 / 4 | 206 / 1 / 1,012 | 174 | 7.5 / 48.8 |
| Greedy, blocking chain | 32/32 | 72% | 0.62 / 4 | 138 / 1 / 1,008 | 194 | 5.6 / 45.3 |

## Beginner

| Configuration | Solved | Shortest found | Extra moves (mean / max) | Expanded (mean / min / max) | Peak frontier (mean) | Search time ms (mean / max) |
|---|---|---|---|---|---|---|
| BFS | 8/8 | 100% | 0.00 / 0 | 24 / 1 / 112 | 42 | 0.2 / 1.0 |
| A*, blocking cars | 8/8 | 100% | 0.00 / 0 | 3 / 1 / 5 | 15 | 0.1 / 0.1 |
| Weighted A* (w = 1.5), blocking cars | 8/8 | 100% | 0.00 / 0 | 3 / 1 / 5 | 15 | 0.1 / 0.1 |
| Weighted A* (w = 2), blocking cars | 8/8 | 100% | 0.00 / 0 | 3 / 1 / 5 | 15 | 0.1 / 0.1 |
| Weighted A* (w = 3), blocking cars | 8/8 | 100% | 0.00 / 0 | 3 / 1 / 5 | 15 | 0.1 / 0.1 |
| Weighted A* (w = 5), blocking cars | 8/8 | 100% | 0.00 / 0 | 3 / 1 / 5 | 15 | 0.1 / 0.1 |
| Greedy, blocking cars | 8/8 | 100% | 0.00 / 0 | 3 / 1 / 5 | 15 | 0.1 / 0.1 |
| A*, blocking chain | 8/8 | 100% | 0.00 / 0 | 2 / 1 / 4 | 14 | 0.1 / 0.2 |
| Weighted A* (w = 1.5), blocking chain | 8/8 | 100% | 0.00 / 0 | 2 / 1 / 4 | 14 | 0.1 / 0.2 |
| Weighted A* (w = 2), blocking chain | 8/8 | 100% | 0.00 / 0 | 2 / 1 / 4 | 14 | 0.1 / 0.2 |
| Weighted A* (w = 3), blocking chain | 8/8 | 100% | 0.00 / 0 | 2 / 1 / 4 | 14 | 0.1 / 0.2 |
| Weighted A* (w = 5), blocking chain | 8/8 | 100% | 0.00 / 0 | 2 / 1 / 4 | 14 | 0.1 / 0.2 |
| Greedy, blocking chain | 8/8 | 100% | 0.00 / 0 | 2 / 1 / 4 | 14 | 0.1 / 0.2 |

## Intermediate

| Configuration | Solved | Shortest found | Extra moves (mean / max) | Expanded (mean / min / max) | Peak frontier (mean) | Search time ms (mean / max) |
|---|---|---|---|---|---|---|
| BFS | 8/8 | 100% | 0.00 / 0 | 424 / 177 / 997 | 340 | 3.5 / 8.5 |
| A*, blocking cars | 8/8 | 100% | 0.00 / 0 | 135 / 53 / 298 | 174 | 1.5 / 3.4 |
| Weighted A* (w = 1.5), blocking cars | 8/8 | 100% | 0.00 / 0 | 134 / 53 / 298 | 175 | 1.5 / 3.5 |
| Weighted A* (w = 2), blocking cars | 8/8 | 100% | 0.00 / 0 | 101 / 40 / 194 | 171 | 1.2 / 2.2 |
| Weighted A* (w = 3), blocking cars | 8/8 | 100% | 0.00 / 0 | 86 / 35 / 163 | 177 | 1.1 / 1.8 |
| Weighted A* (w = 5), blocking cars | 8/8 | 100% | 0.00 / 0 | 78 / 35 / 140 | 182 | 1.0 / 1.7 |
| Greedy, blocking cars | 8/8 | 100% | 0.00 / 0 | 78 / 35 / 140 | 182 | 1.0 / 1.5 |
| A*, blocking chain | 8/8 | 100% | 0.00 / 0 | 50 / 8 / 149 | 96 | 1.1 / 2.5 |
| Weighted A* (w = 1.5), blocking chain | 8/8 | 100% | 0.00 / 0 | 45 / 8 / 149 | 92 | 1.0 / 2.5 |
| Weighted A* (w = 2), blocking chain | 8/8 | 100% | 0.00 / 0 | 31 / 8 / 102 | 89 | 0.8 / 2.0 |
| Weighted A* (w = 3), blocking chain | 8/8 | 100% | 0.00 / 0 | 28 / 8 / 85 | 92 | 0.8 / 1.8 |
| Weighted A* (w = 5), blocking chain | 8/8 | 100% | 0.00 / 0 | 27 / 8 / 79 | 93 | 0.8 / 1.8 |
| Greedy, blocking chain | 8/8 | 100% | 0.00 / 0 | 27 / 8 / 79 | 93 | 0.8 / 1.7 |

## Advanced

| Configuration | Solved | Shortest found | Extra moves (mean / max) | Expanded (mean / min / max) | Peak frontier (mean) | Search time ms (mean / max) |
|---|---|---|---|---|---|---|
| BFS | 8/8 | 100% | 0.00 / 0 | 1,581 / 433 / 2,989 | 473 | 13.1 / 26.4 |
| A*, blocking cars | 8/8 | 100% | 0.00 / 0 | 970 / 283 / 2,860 | 420 | 9.6 / 26.3 |
| Weighted A* (w = 1.5), blocking cars | 8/8 | 100% | 0.00 / 0 | 952 / 283 / 2,830 | 434 | 9.5 / 26.5 |
| Weighted A* (w = 2), blocking cars | 8/8 | 100% | 0.00 / 0 | 756 / 268 / 2,548 | 444 | 8.3 / 28.5 |
| Weighted A* (w = 3), blocking cars | 8/8 | 88% | 0.25 / 2 | 640 / 162 / 2,711 | 443 | 9.8 / 52.2 |
| Weighted A* (w = 5), blocking cars | 8/8 | 75% | 0.38 / 2 | 460 / 37 / 1,834 | 398 | 7.6 / 39.8 |
| Greedy, blocking cars | 8/8 | 75% | 0.38 / 2 | 385 / 30 / 1,260 | 366 | 5.8 / 26.1 |
| A*, blocking chain | 8/8 | 100% | 0.00 / 0 | 575 / 193 / 1,995 | 353 | 15.7 / 75.4 |
| Weighted A* (w = 1.5), blocking chain | 8/8 | 100% | 0.00 / 0 | 457 / 154 / 1,602 | 356 | 13.7 / 67.4 |
| Weighted A* (w = 2), blocking chain | 8/8 | 75% | 0.25 / 1 | 362 / 70 / 1,369 | 325 | 11.5 / 59.2 |
| Weighted A* (w = 3), blocking chain | 8/8 | 62% | 0.38 / 1 | 274 / 22 / 1,032 | 283 | 8.6 / 43.7 |
| Weighted A* (w = 5), blocking chain | 8/8 | 62% | 0.38 / 1 | 266 / 19 / 1,012 | 298 | 9.1 / 48.8 |
| Greedy, blocking chain | 8/8 | 62% | 0.38 / 1 | 265 / 19 / 1,008 | 301 | 8.7 / 45.3 |

## Expert

| Configuration | Solved | Shortest found | Extra moves (mean / max) | Expanded (mean / min / max) | Peak frontier (mean) | Search time ms (mean / max) |
|---|---|---|---|---|---|---|
| BFS | 8/8 | 100% | 0.00 / 0 | 1,144 / 730 / 2,085 | 146 | 16.1 / 31.2 |
| A*, blocking cars | 8/8 | 100% | 0.00 / 0 | 923 / 604 / 1,916 | 201 | 17.1 / 38.4 |
| Weighted A* (w = 1.5), blocking cars | 8/8 | 100% | 0.00 / 0 | 908 / 604 / 1,825 | 213 | 17.2 / 37.3 |
| Weighted A* (w = 2), blocking cars | 8/8 | 50% | 0.62 / 2 | 848 / 549 / 1,617 | 233 | 16.5 / 33.9 |
| Weighted A* (w = 3), blocking cars | 8/8 | 38% | 1.25 / 3 | 813 / 491 / 1,500 | 253 | 16.8 / 34.4 |
| Weighted A* (w = 5), blocking cars | 8/8 | 25% | 2.25 / 4 | 714 / 491 / 973 | 285 | 14.6 / 22.7 |
| Greedy, blocking cars | 8/8 | 25% | 2.25 / 4 | 374 / 151 / 863 | 416 | 8.6 / 18.9 |
| A*, blocking chain | 8/8 | 100% | 0.00 / 0 | 800 / 517 / 1,697 | 196 | 27.5 / 66.3 |
| Weighted A* (w = 1.5), blocking chain | 8/8 | 88% | 0.12 / 1 | 763 / 517 / 1,478 | 216 | 27.2 / 60.4 |
| Weighted A* (w = 2), blocking chain | 8/8 | 25% | 1.25 / 3 | 736 / 464 / 1,512 | 239 | 27.3 / 66.7 |
| Weighted A* (w = 3), blocking chain | 8/8 | 25% | 1.88 / 3 | 660 / 476 / 984 | 260 | 24.4 / 45.7 |
| Weighted A* (w = 5), blocking chain | 8/8 | 25% | 2.12 / 4 | 527 / 266 / 727 | 293 | 19.8 / 29.9 |
| Greedy, blocking chain | 8/8 | 25% | 2.12 / 4 | 260 / 103 / 476 | 367 | 12.9 / 27.6 |
